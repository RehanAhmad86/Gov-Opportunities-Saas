import { maskPhone } from "@/lib/auth/identifiers";
import type { AuthUserDTO } from "@/types/auth";
import type { AccountStatus, PlanTier, SubscriptionStatus, UserRole } from "@/models/User";

function toIsoOrNull(value: unknown): string | null {
  if (!value) return null;
  const d = new Date(String(value));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function serializeAuthUser(doc: Record<string, unknown>): AuthUserDTO {
  const plan = (doc.planSnapshot as Record<string, unknown> | undefined) ?? {};
  const usage = (doc.usage as Record<string, unknown> | undefined) ?? {};
  const cal = (doc.calendarFeed as Record<string, unknown> | undefined) ?? {};

  const emailVerifiedAt = toIsoOrNull(doc.emailVerifiedAt);
  const phoneVerifiedAt = toIsoOrNull(doc.phoneVerifiedAt);

  const rawFullName = String(doc.fullName ?? "").trim();
  const rawDisplayName = String(doc.displayName ?? "").trim();
  const emailStr = doc.email ? String(doc.email) : null;
  const emailAlias = emailStr ? emailStr.split("@")[0]?.slice(0, 40) : "";

  return {
    id: String(doc._id),
    fullName: rawFullName,
    displayName: rawDisplayName || rawFullName || emailAlias || "Member",
    email: emailStr,
    phoneMasked: maskPhone(doc.phoneE164 ? String(doc.phoneE164) : null),
    primaryContactChannel:
      doc.primaryContactChannel === "phone" ? "phone" : "email",
    homeState: String(doc.homeState ?? ""),
    timezone: String(doc.timezone ?? "America/New_York"),
    role: (doc.role as UserRole) ?? "member",
    accountStatus: (doc.accountStatus as AccountStatus) ?? "active",
    emailVerified: Boolean(emailVerifiedAt),
    phoneVerified: Boolean(phoneVerifiedAt),
    emailVerifiedAt,
    phoneVerifiedAt,
    lastLoginAt: toIsoOrNull(doc.lastLoginAt),
    createdAt: toIsoOrNull(doc.createdAt) ?? new Date().toISOString(),
    planSnapshot: {
      tier: (plan.tier as PlanTier) ?? "free",
      status: (plan.status as SubscriptionStatus) ?? "none",
      billingInterval:
        plan.billingInterval === "monthly" || plan.billingInterval === "annual"
          ? plan.billingInterval
          : null,
      currentPeriodEnd: toIsoOrNull(plan.currentPeriodEnd),
      cancelAtPeriodEnd: Boolean(plan.cancelAtPeriodEnd),
    },
    usage: {
      windowEndsAt: toIsoOrNull(usage.windowEndsAt) ?? new Date().toISOString(),
      pdfBriefsUsedThisWindow: Number(usage.pdfBriefsUsedThisWindow ?? 0),
      pdfReportsUsedThisWindow: Number(usage.pdfReportsUsedThisWindow ?? 0),
      pdfComparesUsedThisWindow: Number(usage.pdfComparesUsedThisWindow ?? 0),
      conciergeRequestsUsedThisWindow: Number(
        usage.conciergeRequestsUsedThisWindow ?? 0
      ),
      savedPipelineCount: Number(usage.savedPipelineCount ?? 0),
      savedCalculationsCount: Number(usage.savedCalculationsCount ?? 0),
      readinessItemsCount: Number(usage.readinessItemsCount ?? 0),
      activeRenewalsCount: Number(usage.activeRenewalsCount ?? 0),
      freeSearchesUsed: Number(usage.freeSearchesUsed ?? 0),
      freeCalculatorRunsUsed: Number(usage.freeCalculatorRunsUsed ?? 0),
      calculatorRunsUsedThisWindow: Number(
        usage.calculatorRunsUsedThisWindow ?? 0
      ),
    },
    calendarFeedEnabled: Boolean(cal.enabled),
  };
}
