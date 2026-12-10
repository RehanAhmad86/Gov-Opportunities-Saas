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
import { hasPaidPlanAccess } from "@/lib/auth/content-access";
import { getSearchTrialStatus } from "@/lib/auth/search-gate";
import { getCurrentUser } from "@/lib/auth/session";
import { parseFinderQuery } from "@/lib/validation/platform-query-params";
import { queryCrossCategoryFinder } from "@/services/platform/discovery-hub.service";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";
import { buildWebOrCollectionPageJsonLd } from "@/lib/seo/schema";

export async function generateMetadata(
  props: PageProps<"/grants/finder">
): Promise<Metadata> {
  return buildPublicPageMetadata({
    pathname: "/grants/finder",
    title: "Aid & Grant Finder — Search US Programs by State",
    description:
      "Search US federal, state, and local grants, safety-net programs, tax credits, and scholarships with Grants Only and official portal filters.",
    searchParams: await props.searchParams,
    allowPurePagination: false,
  });
}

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
  const session = await getCurrentUser();
  const user = session?.user ?? null;
  const isPaid = hasPaidPlanAccess(user);

  const raw: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(sp)) {
    raw[k] = Array.isArray(v) ? v[0] : v;
  }
  const initialFilters = parseFinderQuery(raw);
  const searchTrial = await getSearchTrialStatus();

  const data = await queryCrossCategoryFinder(initialFilters);

  return (
    <FinderWorkspace
      initialFilters={initialFilters}
      initialItems={data.items}
      initialPagination={{ ...data.pagination, isLockedPreview: false }}
      initialCategoryCounts={data.categoryCounts}
      initialGuestLimited={false}
      initialIsPaid={isPaid}
      initialIsGuest={!user}
      initialSearchTrial={searchTrial}
      initialSearchBlocked={false}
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
      <JsonLd
        data={buildWebOrCollectionPageJsonLd({
          pageType: "CollectionPage",
          pathname: "/grants/finder",
          name: "Aid & Grant Finder — Search US Programs by State",
          description:
            "Search US federal, state, and local grants, safety-net programs, tax credits, and scholarships with Grants Only and official portal filters.",
          breadcrumbs: [
            { name: "Home", pathname: "/" },
            { name: "Aid & Grant Finder", pathname: "/grants/finder" },
          ],
        })}
      />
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
              <span>Back to GrabGrant Home</span>
            </Link>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/grants/calculators"
                className="font-medium text-[#e7ba8c] hover:underline"
              >
                Eligibility Calculators →
              </Link>
              <Link
                href="/grants/local-help"
                className="font-medium text-[#e7ba8c] hover:underline"
              >
                Local Assistance Offices →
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
              Search live verified programs across all categories by state, household goal,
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
