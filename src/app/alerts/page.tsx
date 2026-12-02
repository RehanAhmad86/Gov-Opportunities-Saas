import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import AlertsWorkspace from "@/components/platform/AlertsWorkspace";
import {
  AlertCircleIcon,
  ChevronLeftIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import { AlertsHubQuerySchema } from "@/lib/validation/platform-query-params";
import { queryAllAlertsDeadlinesAndFunding } from "@/services/platform/discovery-hub.service";

export const metadata: Metadata = {
  title:
    "Deadlines, Federal Policy Alerts & ALN Funding Tracker — FindGovAid",
  description:
    "Track upcoming federal and state application deadlines, live Federal Register rule & notice changes, and USAspending Assistance Listing (ALN) funding totals across all 17 categories.",
};

function AlertsSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-8 sm:px-6 lg:px-8">
      <div className="h-28 animate-pulse rounded-2xl bg-[#ffffff]" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="h-56 animate-pulse rounded-2xl bg-[#ffffff]" />
        ))}
      </div>
    </div>
  );
}

async function AlertsLiveBody({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const sp = await searchParams;
  const parsed = AlertsHubQuerySchema.safeParse({
    category: Array.isArray(sp.category) ? sp.category[0] : sp.category,
    agencySlug: Array.isArray(sp.agencySlug)
      ? sp.agencySlug[0]
      : (sp.agencySlug ?? (Array.isArray(sp.agency) ? sp.agency[0] : sp.agency)),
    q: Array.isArray(sp.q) ? sp.q[0] : sp.q,
    page: Array.isArray(sp.page) ? sp.page[0] : sp.page,
    limit: Array.isArray(sp.limit) ? sp.limit[0] : sp.limit,
  });

  const filters = parsed.success
    ? parsed.data
    : { category: "", agencySlug: "", q: "", page: 1, limit: 12 };

  const data = await queryAllAlertsDeadlinesAndFunding({
    category: filters.category,
    agencySlug: filters.agencySlug,
    q: filters.q,
    page: filters.page,
    limit: filters.limit,
  });

  return (
    <AlertsWorkspace
      initialDeadlines={data.upcomingDeadlines}
      initialAlerts={data.alerts}
      initialPagination={data.pagination}
      agencies={data.agencies}
      categories={data.categories}
      topAlnFunding={data.topAlnFunding}
      totalAlnUsd={data.totalAlnUsd}
      totalAlnRows={data.totalAlnRows}
    />
  );
}

export default function AlertsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[#f3ede2]">
      <SiteHeader />

      <section className="relative overflow-hidden bg-[#2b1d14] text-[#fbf7f2]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-[#b3743c] opacity-20 blur-3xl"
        />
        <div className="relative mx-auto max-w-7xl px-4 pb-8 pt-6 sm:px-6 sm:pb-10 sm:pt-8 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#decbb7]">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-medium transition-colors hover:text-[#fbf7f2]"
            >
              <ChevronLeftIcon size={14} />
              <span>Back to FindGovAid Home</span>
            </Link>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/finder"
                className="font-medium text-[#e7ba8c] hover:underline"
              >
                Aid &amp; Grant Matcher →
              </Link>
              <Link
                href="/calculators"
                className="font-medium text-[#e7ba8c] hover:underline"
              >
                Eligibility Calculators →
              </Link>
            </div>
          </div>

          <div className="mt-5 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#563d2b] bg-[#241811] px-3 py-1 text-xs font-medium text-[#e7ba8c]">
              <AlertCircleIcon size={13} />
              <span>Federal Register, Deadlines &amp; ALN Tracking</span>
            </div>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#fbf7f2] sm:text-4xl">
              Deadlines, Policy Alerts &amp; Funding
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#decbb7] sm:text-base">
              Monitor open &amp; upcoming application closing dates, live Federal Register rule
              and NOFO notices, and Assistance Listing (ALN) obligated dollar flows across all
              17 domains.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#4c3525] bg-[#241811] px-3.5 py-2 text-xs text-[#decbb7]">
              <ShieldCheckIcon size={14} className="shrink-0 text-[#d1975e]" />
              <span>Sourced from Grants.gov, FederalRegister.gov &amp; USAspending.gov.</span>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
        <Suspense fallback={<AlertsSkeleton />}>
          <AlertsLiveBody searchParams={searchParams} />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}
