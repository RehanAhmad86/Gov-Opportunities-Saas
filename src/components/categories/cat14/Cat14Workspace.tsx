"use client";

import { AccessGateHydrator } from "@/components/auth/AccessGateContext";
import GatedCategoryPreviewBrowser from "@/components/categories/GatedCategoryPreviewBrowser";
import GatedCategoryProvidersPreview from "@/components/categories/GatedCategoryProvidersPreview";
import type { SearchTrialStatusDTO } from "@/lib/auth/search-gate";

import Link from "next/link";
import { useCallback, useState } from "react";
import Cat14AlertsAndFunding from "@/components/categories/cat14/Cat14AlertsAndFunding";
import Cat14ProgrammesBrowser from "@/components/categories/cat14/Cat14ProgrammesBrowser";
import Cat14ProvidersDirectory from "@/components/categories/cat14/Cat14ProvidersDirectory";
import {
  AlertCircleIcon,
  BuildingIcon,
  LayersIcon,
} from "@/components/ui/Icons";
import type { Cat14QueryFilters, Cat14Tab } from "@/lib/validation/cat14-query-params";
import type { Cat14OverviewStats } from "@/services/cat14/environment-query.service";
import type {
  AlnFundingDTO,
  Cat01FacetCounts,
  OpportunityListItemDTO,
  PaginationMeta,
  PolicyAlertDTO,
  ServiceProviderDTO,
} from "@/types/cat01-discovery";

interface Cat14WorkspaceProps {
  initialTab: Cat14Tab;
  stats: Cat14OverviewStats;
  initialOpportunities: {
    items: OpportunityListItemDTO[];
    pagination: PaginationMeta;
    facets: Cat01FacetCounts;
    filters: Cat14QueryFilters;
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

export default function Cat14Workspace({
  initialTab,
  stats,
  initialOpportunities,
  initialProviders,
  initialAlerts,
  initialLockedPreview = false,
  initialIsGuest = true,
  initialSearchTrial,
  initialSearchBlocked = false,
}: Cat14WorkspaceProps) {
  const isLocked = Boolean(initialLockedPreview || initialOpportunities.pagination.isLockedPreview);
  const [activeTab, setActiveTab] = useState<Cat14Tab>(initialTab);

  const syncUrl = useCallback((tab: Cat14Tab, filters?: Cat14QueryFilters) => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams();
    if (tab !== "programmes") params.set("tab", tab);
    if (filters && tab === "programmes") {
      if (filters.q) params.set("q", filters.q);
      if (filters.state) params.set("state", filters.state);
      if (filters.stateOnly) params.set("stateOnly", "true");
      if (filters.subsection) params.set("subsection", filters.subsection);
      if (filters.domain) params.set("domain", filters.domain);
      if (filters.applicantRole) params.set("applicantRole", filters.applicantRole);
      if (filters.entityType) params.set("entityType", filters.entityType);
      if (filters.level) params.set("level", filters.level);
      if (filters.audience) params.set("audience", filters.audience);
      if (filters.waterRebatesOnly) params.set("waterRebatesOnly", "true");
      if (filters.noMatchOnly) params.set("noMatchOnly", "true");
      if (filters.greenBankOnly) params.set("greenBankOnly", "true");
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

  const handleTabChange = (nextTab: Cat14Tab) => {
    setActiveTab(nextTab);
    syncUrl(nextTab);
  };

  const handleOpportunitiesSync = useCallback(
    (filters: Cat14QueryFilters) => {
      syncUrl("programmes", filters);
    },
    [syncUrl]
  );

  const tabs: Array<{
    id: Cat14Tab;
    label: string;
    countLabel: string;
    icon: typeof LayersIcon;
  }> = [
    {
      id: "programmes",
      label: "EPA Grants, Water Rebates & Clean Tech",
      countLabel: String(stats.opportunitiesTotal),
      icon: LayersIcon,
    },
    {
      id: "providers",
      label: "Water Utilities (Envirofacts) & State Env Agencies",
      countLabel: String(stats.waterUtilitiesCount),
      icon: BuildingIcon,
    },
    {
      id: "alerts",
      label: "FY26 EPA/DOI ALN Funding & Notices",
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
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 sm:text-sm">
        <div className="flex min-w-0 items-center gap-2.5">
          <AlertCircleIcon size={16} className="shrink-0 text-amber-800" />
          <span className="min-w-0 break-words">
            <strong className="text-amber-900">2026 OBBBA Statutory Accuracy:</strong>{" "}
            Repealed EPA <strong>GGRF / Solar for All</strong> &amp;{" "}
            <strong>Community Change Grants (66.616)</strong> are marked{" "}
            <strong>CLOSED</strong> and hidden by default. Commercial §45Y/§48E
            wind/solar &amp; §45V hydrogen carry statutory start-of-construction &amp;
            PFE deadlines.
          </span>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Link
            href="/grants/categories/energy-and-utility-assistance"
            className="rounded-full border border-amber-800 bg-[#ffffff] px-3 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-800 hover:text-[#ffffff]"
          >
            Home Energy &amp; WAP (05)
          </Link>
          <Link
            href="/grants/categories/ev-and-transportation-incentives"
            className="rounded-full border border-amber-800 bg-[#ffffff] px-3 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-800 hover:text-[#ffffff]"
          >
            EV &amp; Clean School Bus (06)
          </Link>
          <Link
            href="/grants/categories/agriculture-and-rural-dev"
            className="rounded-full border border-amber-800 bg-[#ffffff] px-3 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-800 hover:text-[#ffffff]"
          >
            Farm Conservation EQIP (13)
          </Link>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Environment & Sustainability Views"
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
          endpoint="/api/cat-14/opportunities"
          currentPath="/grants/categories/environment-and-sustainability"
          resourceLabel="programs & official portals"
          initialItems={initialOpportunities.items}
          initialPagination={initialOpportunities.pagination}
          initialQuery={initialOpportunities.filters?.q ?? ""}
        />
      ) : (
        <Cat14ProgrammesBrowser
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
          endpoint="/api/cat-14/providers"
          currentPath="/grants/categories/environment-and-sustainability"
          resourceLabel="local offices & agencies"
          initialItems={initialProviders.items}
          initialPagination={initialProviders.pagination}
        />
      ) : (
        <Cat14ProvidersDirectory
          initialItems={initialProviders.items}
          initialPagination={initialProviders.pagination}
          initialFacets={initialProviders.facets}
        />
      )
      )}

      {activeTab === "alerts" && (
        <Cat14AlertsAndFunding
          initialAlerts={initialAlerts.alerts}
          initialPagination={initialAlerts.pagination}
          agencies={initialAlerts.agencies}
          alnFunding={initialAlerts.alnFunding}
        />
      )}
    </section>
  );
}
