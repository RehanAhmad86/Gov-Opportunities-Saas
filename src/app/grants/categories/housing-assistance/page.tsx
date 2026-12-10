import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import Cat02Workspace from "@/components/categories/cat02/Cat02Workspace";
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
  parseCat02OpportunitiesQuery,
  parseCat02TabParam,
} from "@/lib/validation/cat02-query-params";
import {
  getCat02OverviewStats,
  queryCat02AlertsAndFunding,
  queryCat02Opportunities,
  queryCat02Providers,
} from "@/services/cat02/housing-query.service";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  buildCategoryJsonLd,
  buildCategoryMetadata,
} from "@/config/categories/category-seo-meta";

export async function generateMetadata(
  props: PageProps<"/grants/categories/housing-assistance">
): Promise<Metadata> {
  return buildCategoryMetadata("housing-assistance", await props.searchParams);
}

function Cat02StatsSkeleton() {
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

function Cat02WorkspaceSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap gap-2">
        <div className="h-10 w-52 animate-pulse rounded-full bg-[#e4d8c8]" />
        <div className="h-10 w-52 animate-pulse rounded-full bg-[#e4d8c8]" />
        <div className="h-10 w-44 animate-pulse rounded-full bg-[#e4d8c8]" />
      </div>
      <div className="h-24 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff]" />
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

async function Cat02LiveBody({
  searchParams,
}: {
  searchParams: PageProps<"/grants/categories/housing-assistance">["searchParams"];
}) {
  await connection();
  const sp = await searchParams;
  const initialTab = parseCat02TabParam(sp.tab);
  const gateCtx = await prepareGatedCategorySsrContext({
      searchParams: sp,
      parseFilters: parseCat02OpportunitiesQuery,
    });
    const initialFilters = gateCtx.filters;

  const [stats, initialOpportunities, initialProviders, initialAlerts] =
    await Promise.all([
      getCat02OverviewStats(),
      queryCat02Opportunities(initialFilters),
      queryCat02Providers({ page: 1, limit: gateCtx.providerLimit }),
      queryCat02AlertsAndFunding({ page: 1, limit: 12 }),
    ]);

  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="min-w-0 rounded-xl border border-[#442e20] bg-[#291b12] px-3.5 py-2.5">
            <dt className="text-[11px] text-[#decbb7]">Standing Programs</dt>
            <dd className="mt-0.5 font-mono text-lg font-bold text-[#e7ba8c]">
              {stats.programmesCount}
            </dd>
          </div>
          <div className="min-w-0 rounded-xl border border-[#442e20] bg-[#291b12] px-3.5 py-2.5">
            <dt className="text-[11px] text-[#decbb7]">Active Grant Cycles</dt>
            <dd className="mt-0.5 font-mono text-lg font-bold text-emerald-300">
              {stats.openGrantsCount}
            </dd>
          </div>
          <div className="min-w-0 rounded-xl border border-[#442e20] bg-[#291b12] px-3.5 py-2.5">
            <dt className="text-[11px] text-[#decbb7]">State HFA Portals</dt>
            <dd className="mt-0.5 font-mono text-lg font-bold text-[#e7ba8c]">
              {stats.stateHfaCount}
            </dd>
          </div>
          <div className="min-w-0 rounded-xl border border-[#442e20] bg-[#291b12] px-3.5 py-2.5">
            <dt className="text-[11px] text-[#decbb7]">PHAs &amp; Properties</dt>
            <dd className="mt-0.5 font-mono text-lg font-bold text-[#e7ba8c]">
              {stats.providersCount}
            </dd>
          </div>
          <div className="min-w-0 rounded-xl border border-[#442e20] bg-[#291b12] px-3.5 py-2.5">
            <dt className="text-[11px] text-[#decbb7]">HUD Policy Alerts</dt>
            <dd className="mt-0.5 font-mono text-lg font-bold text-[#e7ba8c]">
              {stats.alertsCount}
            </dd>
          </div>
          <div className="min-w-0 rounded-xl border border-[#442e20] bg-[#291b12] px-3.5 py-2.5">
            <dt className="text-[11px] text-[#decbb7]">FY26 Federal Funds</dt>
            <dd className="mt-0.5 font-mono text-lg font-bold text-[#e7ba8c]">
              {formatCompactUsd(stats.fy26ObligatedUsdTotal)}
            </dd>
          </div>
        </dl>
      </div>

      <div className="bg-[#faf6f0] text-[#1f140e]">
        <Cat02Workspace
          initialTab={initialTab}
          stats={stats}
          initialOpportunities={{
            ...redactCategoryListingData(initialOpportunities),
            filters: initialFilters,
          }}
          initialProviders={redactProviderListingData(initialProviders)}
          initialAlerts={initialAlerts}
          initialLockedPreview={false}
          initialIsPaid={gateCtx.isPaid}
          initialIsGuest={gateCtx.isGuest}
          initialSearchTrial={gateCtx.searchTrial}
          initialSearchBlocked={gateCtx.searchBlocked}
        />
      </div>
    </>
  );
}

export default function HousingAssistancePage(
  props: PageProps<"/grants/categories/housing-assistance">
) {
  return (
    <div className="flex min-h-screen flex-col bg-[#faf6f0] text-[#1f140e]">
      <JsonLd data={buildCategoryJsonLd("housing-assistance")} />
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
                <span>Verified Official Programs</span>
              </span>
            </div>

            <div className="mt-5 max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#5c3e2a] bg-[#332217] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#e7ba8c]">
                <LayersIcon size={13} />
                <span>Section 8 · Public &amp; Affordable Housing · Homebuyer · Shelter</span>
              </div>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#fbf7f2] sm:text-4xl">
                Housing Assistance Programs
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#decbb7] sm:text-base">
                Browse federal Section 8 HCV &amp; Public Housing frameworks, 50-state
                Housing Finance Agency (HFA) portals, HUD-approved foreclosure
                counselors, Section 202 elderly properties, and local PHAs — with loans
                and concluded programs clearly separated.
              </p>
            </div>
          </div>

          <Suspense
            fallback={
              <>
                <div className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8">
                  <Cat02StatsSkeleton />
                </div>
                <div className="bg-[#faf6f0]">
                  <Cat02WorkspaceSkeleton />
                </div>
              </>
            }
          >
            <Cat02LiveBody searchParams={props.searchParams} />
          </Suspense>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
