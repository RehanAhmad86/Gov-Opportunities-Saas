"use client";

import { AccessGateHydrator } from "@/components/auth/AccessGateContext";
import GatedCategoryPreviewBrowser from "@/components/categories/GatedCategoryPreviewBrowser";
import GatedCategoryProvidersPreview from "@/components/categories/GatedCategoryProvidersPreview";
import type { SearchTrialStatusDTO } from "@/lib/auth/search-gate";

import Link from "next/link";
import { useCallback, useState } from "react";
import Cat06AlertsAndFunding from "@/components/categories/cat06/Cat06AlertsAndFunding";
import Cat06ProgrammesBrowser from "@/components/categories/cat06/Cat06ProgrammesBrowser";
import Cat06ProvidersDirectory from "@/components/categories/cat06/Cat06ProvidersDirectory";
import Cat06StationUtilityLocator from "@/components/categories/cat06/Cat06StationUtilityLocator";
import {
  AlertCircleIcon,
  BuildingIcon,
  LayersIcon,
  MapPinIcon,
} from "@/components/ui/Icons";
import type { Cat06QueryFilters, Cat06Tab } from "@/lib/validation/cat06-query-params";
import type { Cat06OverviewStats } from "@/services/cat06/transportation-query.service";
import type {
  AlnFundingDTO,
  Cat01FacetCounts,
  OpportunityListItemDTO,
  PaginationMeta,
  PolicyAlertDTO,
  ServiceProviderDTO,
} from "@/types/cat01-discovery";

interface Cat06WorkspaceProps {
  initialTab: Cat06Tab;
  stats: Cat06OverviewStats;
  initialOpportunities: {
    items: OpportunityListItemDTO[];
    pagination: PaginationMeta;
    facets: Cat01FacetCounts;
    filters: Cat06QueryFilters;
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

export default function Cat06Workspace({
  initialTab,
  stats,
  initialOpportunities,
  initialProviders,
  initialAlerts,
  initialLockedPreview = false,
  initialIsGuest = true,
  initialSearchTrial,
  initialSearchBlocked = false,
}: Cat06WorkspaceProps) {
  const isLocked = Boolean(initialLockedPreview || initialOpportunities.pagination.isLockedPreview);
  const [activeTab, setActiveTab] = useState<Cat06Tab>(initialTab);

  const syncUrl = useCallback((tab: Cat06Tab, filters?: Cat06QueryFilters) => {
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
      if (filters.mode) params.set("mode", filters.mode);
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

  const handleTabChange = (nextTab: Cat06Tab) => {
    setActiveTab(nextTab);
    syncUrl(nextTab);
  };

  const handleOpportunitiesSync = useCallback(
    (filters: Cat06QueryFilters) => {
      syncUrl("programmes", filters);
    },
    [syncUrl]
  );

  const tabs: Array<{
    id: Cat06Tab;
    label: string;
    countLabel: string;
    icon: typeof LayersIcon;
  }> = [
    {
      id: "programmes",
      label: "EV, E-Bike & Transit Aid",
      countLabel: String(stats.opportunitiesTotal),
      icon: LayersIcon,
    },
    {
      id: "providers",
      label: "Public Fast Chargers",
      countLabel: String(stats.stationsCount),
      icon: BuildingIcon,
    },
    {
      id: "locator",
      label: "ZIP Charger & Utility Match",
      countLabel: "AFDC",
      icon: MapPinIcon,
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
      {/* Critical 2026 P.L. 119-21 Tax-Credit Sunset Notice */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 sm:text-sm">
        <div className="flex min-w-0 items-center gap-2.5">
          <AlertCircleIcon size={16} className="shrink-0 text-amber-800" />
          <span className="min-w-0 break-words">
            <strong>2026 P.L. 119-21 Policy Notice:</strong> Federal{" "}
            <strong className="font-mono">IRS §30D / §25E / §45W</strong> EV tax credits
            expired Sept 30, 2025, and <strong className="font-mono">IRS §30C</strong>{" "}
            charger credit expired June 30, 2026. Active 2026 aid includes{" "}
            <strong>state EV/e-bike rebates, utility EVSE rebates, Fair Fares / Clipper START</strong>,
            and <strong>EPA Clean School Bus</strong>.
          </span>
        </div>
        <Link
          href="/grants/categories/energy-and-utility-assistance"
          className="shrink-0 rounded-full border border-amber-800 bg-[#ffffff] px-3 py-1 text-xs font-semibold text-amber-950 hover:bg-amber-900 hover:text-[#ffffff]"
        >
          Panel Upgrades (05)
        </Link>
      </div>

      <div
        role="tablist"
        aria-label="EV & Transportation Tools & Views"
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
          endpoint="/api/cat-06/opportunities"
          currentPath="/grants/categories/ev-and-transportation-incentives"
          resourceLabel="programs & official portals"
          initialItems={initialOpportunities.items}
          initialPagination={initialOpportunities.pagination}
          initialQuery={initialOpportunities.filters?.q ?? ""}
        />
      ) : (
        <Cat06ProgrammesBrowser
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
          endpoint="/api/cat-06/providers"
          currentPath="/grants/categories/ev-and-transportation-incentives"
          resourceLabel="local offices & agencies"
          initialItems={initialProviders.items}
          initialPagination={initialProviders.pagination}
        />
      ) : (
        <Cat06ProvidersDirectory
          initialItems={initialProviders.items}
          initialPagination={initialProviders.pagination}
          initialFacets={initialProviders.facets}
        />
      )
      )}

      {activeTab === "locator" && <Cat06StationUtilityLocator />}

      {activeTab === "alerts" && (
        <Cat06AlertsAndFunding
          initialAlerts={initialAlerts.alerts}
          initialPagination={initialAlerts.pagination}
          agencies={initialAlerts.agencies}
          alnFunding={initialAlerts.alnFunding}
        />
      )}
    </section>
  );
}
