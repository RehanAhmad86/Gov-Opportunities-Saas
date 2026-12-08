import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import Cat16Workspace from "@/components/categories/cat16/Cat16Workspace";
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
  parseCat16OpportunitiesQuery,
  parseCat16TabParam,
} from "@/lib/validation/cat16-query-params";
import {
  evaluateCat16GidsAndScreener,
  getCat16OverviewStats,
  queryCat16AlertsAndFunding,
  queryCat16Opportunities,
  queryCat16Providers,
} from "@/services/cat16/disability-veterans-query.service";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  buildCategoryJsonLd,
  buildCategoryMetadata,
} from "@/config/categories/category-seo-meta";

export async function generateMetadata(
  props: PageProps<"/grants/categories/disability-and-veterans-support">
): Promise<Metadata> {
  return buildCategoryMetadata(
    "disability-and-veterans-support",
    await props.searchParams
  );
}

function Cat16StatsSkeleton() {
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

function Cat16WorkspaceSkeleton() {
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

async function Cat16LiveBody({
  searchParams,
}: {
  searchParams: PageProps<"/grants/categories/disability-and-veterans-support">["searchParams"];
}) {
  await connection();
  const sp = await searchParams;
  const initialTab = parseCat16TabParam(sp.tab);
  const gateCtx = await prepareGatedCategorySsrContext({
      searchParams: sp,
      parseFilters: parseCat16OpportunitiesQuery,
    });
    const initialFilters = gateCtx.filters;

  const [
    stats,
    initialScreener,
    initialOpportunities,
    initialProviders,
    initialAlerts,
  ] = await Promise.all([
    getCat16OverviewStats(),
    evaluateCat16GidsAndScreener({
      state: initialFilters.state || "TX",
      schoolQuery: "university",
      track: "veteran",
      vaRatingPct: 50,
      disabilityOnsetAge: 35,
      monthlyEarningsUsd: 1200,
      fetchLiveGids: false,
    }),
    queryCat16Opportunities(initialFilters),
    queryCat16Providers({ page: 1, limit: gateCtx.providerLimit }),
    queryCat16AlertsAndFunding({ page: 1, limit: 12 }),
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
            <dt className="text-[11px] text-[#decbb7]">State DVA &amp; P&amp;T Relief</dt>
            <dd className="mt-0.5 font-mono text-lg font-bold text-[#e7ba8c]">
              {stats.stateVetTaxReliefCount} states
            </dd>
          </div>
          <div className="min-w-0 rounded-xl border border-[#442e20] bg-[#291b12] px-3.5 py-2.5">
            <dt className="text-[11px] text-[#decbb7]">State SDI / PFML</dt>
            <dd className="mt-0.5 font-mono text-lg font-bold text-[#e7ba8c]">
              {stats.stateSdiStatesCount} states
            </dd>
          </div>
          <div className="min-w-0 rounded-xl border border-[#442e20] bg-[#291b12] px-3.5 py-2.5">
            <dt className="text-[11px] text-[#decbb7]">DVA, CILs &amp; GIDS Schools</dt>
            <dd className="mt-0.5 font-mono text-lg font-bold text-[#e7ba8c]">
              {stats.providersCount} ({stats.gidsSchoolsCount} GIDS)
            </dd>
          </div>
          <div className="min-w-0 rounded-xl border border-[#442e20] bg-[#291b12] px-3.5 py-2.5">
            <dt className="text-[11px] text-[#decbb7]">VA &amp; SSA Policy Alerts</dt>
            <dd className="mt-0.5 font-mono text-lg font-bold text-[#e7ba8c]">
              {stats.alertsCount}
            </dd>
          </div>
          <div className="min-w-0 rounded-xl border border-[#442e20] bg-[#291b12] px-3.5 py-2.5">
            <dt className="text-[11px] text-[#decbb7]">FY26 VA / VR / SSDI ALNs</dt>
            <dd className="mt-0.5 font-mono text-lg font-bold text-[#e7ba8c]">
              {formatCompactUsd(stats.fy26ObligatedUsdTotal)}
            </dd>
          </div>
        </dl>
      </div>

      <div className="bg-[#faf6f0] text-[#1f140e]">
        <Cat16Workspace
          initialTab={initialTab}
          stats={stats}
          initialScreener={initialScreener}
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

export default function DisabilityAndVeteransSupportPage(
  props: PageProps<"/grants/categories/disability-and-veterans-support">
) {
  return (
    <div className="flex min-h-screen flex-col bg-[#faf6f0] text-[#1f140e]">
      <JsonLd data={buildCategoryJsonLd("disability-and-veterans-support")} />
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
                  SSDI / SSI (&lt;65) · ABLE (&lt;46) · VA Comp &amp; Pension · SAH/SHA/HISA · GI Bill &amp; VET TEC 2.0 · VetCert
                </span>
              </div>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#fbf7f2] sm:text-4xl">
                Disability &amp; Veterans Support Directory
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#decbb7] sm:text-base">
                Navigate SSDI/SSI (&lt;65), expanded ABLE (&lt;46 onset), State VR &amp;
                free Access Passes, VA Compensation &amp; Pension A&amp;A, FY27 SAH
                ($133,042), GI Bill GIDS schools &amp; VET TEC 2.0, 50-state 100% P&amp;T
                property tax exemptions, and free CVSO/CIL advocacy.
              </p>
            </div>
          </div>

          <Suspense
            fallback={
              <>
                <div className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8">
                  <Cat16StatsSkeleton />
                </div>
                <div className="bg-[#faf6f0]">
                  <Cat16WorkspaceSkeleton />
                </div>
              </>
            }
          >
            <Cat16LiveBody searchParams={props.searchParams} />
          </Suspense>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
