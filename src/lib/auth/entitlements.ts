import {
  getPlanEntitlements,
  type EffectiveTier,
  type PlanEntitlements,
} from "@/config/billing/plan-entitlements";
import { AuthError } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongodb";
import { UserModel, type PlanTier } from "@/models/User";
import type { AuthUserDTO } from "@/types/auth";

export type QuotaResourceKey =
  | "pipeline"
  | "calculation"
  | "pdfBrief"
  | "pdfReport"
  | "pdfCompare"
  | "conciergeRequest"
  | "renewal";

/**
 * Resolves the authoritative plan tier for a user considering period expiration
 * and active/canceled grace rules. Expired paid plans gracefully drop to "free"
 * without deleting existing user data.
 */
export function getEffectivePlanTier(user: AuthUserDTO | null): EffectiveTier {
  if (!user) return "guest";

  const { tier, status, currentPeriodEnd } = user.planSnapshot;
  if (tier === "free") return "free";

  const now = Date.now();
  const periodEndMs = currentPeriodEnd ? new Date(currentPeriodEnd).getTime() : 0;

  if (status === "active" || status === "trialing") {
    if (!periodEndMs || periodEndMs > now) return tier;
    return "free";
  }

  if (status === "canceled" || status === "past_due") {
    if (periodEndMs > now) return tier;
    return "free";
  }

  return "free";
}

export function getUserEntitlementSummary(user: AuthUserDTO | null): {
  tier: EffectiveTier;
  isGuest: boolean;
  entitlements: PlanEntitlements;
} {
  const tier = getEffectivePlanTier(user);
  return {
    tier,
    isGuest: tier === "guest",
    entitlements: getPlanEntitlements(tier),
  };
}

function getLimitForQuota(
  entitlements: PlanEntitlements,
  key: QuotaResourceKey
): { limit: number; usedField: keyof AuthUserDTO["usage"]; label: string } {
  switch (key) {
    case "pipeline":
      return {
        limit: entitlements.savedPipelineMax,
        usedField: "savedPipelineCount",
        label: "saved pipeline grants",
      };
    case "calculation":
      return {
        limit: entitlements.savedCalculationsMax,
        usedField: "savedCalculationsCount",
        label: "saved eligibility checks",
      };
    case "pdfBrief":
      return {
        limit: entitlements.pdfBriefsPerMonth,
        usedField: "pdfBriefsUsedThisWindow",
        label: "monthly Single-Grant Brief PDFs",
      };
    case "pdfReport":
      return {
        limit: entitlements.pdfReportsPerMonth,
        usedField: "pdfReportsUsedThisWindow",
        label: "monthly Pipeline Report PDFs",
      };
    case "pdfCompare":
      return {
        limit: entitlements.pdfComparesPerMonth,
        usedField: "pdfComparesUsedThisWindow",
        label: "monthly Side-by-Side Comparison PDFs",
      };
    case "conciergeRequest":
      return {
        limit: entitlements.conciergeRequestsPerMonth,
        usedField: "conciergeRequestsUsedThisWindow",
        label: "monthly custom missing-grant requests",
      };
    case "renewal":
      return {
        limit: entitlements.renewalTrackersMax,
        usedField: "activeRenewalsCount",
        label: "active renewal trackers",
      };
  }
}

/**
 * Checks whether the caller has sufficient plan quota for a guarded action.
 * Always runs server-side before database writes or expensive PDF exports.
 */
export function assertQuotaAllowance(
  user: AuthUserDTO | null,
  key: QuotaResourceKey,
  increment = 1
): { limit: number; used: number; remaining: number | null } {
  if (!user) {
    throw new AuthError("Please sign in to access this feature.", 401);
  }

  const tier = getEffectivePlanTier(user);
  const entitlements = getPlanEntitlements(tier);
  const { limit, usedField, label } = getLimitForQuota(entitlements, key);
  const used = Number(user.usage[usedField] ?? 0);

  if (limit === -1) {
    return { limit: -1, used, remaining: null };
  }

  if (limit === 0) {
    throw new AuthError(
      `Your current ${tier.toUpperCase()} plan does not include ${label}. Upgrade on /grants/pricing to unlock this tool.`,
      403
    );
  }

  if (used + increment > limit) {
    throw new AuthError(
      `Quota reached (${used}/${limit} ${label}). Upgrade your plan on /grants/pricing for higher limits.`,
      403
    );
  }

  return { limit, used, remaining: Math.max(0, limit - used - increment) };
}

/**
 * Rolls monthly export and concierge usage counters forward when the 30-day window expires.
 * Never alters lifetime saved counts (pipeline, calculations, renewals, readiness items).
 */
export async function refreshUsageWindowIfExpired(userId: string): Promise<void> {
  await connectToDatabase();
  const now = new Date();
  const nextWindowEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  await UserModel.updateOne(
    {
      _id: userId,
      "usage.windowEndsAt": { $lte: now },
    },
    {
      $set: {
        "usage.windowStartAt": now,
        "usage.windowEndsAt": nextWindowEnd,
        "usage.pdfBriefsUsedThisWindow": 0,
        "usage.pdfReportsUsedThisWindow": 0,
        "usage.pdfComparesUsedThisWindow": 0,
        "usage.conciergeRequestsUsedThisWindow": 0,
        "usage.calculatorRunsUsedThisWindow": 0,
      },
    }
  );
}

export function getSuggestedUpgradeTier(current: PlanTier): PlanTier {
  if (current === "free") return "basic";
  if (current === "basic") return "professional";
  return "premium";
}
