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
import { isManualActivationAllowed } from "@/services/billing/billing-provider";

export const metadata: Metadata = {
  title: "Membership Plans & Quotas — GrabGrant",
  description:
    "Compare Free, Basic ($19), Professional ($29), and Premium ($49) plans for tracking applications, PDF exports, deadline email alerts, and custom missing-grant sourcing.",
};

async function PricingLiveBody({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const sp = await searchParams;
  const rawPlan = Array.isArray(sp.plan) ? sp.plan[0] : sp.plan;
  const rawWelcome = Array.isArray(sp.welcome) ? sp.welcome[0] : sp.welcome;
  const rawReturnTo = Array.isArray(sp.returnTo) ? sp.returnTo[0] : sp.returnTo;
  const returnTo = rawReturnTo ? sanitizeNextPath(rawReturnTo, "") : "";
  const session = await getCurrentUser();

  return (
    <PricingWorkspace
      initialAuthenticated={Boolean(session)}
      initialUser={session?.user ?? null}
      initialSelectedPlan={rawPlan ?? ""}
      initialWelcome={rawWelcome === "1"}
      returnTo={returnTo || undefined}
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
            <span>Back to GrabGrant Home</span>
          </Link>

          <div className="mt-4 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#563d2b] bg-[#241811] px-3 py-1 text-xs font-medium text-[#e7ba8c]">
              <ShieldCheckIcon size={13} />
              <span>Membership Plans &amp; Full Access</span>
            </div>
            <h1 className="mt-2.5 text-2xl font-semibold tracking-tight text-[#fbf7f2] sm:text-4xl">
              Unlock every grant, local office, calculator &amp; official portal.
            </h1>
            <p className="mt-2 text-sm text-[#decbb7] sm:text-base">
              Choose the plan that fits your goals—get all categories, exact
              rules and document checklists, unlimited search, tracking tools, and
              clean printable PDFs.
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
