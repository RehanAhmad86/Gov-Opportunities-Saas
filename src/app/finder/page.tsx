import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import FinderWorkspace from "@/components/platform/FinderWorkspace";
import {
  ChevronLeftIcon,
  SearchIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import {
  buildGuestAwarePagination,
  resolveDiscoveryWindow,
} from "@/lib/auth/guest-limits";
import { getCurrentUser } from "@/lib/auth/session";
import { parseFinderQuery } from "@/lib/validation/platform-query-params";
import { queryCrossCategoryFinder } from "@/services/platform/discovery-hub.service";

export const metadata: Metadata = {
  title: "Aid & Grant Finder Across All 17 Categories — FindGovAid",
  description:
    "Match federal, state, and local grants, safety-net programs, tax credits, scholarships, and rebates across all 17 categories with Grants Only and Gov Only filters.",
};

function FinderSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-8 sm:px-6 lg:px-8">
      <div className="h-44 animate-pulse rounded-2xl bg-[#ffffff]" />
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="h-64 animate-pulse rounded-2xl bg-[#ffffff]" />
        ))}
      </div>
    </div>
  );
}

async function FinderLiveBody({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const sp = await searchParams;
  const parsedFilters = parseFinderQuery(sp);
  const session = await getCurrentUser();
  const { isGuest, effectiveLimit, effectivePage } = resolveDiscoveryWindow(
    session?.user ?? null,
    "finder",
    parsedFilters.page,
    parsedFilters.limit
  );
  const initialFilters = {
    ...parsedFilters,
    page: effectivePage,
    limit: effectiveLimit,
  };
  const data = await queryCrossCategoryFinder(initialFilters);
  const gated = buildGuestAwarePagination(
    data.pagination,
    isGuest,
    data.items.length
  );

  return (
    <FinderWorkspace
      initialFilters={initialFilters}
      initialItems={data.items}
      initialPagination={gated.pagination}
      initialCategoryCounts={data.categoryCounts}
      initialGuestLimited={gated.guestLimited}
    />
  );
}

export default function FinderPage({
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
                href="/calculators"
                className="font-medium text-[#e7ba8c] hover:underline"
              >
                Eligibility Calculators →
              </Link>
              <Link
                href="/local-help"
                className="font-medium text-[#e7ba8c] hover:underline"
              >
                Local Help Directory →
              </Link>
            </div>
          </div>

          <div className="mt-5 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#563d2b] bg-[#241811] px-3 py-1 text-xs font-medium text-[#e7ba8c]">
              <SearchIcon size={13} />
              <span>Unified Cross-Category Discovery</span>
            </div>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#fbf7f2] sm:text-4xl">
              Aid &amp; Grant Matcher
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#decbb7] sm:text-base">
              Search live verified programs across all 17 categories by state, household goal,
              audience, and government level—with one-click toggles to exclude repayable loans
              or restrict results strictly to official government programs.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#4c3525] bg-[#241811] px-3.5 py-2 text-xs text-[#decbb7]">
              <ShieldCheckIcon size={14} className="shrink-0 text-[#d1975e]" />
              <span>Direct links to official agencies &amp; accredited local partners.</span>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
        <Suspense fallback={<FinderSkeleton />}>
          <FinderLiveBody searchParams={searchParams} />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}
