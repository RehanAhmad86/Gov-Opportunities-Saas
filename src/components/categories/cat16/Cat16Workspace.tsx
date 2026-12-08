"use client";

import { AccessGateHydrator } from "@/components/auth/AccessGateContext";
import GatedCategoryPreviewBrowser from "@/components/categories/GatedCategoryPreviewBrowser";
import GatedCategoryProvidersPreview from "@/components/categories/GatedCategoryProvidersPreview";
import type { SearchTrialStatusDTO } from "@/lib/auth/search-gate";

import Link from "next/link";
import { useCallback, useState } from "react";
import Cat16AlertsAndFunding from "@/components/categories/cat16/Cat16AlertsAndFunding";
import Cat16ProgrammesBrowser from "@/components/categories/cat16/Cat16ProgrammesBrowser";
import Cat16ProvidersDirectory from "@/components/categories/cat16/Cat16ProvidersDirectory";
import Cat16ScreenerAndGidsPanel from "@/components/categories/cat16/Cat16ScreenerAndGidsPanel";
import {
  AlertCircleIcon,
  BuildingIcon,
  LayersIcon,
} from "@/components/ui/Icons";
import type { Cat16QueryFilters, Cat16Tab } from "@/lib/validation/cat16-query-params";
import type {
  Cat16OverviewStats,
  Cat16ScreenerResult,
} from "@/services/cat16/disability-veterans-query.service";
import type {
  AlnFundingDTO,
  Cat01FacetCounts,
  OpportunityListItemDTO,
  PaginationMeta,
  PolicyAlertDTO,
  ServiceProviderDTO,
} from "@/types/cat01-discovery";

interface Cat16WorkspaceProps {
  initialTab: Cat16Tab;
  stats: Cat16OverviewStats;
  initialScreener: Cat16ScreenerResult;
  initialOpportunities: {
    items: OpportunityListItemDTO[];
    pagination: PaginationMeta;
    facets: Cat01FacetCounts;
    filters: Cat16QueryFilters;
  };
  initialProviders: {
    items: ServiceProviderDTO[];
    pagination: PaginationMeta;
    facets: { states: string[]; providerTypes: string[] };
  };
  initialAlerts: {
    alerts: PolicyAlertDTO[];
    pagination: PaginationMeta;
    agencies: string[];
    alnFunding: AlnFundingDTO[];
  };
  initialLockedPreview?: boolean;
  initialIsGuest?: boolean;
  initialSearchTrial?: SearchTrialStatusDTO;
  initialSearchBlocked?: boolean;
}

export default function Cat16Workspace({
  initialTab,
  stats,
  initialScreener,
  initialOpportunities,
  initialProviders,
  initialAlerts,
  initialLockedPreview = false,
  initialIsGuest = true,
  initialSearchTrial,
  initialSearchBlocked = false,
}: Cat16WorkspaceProps) {
  const isLocked = Boolean(initialLockedPreview || initialOpportunities.pagination.isLockedPreview);
  const [activeTab, setActiveTab] = useState<Cat16Tab>(initialTab);

  const syncUrl = useCallback((tab: Cat16Tab, filters?: Cat16QueryFilters) => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams();
    if (tab !== "programmes") params.set("tab", tab);
    if (filters && tab === "programmes") {
      if (filters.q) params.set("q", filters.q);
      if (filters.state) params.set("state", filters.state);
      if (filters.stateOnly) params.set("stateOnly", "true");
      if (filters.subsection) params.set("subsection", filters.subsection);
      if (filters.targetGroup) params.set("targetGroup", filters.targetGroup);
      if (filters.vaRating) params.set("vaRating", filters.vaRating);
      if (filters.entityType) params.set("entityType", filters.entityType);
      if (filters.level) params.set("level", filters.level);
      if (filters.audience) params.set("audience", filters.audience);
      if (filters.ableUnder46Only) params.set("ableUnder46Only", "true");
      if (filters.noIncomeTestOnly) params.set("noIncomeTestOnly", "true");
      if (filters.propertyTaxOnly) params.set("propertyTaxOnly", "true");
      if (filters.giBillVettecOnly) params.set("giBillVettecOnly", "true");
      if (filters.includeClosed) params.set("includeClosed", "true");
      if (filters.sort !== "best") params.set("sort", filters.sort);
      if (filters.page > 1) params.set("page", String(filters.page));
    }
    const qs = params.toString();
    const target = qs
      ? `${window.location.pathname}?${qs}`
      : window.location.pathname;
    window.history.replaceState(null, "", target);
  }, []);

  const handleTabChange = (nextTab: Cat16Tab) => {
    setActiveTab(nextTab);
    syncUrl(nextTab);
  };

  const handleOpportunitiesSync = useCallback(
    (filters: Cat16QueryFilters) => {
      syncUrl("programmes", filters);
    },
    [syncUrl]
  );

  const tabs: Array<{
    id: Cat16Tab;
    label: string;
    countLabel: string;
    icon: typeof LayersIcon;
  }> = [
    {
      id: "programmes",
      label: "SSDI, ABLE (<46), VA Comp, SAH & GI Bill",
      countLabel: String(stats.opportunitiesTotal),
      icon: LayersIcon,
    },
    {
      id: "providers",
      label: "VA GIDS Schools, State DVA, CILs & Accredited Help",
      countLabel: String(stats.providersCount),
      icon: BuildingIcon,
    },
    {
      id: "alerts",
      label: "VA / SSA Policy Alerts & FY26 ALN Funding",
      countLabel: String(stats.alertsCount),
      icon: AlertCircleIcon,
    },
  ];

  return (
    <section className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <AccessGateHydrator
        isPaid={!isLocked}
        isGuest={initialIsGuest}
        searchTrial={initialSearchTrial}
        searchBlocked={initialSearchBlocked}
      />
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 sm:text-sm">
        <div className="flex min-w-0 items-center gap-2.5">
          <AlertCircleIcon size={16} className="shrink-0 text-amber-800" />
          <span className="min-w-0 break-words">
            <strong className="text-amber-900">2026–2027 Statutory Highlights:</strong>{" "}
            <strong>ABLE</strong> onset age expanded to <strong>&lt;46</strong>{" "}
            (Jan 1, 2026); <strong>VET TEC 2.0</strong> active through{" "}
            <strong>Sept 30, 2027</strong> (4,000/FY cap); FY27{" "}
            <strong>SAH</strong> rises to <strong>$133,042</strong>; 2027{" "}
            <strong>SSDI Non-Blind SGA</strong> <strong>$1,770/mo</strong>.
            Never pay unaccredited claim sharks — use free CVSOs/VSOs.
          </span>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Link
            href="/grants/categories/senior-citizens-and-retirement"
            className="rounded-full border border-amber-800 bg-[#ffffff] px-3 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-800 hover:text-[#ffffff]"
          >
            SSI Aged 65+ &amp; Tax (15)
          </Link>
          <Link
            href="/grants/categories/housing-assistance"
            className="rounded-full border border-amber-800 bg-[#ffffff] px-3 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-800 hover:text-[#ffffff]"
          >
            Section 8 Housing (02)
          </Link>
          <Link
            href="/grants/categories/business-grants-and-funding"
            className="rounded-full border border-amber-800 bg-[#ffffff] px-3 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-800 hover:text-[#ffffff]"
          >
            SBA Business Loans (10)
          </Link>
        </div>
      </div>

      <Cat16ScreenerAndGidsPanel initialResult={initialScreener} />

      <div
        role="tablist"
        aria-label="Disability & Veterans Views"
        className="flex flex-wrap gap-2 border-b border-[#e4d8c8] pb-4"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleTabChange(tab.id)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                isActive
                  ? "bg-[#5c371d] text-[#ffffff] shadow-sm"
                  : "border border-[#d4c1aa] bg-[#ffffff] text-[#3f2d22] hover:bg-[#f3ece2]"
              }`}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                  isActive
                    ? "bg-[#764827] text-[#ffffff]"
                    : "bg-[#f3ece2] text-[#5c371d]"
                }`}
              >
                {tab.countLabel}
              </span>
            </button>
          );
        })}
      </div>

      {activeTab === "programmes" && (
        isLocked ? (
        <GatedCategoryPreviewBrowser
          endpoint="/api/cat-16/opportunities"
          currentPath="/grants/categories/disability-and-veterans-support"
          resourceLabel="programs & official portals"
          initialItems={initialOpportunities.items}
          initialPagination={initialOpportunities.pagination}
          initialQuery={initialOpportunities.filters?.q ?? ""}
        />
      ) : (
        <Cat16ProgrammesBrowser
          initialItems={initialOpportunities.items}
          initialPagination={initialOpportunities.pagination}
          initialFacets={initialOpportunities.facets}
          initialFilters={initialOpportunities.filters}
          onSyncUrlParams={handleOpportunitiesSync}
        />
      )
      )}

      {activeTab === "providers" && (
        isLocked ? (
        <GatedCategoryProvidersPreview
          endpoint="/api/cat-16/providers"
          currentPath="/grants/categories/disability-and-veterans-support"
          resourceLabel="local offices & agencies"
          initialItems={initialProviders.items}
          initialPagination={initialProviders.pagination}
        />
      ) : (
        <Cat16ProvidersDirectory
          initialItems={initialProviders.items}
          initialPagination={initialProviders.pagination}
          initialFacets={initialProviders.facets}
        />
      )
      )}

      {activeTab === "alerts" && (
        <Cat16AlertsAndFunding
          initialAlerts={initialAlerts.alerts}
          initialPagination={initialAlerts.pagination}
          agencies={initialAlerts.agencies}
          alnFunding={initialAlerts.alnFunding}
        />
      )}
    </section>
  );
}
