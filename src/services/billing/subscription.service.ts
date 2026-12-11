import { randomUUID } from "node:crypto";
import { Types } from "mongoose";
import {
  PLAN_CATALOG,
  type BillingInterval,
} from "@/config/billing/plan-entitlements";
import { refreshUsageWindowIfExpired } from "@/lib/auth/entitlements";
import { serializeAuthUser } from "@/lib/auth/serialize-user";
import { AuthError } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongodb";
import { BillingEventModel } from "@/models/BillingEvent";
import { SecurityAuditLogModel } from "@/models/SecurityAuditLog";
import { SubscriptionModel } from "@/models/Subscription";
import { UserModel, type PlanTier, type SubscriptionStatus } from "@/models/User";
import {
  createPolarCustomerPortalUrl,
  fetchPolarCheckoutSession,
  fetchPolarSubscription,
  getActiveBillingProviderKind,
  getBillingProvider,
  isSelfServeBillingEnabled,
  resolvePlanFromPolarProductId,
  revokePolarSubscription,
  updatePolarSubscriptionCancelAtPeriodEnd,
  type BillingProviderKind,
  type NormalizedWebhookEvent,
} from "@/services/billing/billing-provider";
import type { AuthUserDTO } from "@/types/auth";

export interface SubscriptionSummaryDTO {
  id: string;
  provider: BillingProviderKind;
  planTier: PlanTier;
  billingInterval: BillingInterval | null;
  amountCents: number;
  status: SubscriptionStatus;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  canceledAt: string | null;
}

function serializeSubscription(
  doc: Record<string, unknown>
): SubscriptionSummaryDTO {
  return {
    id: String(doc._id),
    provider: (doc.provider as BillingProviderKind) ?? "manual",
    planTier: (doc.planTier as PlanTier) ?? "free",
    billingInterval:
      doc.billingInterval === "monthly" || doc.billingInterval === "annual"
        ? doc.billingInterval
        : null,
    amountCents: Number(doc.amountCents ?? 0),
    status: (doc.status as SubscriptionStatus) ?? "active",
    currentPeriodStart: new Date(String(doc.currentPeriodStart)).toISOString(),
    currentPeriodEnd: new Date(String(doc.currentPeriodEnd)).toISOString(),
    cancelAtPeriodEnd: Boolean(doc.cancelAtPeriodEnd),
    canceledAt: doc.canceledAt
      ? new Date(String(doc.canceledAt)).toISOString()
      : null,
  };
}

export async function getActiveSubscriptionForUser(
  userId: string
): Promise<SubscriptionSummaryDTO | null> {
  await connectToDatabase();
  const doc = await SubscriptionModel.findOne({ userId })
    .sort({ updatedAt: -1 })
    .lean();
  if (!doc) return null;
  return serializeSubscription(doc as unknown as Record<string, unknown>);
}

export async function applyPlanAssignment(params: {
  userId: string;
  planTier: PlanTier;
  billingInterval: BillingInterval;
  durationDays?: number;
  provider?: BillingProviderKind;
  actorAdminId?: string;
  ipHash: string;
  userAgentSummary: string;
}): Promise<{ user: AuthUserDTO; subscription: SubscriptionSummaryDTO }> {
  await connectToDatabase();
  await refreshUsageWindowIfExpired(params.userId);

  const user = await UserModel.findById(params.userId).lean();
  if (!user) {
    throw new AuthError("Target user not found.", 404);
  }

  const now = new Date();
  const days =
    params.durationDays ?? (params.billingInterval === "annual" ? 365 : 30);
  const periodEnd = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
  const catalogEntry = PLAN_CATALOG[params.planTier];
  const amountUsd =
    params.billingInterval === "annual"
      ? catalogEntry.annualPriceUsd
      : catalogEntry.monthlyPriceUsd;
  const amountCents = amountUsd * 100;
  const status: SubscriptionStatus =
    params.planTier === "free" ? "none" : "active";
  const provider: BillingProviderKind = params.provider ?? "manual";

  // End prior active/trialing manual records cleanly before creating/updating authoritative record
  await SubscriptionModel.updateMany(
    { userId: user._id, status: { $in: ["active", "trialing", "past_due"] } },
    { $set: { status: "canceled", endedAt: now, lastSyncedAt: now } }
  );

  const subDoc = await SubscriptionModel.create({
    userId: user._id,
    provider,
    planTier: params.planTier,
    billingInterval: params.planTier === "free" ? null : params.billingInterval,
    amountCents,
    currency: "usd",
    status: params.planTier === "free" ? "expired" : "active",
    currentPeriodStart: now,
    currentPeriodEnd: periodEnd,
    cancelAtPeriodEnd: false,
    canceledAt: null,
    assignedByAdminId: params.actorAdminId || null,
    lastSyncedAt: now,
  });

  const updatedUser = await UserModel.findByIdAndUpdate(
    user._id,
    {
      $set: {
        "planSnapshot.tier": params.planTier,
        "planSnapshot.status": status,
        "planSnapshot.billingInterval":
          params.planTier === "free" ? null : params.billingInterval,
        "planSnapshot.provider": provider,
        "planSnapshot.currentPeriodStart": now,
        "planSnapshot.currentPeriodEnd":
          params.planTier === "free" ? null : periodEnd,
        "planSnapshot.canceledAt": null,
        "planSnapshot.cancelAtPeriodEnd": false,
        "planSnapshot.gracePeriodEndsAt": null,
      },
    },
    { returnDocument: "after" }
  ).lean();

  if (!updatedUser) {
    throw new AuthError("Failed to update user plan snapshot.", 500);
  }

  await BillingEventModel.create({
    provider,
    providerEventId: `manual_${randomUUID()}`,
    eventType: params.actorAdminId ? "admin.plan_assigned" : "manual.plan_activated",
    userId: user._id,
    status: "processed",
    receivedAt: now,
    processedAt: now,
    payloadSummary: {
      planTier: params.planTier,
      billingInterval: params.billingInterval,
      amountCents,
    },
  });

  await SecurityAuditLogModel.create({
    userId: user._id,
    actorId: params.actorAdminId || user._id,
    eventType: "PLAN_CHANGED",
    resourceType: "subscription",
    resourceId: String(subDoc._id),
    ipHash: params.ipHash,
    userAgentSummary: params.userAgentSummary,
    metadata: {
      planTier: params.planTier,
      billingInterval: params.billingInterval,
      provider,
    },
  });

  return {
    user: serializeAuthUser(updatedUser as unknown as Record<string, unknown>),
    subscription: serializeSubscription(
      subDoc.toObject() as unknown as Record<string, unknown>
    ),
  };
}

export async function startCheckoutOrActivatePlan(params: {
  user: AuthUserDTO;
  planTier: Exclude<PlanTier, "free">;
  billingInterval: BillingInterval;
  baseUrl: string;
  ipHash: string;
  userAgentSummary: string;
}): Promise<{
  mode: "manual_activated" | "redirect";
  redirectUrl?: string;
  user?: AuthUserDTO;
  subscription?: SubscriptionSummaryDTO;
}> {
  if (!isSelfServeBillingEnabled()) {
    throw new AuthError(
      "Paid memberships are launching soon. Online checkout is disabled.",
      503
    );
  }

  const provider = getBillingProvider();
  const sessionOut = await provider.createCheckoutSession({
    user: params.user,
    planTier: params.planTier,
    billingInterval: params.billingInterval,
    successUrl: `${params.baseUrl}/dashboard/billing?checkout=success`,
    cancelUrl: `${params.baseUrl}/grants/pricing?checkout=canceled`,
  });

  if (sessionOut.mode === "redirect") {
    return { mode: "redirect", redirectUrl: sessionOut.redirectUrl };
  }

  const activated = await applyPlanAssignment({
    userId: params.user.id,
    planTier: params.planTier,
    billingInterval: params.billingInterval,
    provider: "manual",
    ipHash: params.ipHash,
    userAgentSummary: params.userAgentSummary,
  });

  return {
    mode: "manual_activated",
    user: activated.user,
    subscription: activated.subscription,
  };
}

export async function handleBillingPortalAction(params: {
  user: AuthUserDTO;
  action: "cancel" | "resume" | "downgrade_free" | "portal_session";
  ipHash: string;
  userAgentSummary: string;
}): Promise<{
  user?: AuthUserDTO;
  subscription?: SubscriptionSummaryDTO | null;
  portalUrl?: string;
}> {
  await connectToDatabase();
  const now = new Date();

  if (params.action === "portal_session") {
    if (getActiveBillingProviderKind() !== "polar") {
      throw new AuthError("Customer portal sessions require Polar billing.", 400);
    }
    const userDoc = await UserModel.findById(params.user.id)
      .select("planSnapshot.externalCustomerId")
      .lean();
    const externalCustomerId =
      (userDoc as { planSnapshot?: { externalCustomerId?: string } } | null)
        ?.planSnapshot?.externalCustomerId ?? undefined;
    const portalUrl = await createPolarCustomerPortalUrl({
      customerId: externalCustomerId || undefined,
      externalCustomerId: params.user.id,
    });
    return { portalUrl };
  }

  if (params.action === "downgrade_free") {
    const activePolarSubs = await SubscriptionModel.find({
      userId: params.user.id,
      provider: "polar",
      status: { $in: ["active", "trialing", "past_due", "canceled"] },
    })
      .select("externalSubscriptionId")
      .lean();

    for (const activePolarSub of activePolarSubs) {
      if (activePolarSub?.externalSubscriptionId) {
        await revokePolarSubscription(activePolarSub.externalSubscriptionId).catch(
          (err) => {
            console.warn(
              "[Polar] Revoke on downgrade_free failed:",
              err instanceof Error ? err.message : err
            );
          }
        );
      }
    }

    const res = await applyPlanAssignment({
      userId: params.user.id,
      planTier: "free",
      billingInterval: "monthly",
      provider: "manual",
      ipHash: params.ipHash,
      userAgentSummary: params.userAgentSummary,
    });
    return { user: res.user, subscription: res.subscription };
  }

  const sub = await SubscriptionModel.findOne({
    userId: params.user.id,
    status: { $in: ["active", "trialing", "canceled", "past_due"] },
  }).sort({ updatedAt: -1 });

  if (!sub || sub.planTier === "free") {
    throw new AuthError("No active paid subscription to modify.", 400);
  }

  const isCancel = params.action === "cancel";
  if (!isCancel) {
    // Prevent expired or past_due accounts from re-activating a paid plan for free via portal resume
    const periodEndMs = sub.currentPeriodEnd
      ? new Date(sub.currentPeriodEnd).getTime()
      : 0;
    if (
      sub.status === "past_due" ||
      sub.status === "expired" ||
      !sub.cancelAtPeriodEnd ||
      periodEndMs <= now.getTime()
    ) {
      throw new AuthError(
        "This subscription cannot be resumed because its active billing period has ended.",
        400
      );
    }
  }

  let remotePeriodEnd: Date | undefined;
  let remoteCanceledAt: Date | null | undefined;
  let remoteCancelAtPeriodEnd = isCancel;
  let remoteStatus: "active" | "trialing" | "past_due" | "canceled" | "expired" =
    isCancel ? "canceled" : "active";

  if (sub.provider === "polar" && sub.externalSubscriptionId) {
    try {
      const updatedPolar = await updatePolarSubscriptionCancelAtPeriodEnd(
        sub.externalSubscriptionId,
        isCancel
      );
      if (updatedPolar.current_period_end) {
        const d = new Date(updatedPolar.current_period_end);
        if (!Number.isNaN(d.getTime())) remotePeriodEnd = d;
      }
      if (updatedPolar.canceled_at !== undefined) {
        remoteCanceledAt = updatedPolar.canceled_at
          ? new Date(updatedPolar.canceled_at)
          : null;
      }
      if (typeof updatedPolar.cancel_at_period_end === "boolean") {
        remoteCancelAtPeriodEnd = updatedPolar.cancel_at_period_end;
      }
      const pStatus = (updatedPolar.status ?? "").toLowerCase();
      if (pStatus === "revoked" || pStatus === "incomplete_expired") {
        remoteStatus = "expired";
      } else if (pStatus === "canceled") {
        remoteStatus = "canceled";
      } else if (pStatus === "past_due" || pStatus === "unpaid") {
        remoteStatus = "past_due";
      } else if (pStatus === "trialing") {
        remoteStatus = "trialing";
      } else if (pStatus === "active") {
        remoteStatus = remoteCancelAtPeriodEnd ? "canceled" : "active";
      }
    } catch (err) {
      // Sync authoritative Polar status if Polar rejects mutation (e.g., already revoked/canceled via portal)
      try {
        const currentPolar = await fetchPolarSubscription(
          sub.externalSubscriptionId
        );
        const pStatus = (currentPolar.status ?? "").toLowerCase();
        if (pStatus === "revoked" || pStatus === "incomplete_expired") {
          sub.status = "expired";
          sub.endedAt = now;
          sub.lastSyncedAt = now;
          await sub.save();
          await UserModel.updateOne(
            { _id: params.user.id },
            {
              $set: {
                "planSnapshot.tier": "free",
                "planSnapshot.status": "none",
                "planSnapshot.billingInterval": null,
                "planSnapshot.currentPeriodEnd": null,
                "planSnapshot.cancelAtPeriodEnd": false,
              },
            }
          );
          throw new AuthError(
            "This subscription was already ended in Polar and has been synced to Free.",
            409
          );
        }
      } catch (innerErr) {
        if (innerErr instanceof AuthError && innerErr.status === 409) {
          throw innerErr;
        }
      }
      throw err;
    }
  }

  sub.cancelAtPeriodEnd = remoteCancelAtPeriodEnd;
  sub.canceledAt =
    remoteCanceledAt !== undefined
      ? remoteCanceledAt
      : remoteCancelAtPeriodEnd
        ? now
        : null;
  sub.status = remoteStatus;
  if (remotePeriodEnd) {
    sub.currentPeriodEnd = remotePeriodEnd;
  }
  if (remoteStatus === "expired") {
    sub.endedAt = now;
  }
  sub.lastSyncedAt = now;
  await sub.save();

  const snapshotStatus: SubscriptionStatus =
    remoteStatus === "expired" ? "none" : remoteStatus;

  const updatedUser = await UserModel.findByIdAndUpdate(
    params.user.id,
    {
      $set: {
        ...(remoteStatus === "expired"
          ? {
              "planSnapshot.tier": "free",
              "planSnapshot.billingInterval": null,
              "planSnapshot.currentPeriodEnd": null,
            }
          : remotePeriodEnd
            ? { "planSnapshot.currentPeriodEnd": remotePeriodEnd }
            : {}),
        "planSnapshot.status": snapshotStatus,
        "planSnapshot.cancelAtPeriodEnd": remoteCancelAtPeriodEnd,
        "planSnapshot.canceledAt": sub.canceledAt,
      },
    },
    { returnDocument: "after" }
  ).lean();

  if (!updatedUser) {
    throw new AuthError("User record not found.", 404);
  }

  await SecurityAuditLogModel.create({
    userId: params.user.id,
    actorId: params.user.id,
    eventType: "PLAN_CHANGED",
    resourceType: "subscription",
    resourceId: String(sub._id),
    ipHash: params.ipHash,
    userAgentSummary: params.userAgentSummary,
    metadata: { action: params.action, planTier: sub.planTier },
  });

  return {
    user: serializeAuthUser(updatedUser as unknown as Record<string, unknown>),
    subscription: serializeSubscription(
      sub.toObject() as unknown as Record<string, unknown>
    ),
  };
}

async function resolveTargetUserId(params: {
  userId?: string;
  externalCustomerId?: string;
  customerEmail?: string;
}): Promise<string | null> {
  if (params.userId && Types.ObjectId.isValid(params.userId)) {
    const u = await UserModel.findById(params.userId).select("_id").lean();
    if (u) return String(u._id);
  }
  if (params.externalCustomerId) {
    const u = await UserModel.findOne({
      "planSnapshot.externalCustomerId": params.externalCustomerId,
    })
      .select("_id")
      .lean();
    if (u) return String(u._id);
  }
  if (params.customerEmail) {
    const u = await UserModel.findOne({
      email: params.customerEmail.trim().toLowerCase(),
    })
      .select("_id")
      .lean();
    if (u) return String(u._id);
  }
  return null;
}

async function upsertExternalSubscriptionRecord(params: {
  userId: string;
  provider: BillingProviderKind;
  externalCustomerId?: string;
  externalSubscriptionId?: string;
  planTier: PlanTier;
  billingInterval?: BillingInterval;
  amountCents?: number;
  currency?: string;
  status: "active" | "trialing" | "past_due" | "canceled" | "expired";
  currentPeriodStart?: Date;
  currentPeriodEnd?: Date;
  cancelAtPeriodEnd?: boolean;
  canceledAt?: Date | null;
}): Promise<void> {
  const now = new Date();
  const billingInterval = params.billingInterval ?? "monthly";
  const defaultDays = billingInterval === "annual" ? 365 : 30;
  const periodStart = params.currentPeriodStart ?? now;
  const periodEnd =
    params.currentPeriodEnd ??
    new Date(periodStart.getTime() + defaultDays * 24 * 60 * 60 * 1000);

  const catalogEntry = PLAN_CATALOG[params.planTier];
  const fallbackCents =
    (billingInterval === "annual"
      ? catalogEntry.annualPriceUsd
      : catalogEntry.monthlyPriceUsd) * 100;
  const amountCents =
    typeof params.amountCents === "number" && params.amountCents >= 0
      ? params.amountCents
      : fallbackCents;

  if (params.externalSubscriptionId) {
    if (params.status === "active" || params.status === "trialing") {
      const priorSubs = await SubscriptionModel.find({
        userId: params.userId,
        externalSubscriptionId: { $ne: params.externalSubscriptionId },
        status: { $in: ["active", "trialing", "past_due"] },
      })
        .select("provider externalSubscriptionId")
        .lean();

      // Revoke any superseded Polar subscription so switching plans via checkout never double-bills
      for (const prior of priorSubs) {
        if (prior.provider === "polar" && prior.externalSubscriptionId) {
          await revokePolarSubscription(prior.externalSubscriptionId).catch((err) => {
            console.warn(
              "[Polar] Failed to revoke superseded Polar subscription:",
              prior.externalSubscriptionId,
              err instanceof Error ? err.message : err
            );
          });
        }
      }

      await SubscriptionModel.updateMany(
        {
          userId: params.userId,
          externalSubscriptionId: { $ne: params.externalSubscriptionId },
          status: { $in: ["active", "trialing", "past_due"] },
        },
        { $set: { status: "canceled", endedAt: now, lastSyncedAt: now } }
      );
    }

    await SubscriptionModel.findOneAndUpdate(
      { externalSubscriptionId: params.externalSubscriptionId },
      {
        $setOnInsert: {
          userId: params.userId,
          provider: params.provider,
          externalSubscriptionId: params.externalSubscriptionId,
        },
        $set: {
          ...(params.externalCustomerId
            ? { externalCustomerId: params.externalCustomerId }
            : {}),
          planTier: params.planTier,
          billingInterval: params.planTier === "free" ? null : billingInterval,
          amountCents,
          currency: params.currency ?? "usd",
          status: params.status,
          currentPeriodStart: periodStart,
          currentPeriodEnd: periodEnd,
          cancelAtPeriodEnd: Boolean(params.cancelAtPeriodEnd),
          ...(params.canceledAt !== undefined
            ? { canceledAt: params.canceledAt }
            : {}),
          ...(params.status === "expired" ? { endedAt: now } : { endedAt: null }),
          lastSyncedAt: now,
        },
      },
      { upsert: true }
    );
  }

  const userStatus: SubscriptionStatus =
    params.planTier === "free" && params.status === "expired"
      ? "none"
      : params.status;

  await UserModel.updateOne(
    { _id: params.userId },
    {
      $set: {
        "planSnapshot.tier": params.planTier,
        "planSnapshot.status": userStatus,
        "planSnapshot.billingInterval":
          params.planTier === "free" ? null : billingInterval,
        "planSnapshot.provider": params.provider,
        ...(params.externalCustomerId
          ? { "planSnapshot.externalCustomerId": params.externalCustomerId }
          : {}),
        "planSnapshot.currentPeriodStart": periodStart,
        "planSnapshot.currentPeriodEnd":
          params.planTier === "free" ? null : periodEnd,
        "planSnapshot.cancelAtPeriodEnd": Boolean(params.cancelAtPeriodEnd),
        ...(params.canceledAt !== undefined
          ? { "planSnapshot.canceledAt": params.canceledAt }
          : {}),
        ...(params.status === "active"
          ? { "planSnapshot.gracePeriodEndsAt": null }
          : {}),
      },
    }
  );
}

/**
 * Verifies a Polar checkout_id when the user returns to /dashboard/billing
 * so paid access unlocks immediately even before async webhook delivery.
 */
export async function syncPolarCheckoutSessionForUser(params: {
  user: AuthUserDTO;
  checkoutId: string;
}): Promise<{
  synced: boolean;
  state: "verified" | "pending" | "failed" | "ignored";
  error?: string;
}> {
  if (getActiveBillingProviderKind() !== "polar") {
    return { synced: false, state: "ignored" };
  }
  const cleanId = params.checkoutId.trim();
  if (!cleanId || cleanId === "{CHECKOUT_ID}") {
    return { synced: false, state: "ignored" };
  }

  await connectToDatabase();
  const checkout = await fetchPolarCheckoutSession(cleanId);

  const belongsToUser =
    checkout.external_customer_id === params.user.id ||
    checkout.metadata?.userId === params.user.id ||
    (Boolean(params.user.email) &&
      checkout.customer_email?.toLowerCase() === params.user.email?.toLowerCase());

  if (!belongsToUser) {
    return {
      synced: false,
      state: "failed",
      error: "Checkout session does not belong to the signed-in account.",
    };
  }

  const statusLower = (checkout.status ?? "").toLowerCase();
  if (statusLower === "open") {
    return { synced: false, state: "pending" };
  }
  if (statusLower === "failed" || statusLower === "expired") {
    return {
      synced: false,
      state: "failed",
      error: `Polar checkout ended with status "${statusLower}".`,
    };
  }
  if (statusLower !== "succeeded" && statusLower !== "confirmed") {
    return { synced: false, state: "pending" };
  }

  let planTier: PlanTier | undefined;
  let billingInterval: BillingInterval | undefined;

  const fromProduct = resolvePlanFromPolarProductId(checkout.product_id);
  if (fromProduct) {
    planTier = fromProduct.planTier;
    billingInterval = fromProduct.billingInterval;
  } else {
    const metaTier = String(checkout.metadata?.planTier ?? "").toLowerCase();
    const metaInt = String(checkout.metadata?.billingInterval ?? "").toLowerCase();
    if (
      metaTier === "basic" ||
      metaTier === "professional" ||
      metaTier === "premium"
    ) {
      planTier = metaTier;
    }
    if (metaInt === "annual" || metaInt === "monthly") {
      billingInterval = metaInt;
    }
  }

  let periodStart: Date | undefined;
  let periodEnd: Date | undefined;
  let subStatus: "active" | "trialing" | "past_due" | "canceled" | "expired" =
    "active";
  let cancelAtPeriodEnd = false;
  let amountCents: number | undefined;
  let currency: string | undefined;

  if (checkout.subscription_id) {
    try {
      const sub = await fetchPolarSubscription(checkout.subscription_id);
      if (sub.current_period_start) {
        const d = new Date(sub.current_period_start);
        if (!Number.isNaN(d.getTime())) periodStart = d;
      }
      if (sub.current_period_end) {
        const d = new Date(sub.current_period_end);
        if (!Number.isNaN(d.getTime())) periodEnd = d;
      }
      if (typeof sub.cancel_at_period_end === "boolean") {
        cancelAtPeriodEnd = sub.cancel_at_period_end;
      }
      if (typeof sub.amount === "number") amountCents = sub.amount;
      if (typeof sub.currency === "string") {
        currency = sub.currency.toLowerCase();
      }
      const s = (sub.status ?? "").toLowerCase();
      if (s === "incomplete") {
        return { synced: false, state: "pending" };
      }
      if (s === "revoked" || s === "incomplete_expired") {
        return {
          synced: false,
          state: "failed",
          error: "Polar subscription payment could not be completed.",
        };
      }
      if (s === "trialing") subStatus = "trialing";
      else if (s === "past_due" || s === "unpaid") subStatus = "past_due";
      else if (s === "canceled") subStatus = "canceled";

      if (!planTier && sub.product_id) {
        const subPlan = resolvePlanFromPolarProductId(sub.product_id);
        if (subPlan) {
          planTier = subPlan.planTier;
          billingInterval = subPlan.billingInterval;
        }
      }
    } catch {
      // Fallback to checkout metadata if subscription fetch transiently fails
    }
  } else if (statusLower === "confirmed") {
    // Checkout is confirmed but Polar subscription activation is still settling asynchronously
    return { synced: false, state: "pending" };
  }

  if (!planTier) {
    return {
      synced: false,
      state: "failed",
      error: "Could not match checkout product to a GrabGrant plan tier.",
    };
  }

  await upsertExternalSubscriptionRecord({
    userId: params.user.id,
    provider: "polar",
    externalCustomerId: checkout.customer_id ?? undefined,
    externalSubscriptionId: checkout.subscription_id ?? undefined,
    planTier,
    billingInterval,
    amountCents,
    currency,
    status: subStatus,
    currentPeriodStart: periodStart,
    currentPeriodEnd: periodEnd,
    cancelAtPeriodEnd,
  });

  return { synced: true, state: "verified" };
}

/**
 * Idempotent gateway webhook processor (safe against duplicate webhook deliveries & transient DB failures).
 */
export async function processNormalizedBillingWebhook(
  event: NormalizedWebhookEvent
): Promise<{ alreadyProcessed: boolean }> {
  if (event.provider === "manual") {
    throw new AuthError("Manual billing events cannot be processed via webhook.", 400);
  }

  await connectToDatabase();

  const existing = await BillingEventModel.findOne({
    providerEventId: event.providerEventId,
  })
    .select("status")
    .lean();
  if (existing && (existing.status === "processed" || existing.status === "ignored")) {
    return { alreadyProcessed: true };
  }

  const resolvedUserId = await resolveTargetUserId({
    userId: event.userId,
    externalCustomerId: event.externalCustomerId,
    customerEmail: event.customerEmail,
  });

  const now = new Date();
  const hasSubscriptionMutation = Boolean(
    resolvedUserId && event.planTier && event.status
  );

  try {
    if (resolvedUserId && event.planTier && event.status) {
      await upsertExternalSubscriptionRecord({
        userId: resolvedUserId,
        provider: event.provider,
        externalCustomerId: event.externalCustomerId,
        externalSubscriptionId: event.externalSubscriptionId,
        planTier: event.planTier,
        billingInterval: event.billingInterval,
        amountCents: event.amountCents,
        currency: event.currency,
        status: event.status,
        currentPeriodStart: event.currentPeriodStart,
        currentPeriodEnd: event.currentPeriodEnd,
        cancelAtPeriodEnd: event.cancelAtPeriodEnd,
        canceledAt: event.canceledAt,
      });
    }

    const eventStatus: "processed" | "ignored" =
      event.status && !hasSubscriptionMutation ? "ignored" : "processed";

    try {
      await BillingEventModel.findOneAndUpdate(
        { providerEventId: event.providerEventId },
        {
          $set: {
            provider: event.provider,
            providerEventId: event.providerEventId,
            eventType: event.eventType,
            userId: resolvedUserId || null,
            status: eventStatus,
            receivedAt: now,
            processedAt: now,
            payloadSummary: event.payloadSummary,
          },
        },
        { upsert: true }
      );
    } catch (dupErr: unknown) {
      const code =
        typeof dupErr === "object" && dupErr !== null && "code" in dupErr
          ? (dupErr as { code?: number }).code
          : undefined;
      if (code === 11000) {
        return { alreadyProcessed: true };
      }
      throw dupErr;
    }

    return { alreadyProcessed: false };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message.slice(0, 300) : "Unknown error";
    await BillingEventModel.findOneAndUpdate(
      { providerEventId: event.providerEventId },
      {
        $set: {
          provider: event.provider,
          providerEventId: event.providerEventId,
          eventType: event.eventType,
          userId: resolvedUserId || null,
          status: "failed",
          receivedAt: now,
          payloadSummary: { ...event.payloadSummary, error: errMsg },
        },
      },
      { upsert: true }
    ).catch(() => null);
    throw err;
  }
}
