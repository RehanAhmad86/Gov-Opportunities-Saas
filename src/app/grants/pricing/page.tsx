import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import PricingWorkspace from "@/components/billing/PricingWorkspace";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import { ChevronLeftIcon, ShieldCheckIcon } from "@/components/ui/Icons";
import { sanitizeNextPath } from "@/lib/auth/safe-redirect";
import { getCurrentUser } from "@/lib/auth/session";
import {
  isManualActivationAllowed,
  isSelfServeBillingEnabled,
} from "@/services/billing/billing-provider";
import { PLAN_CATALOG } from "@/config/billing/plan-entitlements";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";
import { buildWebOrCollectionPageJsonLd } from "@/lib/seo/schema";

export async function generateMetadata(
  props: PageProps<"/grants/pricing">
): Promise<Metadata> {
  const pricingSummary = `Compare ${PLAN_CATALOG.free.name}, ${PLAN_CATALOG.basic.name} ($${PLAN_CATALOG.basic.monthlyPriceUsd}/mo), ${PLAN_CATALOG.professional.name} ($${PLAN_CATALOG.professional.monthlyPriceUsd}/mo), and ${PLAN_CATALOG.premium.name} ($${PLAN_CATALOG.premium.monthlyPriceUsd}/mo) plans for US grant alerts, PDF exports, and tracking.`;
  return buildPublicPageMetadata({
    pathname: "/grants/pricing",
    title: "Grab Grant Plans & Membership Pricing",
    description: pricingSummary,
    searchParams: await props.searchParams,
    allowPurePagination: false,
  });
}

async function PricingLiveBody({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const sp = await searchParams;
  const rawPlan = Array.isArray(sp.plan) ? sp.plan[0] : sp.plan;
  const rawWelcome = Array.isArray(sp.welcome) ? sp.welcome[0] : sp.welcome;
  const rawCheckout = Array.isArray(sp.checkout) ? sp.checkout[0] : sp.checkout;
  const rawInterval = Array.isArray(sp.interval) ? sp.interval[0] : sp.interval;
  const rawReturnTo = Array.isArray(sp.returnTo) ? sp.returnTo[0] : sp.returnTo;
  const returnTo = rawReturnTo ? sanitizeNextPath(rawReturnTo, "") : "";
  const session = await getCurrentUser();

  return (
    <PricingWorkspace
      initialAuthenticated={Boolean(session)}
      initialUser={session?.user ?? null}
      initialSelectedPlan={rawPlan ?? ""}
      initialWelcome={rawWelcome === "1"}
      initialCheckoutStatus={rawCheckout ?? ""}
      initialInterval={rawInterval === "annual" ? "annual" : undefined}
      returnTo={returnTo || undefined}
      manualActivationAllowed={isManualActivationAllowed()}
      selfServeBillingEnabled={isSelfServeBillingEnabled()}
    />
  );
}

export default function PricingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[#f3ede2]">
      <JsonLd
        data={buildWebOrCollectionPageJsonLd({
          pageType: "WebPage",
          pathname: "/grants/pricing",
          name: "GrabGrant Plans & Membership Pricing",
          description: `Compare ${PLAN_CATALOG.free.name}, ${PLAN_CATALOG.basic.name} ($${PLAN_CATALOG.basic.monthlyPriceUsd}/mo), ${PLAN_CATALOG.professional.name} ($${PLAN_CATALOG.professional.monthlyPriceUsd}/mo), and ${PLAN_CATALOG.premium.name} ($${PLAN_CATALOG.premium.monthlyPriceUsd}/mo) GrabGrant plans.`,
          breadcrumbs: [
            { name: "Home", pathname: "/" },
            { name: "Plans & Pricing", pathname: "/grants/pricing" },
          ],
        })}
      />
      <SiteHeader />

      <section className="relative overflow-hidden bg-[#2b1d14] text-[#fbf7f2]">
        <div className="mx-auto max-w-7xl px-4 pb-8 pt-6 sm:px-6 sm:pb-10 sm:pt-8 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#decbb7] hover:text-[#fbf7f2]"
          >
            <ChevronLeftIcon size={14} />
            <span>Back to GrabGrant Home</span>
          </Link>

          <div className="mt-4 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#563d2b] bg-[#241811] px-3 py-1 text-xs font-medium text-[#e7ba8c]">
              <ShieldCheckIcon size={13} />
              <span>Workspace Tools &amp; Automation Plans</span>
            </div>
            <h1 className="mt-2.5 text-2xl font-semibold tracking-tight text-[#fbf7f2] sm:text-4xl">
              Upgrade your grant pipeline, calculators, alerts &amp; PDF exports.
            </h1>
            <p className="mt-2 text-sm text-[#decbb7] sm:text-base">
              Public grant browsing and official .gov portals are free for everyone.
              Paid plans fund workflow software—higher calculator runs, pipeline tracking,
              deadline digests, statutory threshold references, and printable PDF packets.
            </p>
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Suspense
          fallback={
            <div className="h-96 animate-pulse rounded-2xl bg-[#ffffff]" />
          }
        >
          <PricingLiveBody searchParams={searchParams} />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}
