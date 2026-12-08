import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import Cat17Workspace from "@/components/categories/cat17/Cat17Workspace";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import { ChevronLeftIcon, LayersIcon, ShieldCheckIcon } from "@/components/ui/Icons";
import { prepareGatedCategorySsrContext } from "@/lib/auth/category-gate";
import {
  redactCategoryListingData,
  redactProviderListingData,
} from "@/lib/auth/content-access";
import { formatCompactUsd } from "@/lib/formatting/display";
import {
  parseCat17OpportunitiesQuery,
  parseCat17TabParam,
} from "@/lib/validation/cat17-query-params";
import {
  getCat17OverviewStats,
  lookupCat17DisasterAndRecalls,
  queryCat17AlertsAndFunding,
  queryCat17Opportunities,
  queryCat17Providers,
} from "@/services/cat17/community-query.service";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  buildCategoryJsonLd,
  buildCategoryMetadata,
} from "@/config/categories/category-seo-meta";

export async function generateMetadata(
  props: PageProps<"/grants/categories/other-government-community">
): Promise<Metadata> {
  return buildCategoryMetadata(
    "other-government-community",
    await props.searchParams
  );
}

function Cat17StatsSkeleton() {
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {Array.from({ length: 6 }).map((_, idx) => (
        <div
          key={idx}
          className="h-16 animate-pulse rounded-xl border border-[#442e20] bg-[#291b12]"
        />
      ))}
    </dl>
  );
}

function Cat17WorkspaceSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="h-28 animate-pulse rounded-2xl bg-[#e4d8c8]" />
      <div className="h-12 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff]" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
        <div className="hidden h-96 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff] lg:block" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-60 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff]"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

async function Cat17LiveBody({
  searchParams,
}: {
  searchParams: PageProps<"/grants/categories/other-government-community">["searchParams"];
}) {
  await connection();
  const sp = await searchParams;
  const initialTab = parseCat17TabParam(sp.tab);
  const gateCtx = await prepareGatedCategorySsrContext({
      searchParams: sp,
      parseFilters: parseCat17OpportunitiesQuery,
    });
    const initialFilters = gateCtx.filters;

  const [
    stats,
    initialLookup,
    initialOpportunities,
    initialProviders,
    initialAlerts,
  ] = await Promise.all([
    getCat17OverviewStats(),
    lookupCat17DisasterAndRecalls({
      state: initialFilters.state || "FL",
      fetchLiveExternal: false,
    }),
    queryCat17Opportunities(initialFilters),
    queryCat17Providers({ page: 1, limit: gateCtx.providerLimit }),
    queryCat17AlertsAndFunding({ page: 1, limit: 12 }),
  ]);

  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="min-w-0 rounded-xl border border-[#442e20] bg-[#291b12] px-3.5 py-2.5">
            <dt className="text-[11px] text-[#decbb7]">Active Programs</dt>
            <dd className="mt-0.5 font-mono text-lg font-bold text-emerald-300">
              {stats.opportunitiesTotal}
            </dd>
          </div>
          <div className="min-w-0 rounded-xl border border-[#442e20] bg-[#291b12] px-3.5 py-2.5">
            <dt className="text-[11px] text-[#decbb7]">OpenFEMA Disasters (IA)</dt>
            <dd className="mt-0.5 font-mono text-lg font-bold text-[#e7ba8c]">
              {stats.activeDisastersCount} ({stats.iaDisastersCount} IA)
            </dd>
          </div>
          <div className="min-w-0 rounded-xl border border-[#442e20] bg-[#291b12] px-3.5 py-2.5">
            <dt className="text-[11px] text-[#decbb7]">Nonprofit / 211 Tagged</dt>
            <dd className="mt-0.5 font-mono text-lg font-bold text-[#e7ba8c]">
              {stats.nonprofitCommunityCount} ({stats.closedHistoricalCount} closed)
            </dd>
          </div>
          <div className="min-w-0 rounded-xl border border-[#442e20] bg-[#291b12] px-3.5 py-2.5">
            <dt className="text-[11px] text-[#decbb7]">OEMs, 211 &amp; 311 Hubs</dt>
            <dd className="mt-0.5 font-mono text-lg font-bold text-[#e7ba8c]">
              {stats.providersCount}
            </dd>
          </div>
          <div className="min-w-0 rounded-xl border border-[#442e20] bg-[#291b12] px-3.5 py-2.5">
            <dt className="text-[11px] text-[#decbb7]">FEMA / FCC / FTC / CPSC</dt>
            <dd className="mt-0.5 font-mono text-lg font-bold text-[#e7ba8c]">
              {stats.alertsCount}
            </dd>
          </div>
          <div className="min-w-0 rounded-xl border border-[#442e20] bg-[#291b12] px-3.5 py-2.5">
            <dt className="text-[11px] text-[#decbb7]">FY26 FEMA / Civic ALNs</dt>
            <dd className="mt-0.5 font-mono text-lg font-bold text-[#e7ba8c]">
              {formatCompactUsd(stats.fy26ObligatedUsdTotal)}
            </dd>
          </div>
        </dl>
      </div>

      <div className="bg-[#faf6f0] text-[#1f140e]">
        <Cat17Workspace
          initialTab={initialTab}
          stats={stats}
          initialLookup={initialLookup}
          initialOpportunities={{
            ...redactCategoryListingData(initialOpportunities, gateCtx.user),
            filters: initialFilters,
          }}
          initialProviders={redactProviderListingData(initialProviders, gateCtx.user)}
          initialAlerts={initialAlerts}
          initialLockedPreview={!gateCtx.isPaid}
          initialIsGuest={gateCtx.isGuest}
          initialSearchTrial={gateCtx.searchTrial}
          initialSearchBlocked={gateCtx.searchBlocked}
        />
      </div>
    </>
  );
}

export default function OtherGovernmentCommunityPage(
  props: PageProps<"/grants/categories/other-government-community">
) {
  return (
    <div className="flex min-h-screen flex-col bg-[#faf6f0] text-[#1f140e]">
      <JsonLd data={buildCategoryJsonLd("other-government-community")} />
      <SiteHeader />
      <main className="flex-1">
        <div className="border-b border-[#4c3525] bg-gradient-to-br from-[#231710] via-[#2b1d14] to-[#3a2518] text-[#fbf7f2]">
          <div className="mx-auto max-w-7xl px-4 pt-8 pb-6 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#5c3e2a] bg-[#2f2016] px-3 py-1 text-xs font-medium text-[#decbb7] transition-colors hover:bg-[#3c291d] hover:text-[#fbf7f2]"
              >
                <ChevronLeftIcon size={14} />
                <span>All Categories</span>
              </Link>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-950/60 px-3 py-1 text-[11px] font-semibold text-emerald-200">
                <ShieldCheckIcon size={13} />
                <span>Verified US Agency Directory</span>
              </span>
            </div>

            <div className="mt-5 max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#5c3e2a] bg-[#332217] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#e7ba8c]">
                <LayersIcon size={13} />
                <span>
                  FEMA IHP ($44,800/$46,400) · OpenFEMA · 211 &amp; Food · FCC Lifeline · CFPB / FTC / CPSC · IMLS · NAUPA
                </span>
              </div>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#fbf7f2] sm:text-4xl">
                Disaster Relief, 211 Food Aid &amp; Civic Services Directory
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#decbb7] sm:text-base">
                Navigate FEMA Individual Assistance ($44,800 FY26 → $46,400 FY27), BRIC mitigation,
                SBA disaster loans (repayable), EFSP &amp; TEFAP emergency food alongside Nonprofit 211
                &amp; Feeding America hubs, FCC Lifeline broadband, CPSC safety recalls, IMLS libraries,
                NAUPA unclaimed money, and Alaska PFD.
              </p>
            </div>
          </div>

          <Suspense
            fallback={
              <>
                <div className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8">
                  <Cat17StatsSkeleton />
                </div>
                <div className="bg-[#faf6f0]">
                  <Cat17WorkspaceSkeleton />
                </div>
              </>
            }
          >
            <Cat17LiveBody searchParams={props.searchParams} />
          </Suspense>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

