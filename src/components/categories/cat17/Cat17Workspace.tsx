"use client";

import { AccessGateHydrator } from "@/components/auth/AccessGateContext";
import GatedCategoryPreviewBrowser from "@/components/categories/GatedCategoryPreviewBrowser";
import GatedCategoryProvidersPreview from "@/components/categories/GatedCategoryProvidersPreview";
import type { SearchTrialStatusDTO } from "@/lib/auth/search-gate";

import Link from "next/link";
import { useCallback, useState } from "react";
import Cat17AlertsAndFunding from "@/components/categories/cat17/Cat17AlertsAndFunding";
import Cat17DisasterAndRecallPanel from "@/components/categories/cat17/Cat17DisasterAndRecallPanel";
import Cat17ProgrammesBrowser from "@/components/categories/cat17/Cat17ProgrammesBrowser";
import Cat17ProvidersDirectory from "@/components/categories/cat17/Cat17ProvidersDirectory";
import {
  AlertCircleIcon,
  BuildingIcon,
  LayersIcon,
} from "@/components/ui/Icons";
import type { Cat17QueryFilters, Cat17Tab } from "@/lib/validation/cat17-query-params";
import type {
  Cat17DisasterRecallLookupResult,
  Cat17OverviewStats,
} from "@/services/cat17/community-query.service";
import type {
  AlnFundingDTO,
  Cat01FacetCounts,
  OpportunityListItemDTO,
  PaginationMeta,
  PolicyAlertDTO,
  ServiceProviderDTO,
} from "@/types/cat01-discovery";

interface Cat17WorkspaceProps {
  initialTab: Cat17Tab;
  stats: Cat17OverviewStats;
  initialLookup: Cat17DisasterRecallLookupResult;
  initialOpportunities: {
    items: OpportunityListItemDTO[];
    pagination: PaginationMeta;
    facets: Cat01FacetCounts;
    filters: Cat17QueryFilters;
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

export default function Cat17Workspace({
  initialTab,
  stats,
  initialLookup,
  initialOpportunities,
  initialProviders,
  initialAlerts,
  initialLockedPreview = false,
  initialIsGuest = true,
  initialSearchTrial,
  initialSearchBlocked = false,
}: Cat17WorkspaceProps) {
  const isLocked = Boolean(initialLockedPreview || initialOpportunities.pagination.isLockedPreview);
  const [activeTab, setActiveTab] = useState<Cat17Tab>(initialTab);

  const syncUrl = useCallback((tab: Cat17Tab, filters?: Cat17QueryFilters) => {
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
      if (filters.govOnly) params.set("govOnly", "true");
      if (filters.disasterIaOnly) params.set("disasterIaOnly", "true");
      if (!filters.includeLoans) params.set("includeLoans", "false");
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

  const handleTabChange = (nextTab: Cat17Tab) => {
    setActiveTab(nextTab);
    syncUrl(nextTab);
  };

  const handleOpportunitiesSync = useCallback(
    (filters: Cat17QueryFilters) => {
      syncUrl("programmes", filters);
    },
    [syncUrl]
  );

  const tabs: Array<{
    id: Cat17Tab;
    label: string;
    countLabel: string;
    icon: typeof LayersIcon;
  }> = [
    {
      id: "programmes",
      label: "FEMA IHP, SBA Loans, 211/Food, Lifeline & Unclaimed Money",
      countLabel: String(stats.opportunitiesTotal),
      icon: LayersIcon,
    },
    {
      id: "providers",
      label: "State OEMs, 211/Food Hubs, Consumer & Library/311 Portals",
      countLabel: String(stats.providersCount),
      icon: BuildingIcon,
    },
    {
      id: "alerts",
      label: "FEMA / FCC / FTC / CPSC Alerts & FY26 ALN Funding",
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
            <strong className="text-amber-900">2026–2027 Verification Notes:</strong>{" "}
            <strong>FEMA IHP</strong> cap is <strong>$44,800</strong> (FY26) →{" "}
            <strong>$46,400</strong> (FY27); <strong>FCC ACP</strong> ended June 1, 2024
            (Lifeline <strong>$9.25/$34.25</strong> stays active);{" "}
            <strong>SBA Disaster Loans</strong> must be repaid;{" "}
            <strong>211.org &amp; Feeding America</strong> are explicitly tagged{" "}
            <strong>Nonprofit / Community</strong>.
          </span>
        </div>
        <Link
          href="?includeClosed=true&q=ACP"
          className="shrink-0 font-semibold text-amber-900 underline"
        >
          Inspect Closed Historical ACP
        </Link>
      </div>

      <Cat17DisasterAndRecallPanel initialResult={initialLookup} />

      <div
        role="tablist"
        aria-label="Category 17 Disaster, 211 and Community Resources Views"
        className="flex flex-wrap gap-2 rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-2"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={active}
              onClick={() => handleTabChange(tab.id)}
              className={`flex min-w-0 flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors sm:flex-none ${
                active
                  ? "bg-[#231710] text-[#fbf7f2] shadow-sm"
                  : "text-[#594436] hover:bg-[#faf6f0] hover:text-[#1f140e]"
              }`}
            >
              <Icon size={16} className="shrink-0" />
              <span className="truncate">{tab.label}</span>
              <span
                className={`rounded-md px-2 py-0.5 font-mono text-xs font-semibold ${
                  active
                    ? "bg-[#3c271a] text-[#e7ba8c]"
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
          endpoint="/api/cat-17/opportunities"
          currentPath="/grants/categories/other-government-community"
          resourceLabel="programs & official portals"
          initialItems={initialOpportunities.items}
          initialPagination={initialOpportunities.pagination}
          initialQuery={initialOpportunities.filters?.q ?? ""}
        />
      ) : (
        <Cat17ProgrammesBrowser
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
          endpoint="/api/cat-17/providers"
          currentPath="/grants/categories/other-government-community"
          resourceLabel="local offices & agencies"
          initialItems={initialProviders.items}
          initialPagination={initialProviders.pagination}
        />
      ) : (
        <Cat17ProvidersDirectory
          initialItems={initialProviders.items}
          initialPagination={initialProviders.pagination}
          initialFacets={initialProviders.facets}
        />
      )
      )}

      {activeTab === "alerts" && (
        <Cat17AlertsAndFunding
          initialAlerts={initialAlerts.alerts}
          initialPagination={initialAlerts.pagination}
          agencies={initialAlerts.agencies}
          alnFunding={initialAlerts.alnFunding}
        />
      )}
    </section>
  );
}

