import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import BillingPortalPanel from "@/components/billing/BillingPortalPanel";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import { ChevronLeftIcon, ShieldCheckIcon } from "@/components/ui/Icons";
import {
  getUserEntitlementSummary,
  refreshUsageWindowIfExpired,
} from "@/lib/auth/entitlements";
import { sanitizeNextPath } from "@/lib/auth/safe-redirect";
import { getCurrentUser } from "@/lib/auth/session";
import { isSelfServeBillingEnabled } from "@/services/billing/billing-provider";
import {
  getActiveSubscriptionForUser,
  syncPolarCheckoutSessionForUser,
} from "@/services/billing/subscription.service";
import { buildPrivatePageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPrivatePageMetadata({
  title: "Billing, Plan & Quotas",
  description:
    "View your active GrabGrant membership tier, monthly PDF & sourcing quotas, and renewal settings.",
});

async function BillingLiveBody({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const session = await getCurrentUser();
  if (!session) {
    redirect("/login?next=/dashboard/billing");
  }

  const sp = await searchParams;
  const checkoutStatus = Array.isArray(sp.checkout)
    ? sp.checkout[0]
    : sp.checkout;
  const rawCheckoutId = Array.isArray(sp.checkout_id)
    ? sp.checkout_id[0]
    : sp.checkout_id;

  let checkoutSyncState: "verified" | "pending" | "failed" | "canceled" | null =
    checkoutStatus === "canceled" ? "canceled" : null;
  let checkoutSyncError: string | undefined;

  if (rawCheckoutId) {
    try {
      const syncRes = await syncPolarCheckoutSessionForUser({
        user: session.user,
        checkoutId: rawCheckoutId,
      });
      if (syncRes.state === "verified") {
        checkoutSyncState = "verified";
      } else if (syncRes.state === "pending") {
        checkoutSyncState = "pending";
      } else if (syncRes.state === "failed") {
        checkoutSyncState = "failed";
        checkoutSyncError = syncRes.error;
      }
    } catch (err) {
      console.error("[BillingPage] Polar checkout return sync error:", err);
      checkoutSyncState = "failed";
      checkoutSyncError =
        err instanceof Error
          ? err.message
          : "Checkout verification encountered an issue. If Polar charged your card, webhook confirmation will sync automatically.";
    }
  }

  await refreshUsageWindowIfExpired(session.user.id);
  const refreshed = (await getCurrentUser()) ?? session;
  const { entitlements } = getUserEntitlementSummary(refreshed.user);
  const subscription = await getActiveSubscriptionForUser(refreshed.user.id);

  if (checkoutStatus === "success" && checkoutSyncState === null) {
    const isPaidActive =
      refreshed.user.planSnapshot.tier !== "free" &&
      (refreshed.user.planSnapshot.status === "active" ||
        refreshed.user.planSnapshot.status === "trialing");
    checkoutSyncState = isPaidActive ? "verified" : "pending";
  }

  const rawReturnTo = Array.isArray(sp.returnTo) ? sp.returnTo[0] : sp.returnTo;
  const returnTo = rawReturnTo ? sanitizeNextPath(rawReturnTo, "") : "";

  return (
    <BillingPortalPanel
      user={refreshed.user}
      entitlements={entitlements}
      subscription={subscription}
      checkoutStatus={checkoutSyncState ?? checkoutStatus}
      checkoutError={checkoutSyncError}
      returnTo={returnTo || undefined}
      selfServeBillingEnabled={isSelfServeBillingEnabled()}
    />
  );
}

export default function BillingDashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[#f3ede2]">
      <SiteHeader />

      <section className="relative overflow-hidden bg-[#2b1d14] text-[#fbf7f2]">
        <div className="mx-auto max-w-7xl px-4 pb-8 pt-6 sm:px-6 sm:pb-10 sm:pt-8 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#decbb7]">
            <Link
              href="/account"
              className="inline-flex items-center gap-1.5 font-medium hover:text-[#fbf7f2]"
            >
              <ChevronLeftIcon size={14} />
              <span>Back to Account Overview</span>
            </Link>
            <Link
              href="/grants/pricing"
              className="font-medium text-[#e7ba8c] hover:underline"
            >
              Compare All Plans →
            </Link>
          </div>

          <div className="mt-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#563d2b] bg-[#241811] px-3 py-1 text-xs font-medium text-[#e7ba8c]">
              <ShieldCheckIcon size={13} />
              <span>Membership &amp; Usage Quotas</span>
            </div>
            <h1 className="mt-2.5 text-3xl font-semibold tracking-tight text-[#fbf7f2]">
              Plan &amp; Quota Management
            </h1>
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Suspense
          fallback={
            <div className="h-80 animate-pulse rounded-2xl bg-[#ffffff]" />
          }
        >
          <BillingLiveBody searchParams={searchParams} />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}
