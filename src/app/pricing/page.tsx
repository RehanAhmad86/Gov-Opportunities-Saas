import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import PricingWorkspace from "@/components/billing/PricingWorkspace";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import { ChevronLeftIcon, ShieldCheckIcon } from "@/components/ui/Icons";
import { getCurrentUser } from "@/lib/auth/session";
import { isManualActivationAllowed } from "@/services/billing/billing-provider";

export const metadata: Metadata = {
  title: "Membership Plans & Quotas — FindGovAid",
  description:
    "Compare Free, Basic ($9), Professional ($29), and Premium ($49) plans for tracking applications, PDF exports, deadline email alerts, and custom missing-grant sourcing.",
};

async function PricingLiveBody({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const sp = await searchParams;
  const rawPlan = Array.isArray(sp.plan) ? sp.plan[0] : sp.plan;
  const session = await getCurrentUser();

  return (
    <PricingWorkspace
      initialAuthenticated={Boolean(session)}
      initialUser={session?.user ?? null}
      initialSelectedPlan={rawPlan ?? ""}
      manualActivationAllowed={isManualActivationAllowed()}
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
      <SiteHeader />

      <section className="relative overflow-hidden bg-[#2b1d14] text-[#fbf7f2]">
        <div className="mx-auto max-w-7xl px-4 pb-8 pt-6 sm:px-6 sm:pb-10 sm:pt-8 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#decbb7] hover:text-[#fbf7f2]"
          >
            <ChevronLeftIcon size={14} />
            <span>Back to FindGovAid Home</span>
          </Link>

          <div className="mt-4 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#563d2b] bg-[#241811] px-3 py-1 text-xs font-medium text-[#e7ba8c]">
              <ShieldCheckIcon size={13} />
              <span>Transparent Membership Tiers</span>
            </div>
            <h1 className="mt-2.5 text-3xl font-semibold tracking-tight text-[#fbf7f2] sm:text-4xl">
              Every category stays open. Plans unlock automation &amp; tracking.
            </h1>
            <p className="mt-2 text-sm text-[#decbb7] sm:text-base">
              Browse all 17 categories freely. Upgrade when you want multi-stage
              application pipelines, stacking &amp; appeal guides, automated deadline
              emails, PDF packets, and custom grant sourcing.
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
