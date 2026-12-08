"use client";

import { AccessGateHydrator } from "@/components/auth/AccessGateContext";
import GatedCategoryPreviewBrowser from "@/components/categories/GatedCategoryPreviewBrowser";
import GatedCategoryProvidersPreview from "@/components/categories/GatedCategoryProvidersPreview";
import type { SearchTrialStatusDTO } from "@/lib/auth/search-gate";

import { useCallback, useState } from "react";
import Cat04AlertsAndFunding from "@/components/categories/cat04/Cat04AlertsAndFunding";
import Cat04ProgrammesBrowser from "@/components/categories/cat04/Cat04ProgrammesBrowser";
import Cat04ProvidersDirectory from "@/components/categories/cat04/Cat04ProvidersDirectory";
import {
  AlertCircleIcon,
  BuildingIcon,
  LayersIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import type { Cat04QueryFilters, Cat04Tab } from "@/lib/validation/cat04-query-params";
import type { Cat04OverviewStats } from "@/services/cat04/childcare-query.service";
import type {
  AlnFundingDTO,
  Cat01FacetCounts,
  OpportunityListItemDTO,
  PaginationMeta,
  PolicyAlertDTO,
  ServiceProviderDTO,
} from "@/types/cat01-discovery";

interface Cat04WorkspaceProps {
  initialTab: Cat04Tab;
  stats: Cat04OverviewStats;
  initialOpportunities: {
    items: OpportunityListItemDTO[];
    pagination: PaginationMeta;
    facets: Cat01FacetCounts;
    filters: Cat04QueryFilters;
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

export default function Cat04Workspace({
  initialTab,
  stats,
  initialOpportunities,
  initialProviders,
  initialAlerts,
  initialLockedPreview = false,
  initialIsGuest = true,
  initialSearchTrial,
  initialSearchBlocked = false,
}: Cat04WorkspaceProps) {
  const isLocked = Boolean(initialLockedPreview || initialOpportunities.pagination.isLockedPreview);
  const [activeTab, setActiveTab] = useState<Cat04Tab>(initialTab);

  const syncUrl = useCallback((tab: Cat04Tab, filters?: Cat04QueryFilters) => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams();
    if (tab !== "programmes") params.set("tab", tab);
    if (filters && tab === "programmes") {
      if (filters.q) params.set("q", filters.q);
      if (filters.state) params.set("state", filters.state);
      if (filters.stateOnly) params.set("stateOnly", "true");
      if (filters.subsection) params.set("subsection", filters.subsection);
      if (filters.entityType) params.set("entityType", filters.entityType);
      if (filters.level) params.set("level", filters.level);
      if (filters.assistanceType) params.set("assistanceType", filters.assistanceType);
      if (filters.audience) params.set("audience", filters.audience);
      if (filters.sourceClassification) {
        params.set("sourceClassification", filters.sourceClassification);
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

  const handleTabChange = (nextTab: Cat04Tab) => {
    setActiveTab(nextTab);
    syncUrl(nextTab);
  };

  const handleOpportunitiesSync = useCallback(
    (filters: Cat04QueryFilters) => {
      syncUrl("programmes", filters);
    },
    [syncUrl]
  );

  const tabs: Array<{
    id: Cat04Tab;
    label: string;
    countLabel: string;
    icon: typeof LayersIcon;
  }> = [
    {
      id: "programmes",
      label: "Childcare, PFML & Family Aid",
      countLabel: String(stats.opportunitiesTotal),
      icon: LayersIcon,
    },
    {
      id: "providers",
      label: "Childcare & Meal Sites",
      countLabel: String(stats.providersCount),
      icon: BuildingIcon,
    },
    {
      id: "alerts",
      label: "FY26 Funding & Policy Alerts",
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
      {/* Official National Childcare Finder Callout */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#cbb8a0] bg-[#f3ece2] px-4 py-3 text-xs text-[#1f140e] sm:text-sm">
        <div className="flex min-w-0 items-center gap-2.5">
          <ShieldCheckIcon size={16} className="shrink-0 text-[#5c371d]" />
          <span className="min-w-0 break-words">
            <strong className="text-[#5c371d]">Official Federal Childcare Portal:</strong>{" "}
            Compare state-by-state licensed providers, health inspection reports, and CCDF financial assistance on{" "}
            <strong className="font-semibold">ChildCare.gov</strong>.
          </span>
        </div>
        <a
          href="https://www.childcare.gov/"
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 rounded-full border border-[#5c371d] bg-[#ffffff] px-3 py-1 text-xs font-semibold text-[#5c371d] hover:bg-[#5c371d] hover:text-[#ffffff]"
        >
          childcare.gov
        </a>
      </div>

      <div
        role="tablist"
        aria-label="Childcare & Family Tools & Views"
        className="mb-6 flex flex-wrap gap-2 border-b border-[#e4d8c8] pb-4"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => handleTabChange(tab.id)}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                isSelected
                  ? "border-[#5c371d] bg-[#5c371d] text-[#ffffff]"
                  : "border-[#d4c1aa] bg-[#ffffff] text-[#3f2d22] hover:border-[#b3743c] hover:bg-[#f3ece2]"
              }`}
            >
              <Icon size={15} className="shrink-0" />
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                  isSelected
                    ? "bg-[#3c291d] text-[#e7ba8c]"
                    : "bg-[#f3ece2] text-[#764827]"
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
          endpoint="/api/cat-04/opportunities"
          currentPath="/grants/categories/childcare-and-family-support"
          resourceLabel="programs & official portals"
          initialItems={initialOpportunities.items}
          initialPagination={initialOpportunities.pagination}
          initialQuery={initialOpportunities.filters?.q ?? ""}
        />
      ) : (
        <Cat04ProgrammesBrowser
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
          endpoint="/api/cat-04/providers"
          currentPath="/grants/categories/childcare-and-family-support"
          resourceLabel="local offices & agencies"
          initialItems={initialProviders.items}
          initialPagination={initialProviders.pagination}
        />
      ) : (
        <Cat04ProvidersDirectory
          initialItems={initialProviders.items}
          initialPagination={initialProviders.pagination}
          initialFacets={initialProviders.facets}
        />
      )
      )}

      {activeTab === "alerts" && (
        <Cat04AlertsAndFunding
          initialAlerts={initialAlerts.alerts}
          initialPagination={initialAlerts.pagination}
          agencies={initialAlerts.agencies}
          alnFunding={initialAlerts.alnFunding}
        />
      )}
    </section>
  );
}
