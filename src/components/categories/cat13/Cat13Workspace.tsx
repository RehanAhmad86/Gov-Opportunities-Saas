"use client";

import { AccessGateHydrator } from "@/components/auth/AccessGateContext";
import GatedCategoryPreviewBrowser from "@/components/categories/GatedCategoryPreviewBrowser";
import GatedCategoryProvidersPreview from "@/components/categories/GatedCategoryProvidersPreview";
import type { SearchTrialStatusDTO } from "@/lib/auth/search-gate";

import Link from "next/link";
import { useCallback, useState } from "react";
import Cat13AlertsAndFunding from "@/components/categories/cat13/Cat13AlertsAndFunding";
import Cat13ProgrammesBrowser from "@/components/categories/cat13/Cat13ProgrammesBrowser";
import Cat13ProvidersDirectory from "@/components/categories/cat13/Cat13ProvidersDirectory";
import {
  AlertCircleIcon,
  BuildingIcon,
  LayersIcon,
} from "@/components/ui/Icons";
import type { Cat13QueryFilters, Cat13Tab } from "@/lib/validation/cat13-query-params";
import type { Cat13OverviewStats } from "@/services/cat13/agriculture-query.service";
import type {
  AlnFundingDTO,
  Cat01FacetCounts,
  OpportunityListItemDTO,
  PaginationMeta,
  PolicyAlertDTO,
  ServiceProviderDTO,
} from "@/types/cat01-discovery";

interface Cat13WorkspaceProps {
  initialTab: Cat13Tab;
  stats: Cat13OverviewStats;
  initialOpportunities: {
    items: OpportunityListItemDTO[];
    pagination: PaginationMeta;
    facets: Cat01FacetCounts;
    filters: Cat13QueryFilters;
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

export default function Cat13Workspace({
  initialTab,
  stats,
  initialOpportunities,
  initialProviders,
  initialAlerts,
  initialLockedPreview = false,
  initialIsGuest = true,
  initialSearchTrial,
  initialSearchBlocked = false,
}: Cat13WorkspaceProps) {
  const isLocked = Boolean(initialLockedPreview || initialOpportunities.pagination.isLockedPreview);
  const [activeTab, setActiveTab] = useState<Cat13Tab>(initialTab);

  const syncUrl = useCallback((tab: Cat13Tab, filters?: Cat13QueryFilters) => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams();
    if (tab !== "programmes") params.set("tab", tab);
    if (filters && tab === "programmes") {
      if (filters.q) params.set("q", filters.q);
      if (filters.state) params.set("state", filters.state);
      if (filters.stateOnly) params.set("stateOnly", "true");
      if (filters.subsection) params.set("subsection", filters.subsection);
      if (filters.fundingInstrument) {
        params.set("fundingInstrument", filters.fundingInstrument);
      }
      if (filters.producerType) params.set("producerType", filters.producerType);
      if (filters.entityType) params.set("entityType", filters.entityType);
      if (filters.level) params.set("level", filters.level);
      if (filters.audience) params.set("audience", filters.audience);
      if (filters.grantsAndCostShareOnly) {
        params.set("grantsAndCostShareOnly", "true");
      }
      if (filters.loansOnly) params.set("loansOnly", "true");
      if (filters.disasterReliefOnly) params.set("disasterReliefOnly", "true");
      if (filters.requiresFsaFarmNumberOnly) {
        params.set("requiresFsaFarmNumberOnly", "true");
      }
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

  const handleTabChange = (nextTab: Cat13Tab) => {
    setActiveTab(nextTab);
    syncUrl(nextTab);
  };

  const handleOpportunitiesSync = useCallback(
    (filters: Cat13QueryFilters) => {
      syncUrl("programmes", filters);
    },
    [syncUrl]
  );

  const tabs: Array<{
    id: Cat13Tab;
    label: string;
    countLabel: string;
    icon: typeof LayersIcon;
  }> = [
    {
      id: "programmes",
      label: "USDA Farm Grants, Cost-Share & Loans",
      countLabel: String(stats.opportunitiesTotal),
      icon: LayersIcon,
    },
    {
      id: "providers",
      label: "USDA State Hubs, Dept. of Ag & SARE",
      countLabel: String(stats.providersCount),
      icon: BuildingIcon,
    },
    {
      id: "alerts",
      label: "FY26 USDA ALN Funding & Notices",
      countLabel: String(stats.alertsCount),
      icon: AlertCircleIcon,
    },
  ];

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <AccessGateHydrator
        isPaid={!isLocked}
        isGuest={initialIsGuest}
        searchTrial={initialSearchTrial}
        searchBlocked={initialSearchBlocked}
      />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#cbb8a0] bg-[#f3ece2] px-4 py-3 text-xs text-[#1f140e] sm:text-sm">
        <div className="flex min-w-0 items-center gap-2.5">
          <AlertCircleIcon size={16} className="shrink-0 text-[#5c371d]" />
          <span className="min-w-0 break-words">
            <strong className="text-[#5c371d]">First Step for Producers:</strong> Most
            NRCS EQIP/CSP &amp; FSA programs require a free{" "}
            <strong>FSA Farm &amp; Tract Number</strong> at your County USDA Service
            Center. FSA Farm &amp; Emergency Loans (`10.404`–`10.407`) are clearly tagged
            as repayable loans, separate from non-repayable grants &amp; cost-share.
          </span>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Link
            href="/grants/categories/business-grants-and-funding?q=REAP"
            className="rounded-full border border-[#5c371d] bg-[#ffffff] px-3 py-1 text-xs font-semibold text-[#5c371d] hover:bg-[#5c371d] hover:text-[#ffffff]"
          >
            REAP &amp; VAPG (10)
          </Link>
          <Link
            href="/grants/categories/housing-assistance?q=504"
            className="rounded-full border border-[#5c371d] bg-[#ffffff] px-3 py-1 text-xs font-semibold text-[#5c371d] hover:bg-[#5c371d] hover:text-[#ffffff]"
          >
            Rural Housing 502/504 (02)
          </Link>
          <Link
            href="/grants/categories/nonprofit-and-ngo-funding?q=10.766"
            className="rounded-full border border-[#5c371d] bg-[#ffffff] px-3 py-1 text-xs font-semibold text-[#5c371d] hover:bg-[#5c371d] hover:text-[#ffffff]"
          >
            Community Facilities (11)
          </Link>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Agriculture & Rural Development Views"
        className="mb-6 flex flex-wrap gap-2 border-b border-[#e4d8c8] pb-4"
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
          endpoint="/api/cat-13/opportunities"
          currentPath="/grants/categories/agriculture-and-rural-dev"
          resourceLabel="programs & official portals"
          initialItems={initialOpportunities.items}
          initialPagination={initialOpportunities.pagination}
          initialQuery={initialOpportunities.filters?.q ?? ""}
        />
      ) : (
        <Cat13ProgrammesBrowser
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
          endpoint="/api/cat-13/providers"
          currentPath="/grants/categories/agriculture-and-rural-dev"
          resourceLabel="local offices & agencies"
          initialItems={initialProviders.items}
          initialPagination={initialProviders.pagination}
        />
      ) : (
        <Cat13ProvidersDirectory
          initialItems={initialProviders.items}
          initialPagination={initialProviders.pagination}
          initialFacets={initialProviders.facets}
        />
      )
      )}

      {activeTab === "alerts" && (
        <Cat13AlertsAndFunding
          initialAlerts={initialAlerts.alerts}
          initialPagination={initialAlerts.pagination}
          agencies={initialAlerts.agencies}
          alnFunding={initialAlerts.alnFunding}
        />
      )}
    </section>
  );
}
