import { NextResponse, type NextRequest } from "next/server";
import { ALL_PLAN_ENTRIES } from "@/config/billing/plan-entitlements";
import { getUserEntitlementSummary, refreshUsageWindowIfExpired } from "@/lib/auth/entitlements";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getActiveBillingProviderKind,
  isManualActivationAllowed,
  isSelfServeBillingEnabled,
} from "@/services/billing/billing-provider";
import { getActiveSubscriptionForUser } from "@/services/billing/subscription.service";

export async function GET(request: NextRequest) {
  try {
    const session = await getCurrentUser(request);
    if (session) {
      await refreshUsageWindowIfExpired(session.user.id);
    }
    const refreshed = session ? await getCurrentUser(request) : null;
    const summary = getUserEntitlementSummary(refreshed?.user ?? null);
    const subscription = refreshed
      ? await getActiveSubscriptionForUser(refreshed.user.id)
      : null;

    return NextResponse.json(
      {
        ok: true,
        authenticated: Boolean(refreshed),
        providerKind: getActiveBillingProviderKind(),
        manualActivationAllowed: isManualActivationAllowed(),
        selfServeBillingEnabled: isSelfServeBillingEnabled(),
        effectiveTier: summary.tier,
        entitlements: summary.entitlements,
        user: refreshed?.user ?? null,
        subscription,
        catalog: ALL_PLAN_ENTRIES,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("[GET /api/billing/plan]", error);
    return NextResponse.json(
      { ok: false, error: "Failed to load plan & billing status." },
      { status: 500 }
    );
  }
}
