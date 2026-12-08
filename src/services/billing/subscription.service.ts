import { randomUUID } from "node:crypto";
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
  getBillingProvider,
  isSelfServeBillingEnabled,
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
  action: "cancel" | "resume" | "downgrade_free";
  ipHash: string;
  userAgentSummary: string;
}): Promise<{ user: AuthUserDTO; subscription: SubscriptionSummaryDTO | null }> {
  await connectToDatabase();
  const now = new Date();

  if (params.action === "downgrade_free") {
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
  sub.cancelAtPeriodEnd = isCancel;
  sub.canceledAt = isCancel ? now : null;
  sub.status = isCancel ? "canceled" : "active";
  sub.lastSyncedAt = now;
  await sub.save();

  const updatedUser = await UserModel.findByIdAndUpdate(
    params.user.id,
    {
      $set: {
        "planSnapshot.status": isCancel ? "canceled" : "active",
        "planSnapshot.cancelAtPeriodEnd": isCancel,
        "planSnapshot.canceledAt": isCancel ? now : null,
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

/**
 * Idempotent gateway webhook processor (safe against duplicate webhook deliveries).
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
  }).lean();
  if (existing) {
    return { alreadyProcessed: true };
  }

  const now = new Date();
  await BillingEventModel.create({
    provider: event.provider,
    providerEventId: event.providerEventId,
    eventType: event.eventType,
    userId: event.userId || null,
    status: "processed",
    receivedAt: now,
    processedAt: now,
    payloadSummary: event.payloadSummary,
  });

  if (event.userId && event.planTier && event.status) {
    await UserModel.updateOne(
      { _id: event.userId },
      {
        $set: {
          "planSnapshot.tier": event.planTier,
          "planSnapshot.status": event.status,
          "planSnapshot.provider": event.provider,
          ...(event.externalCustomerId
            ? { "planSnapshot.externalCustomerId": event.externalCustomerId }
            : {}),
          ...(event.currentPeriodStart
            ? { "planSnapshot.currentPeriodStart": event.currentPeriodStart }
            : {}),
          ...(event.currentPeriodEnd
            ? { "planSnapshot.currentPeriodEnd": event.currentPeriodEnd }
            : {}),
          ...(typeof event.cancelAtPeriodEnd === "boolean"
            ? { "planSnapshot.cancelAtPeriodEnd": event.cancelAtPeriodEnd }
            : {}),
        },
      }
    );
  }

  return { alreadyProcessed: false };
}
