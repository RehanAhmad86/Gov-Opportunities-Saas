"use client";

import { AccessGateHydrator } from "@/components/auth/AccessGateContext";
import GatedCategoryPreviewBrowser from "@/components/categories/GatedCategoryPreviewBrowser";
import GatedCategoryProvidersPreview from "@/components/categories/GatedCategoryProvidersPreview";
import type { SearchTrialStatusDTO } from "@/lib/auth/search-gate";

import Link from "next/link";
import { useCallback, useState } from "react";
import Cat11AlertsAndFunding from "@/components/categories/cat11/Cat11AlertsAndFunding";
import Cat11ProgrammesBrowser from "@/components/categories/cat11/Cat11ProgrammesBrowser";
import Cat11ProvidersDirectory from "@/components/categories/cat11/Cat11ProvidersDirectory";
import {
  AlertCircleIcon,
  BuildingIcon,
  LayersIcon,
} from "@/components/ui/Icons";
import type { Cat11QueryFilters, Cat11Tab } from "@/lib/validation/cat11-query-params";
import type { Cat11OverviewStats } from "@/services/cat11/nonprofit-query.service";
import type {
  AlnFundingDTO,
  Cat01FacetCounts,
  OpportunityListItemDTO,
  PaginationMeta,
  PolicyAlertDTO,
  ServiceProviderDTO,
} from "@/types/cat01-discovery";

interface Cat11WorkspaceProps {
  initialTab: Cat11Tab;
  stats: Cat11OverviewStats;
  initialOpportunities: {
    items: OpportunityListItemDTO[];
    pagination: PaginationMeta;
    facets: Cat01FacetCounts;
    filters: Cat11QueryFilters;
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

export default function Cat11Workspace({
  initialTab,
  stats,
  initialOpportunities,
  initialProviders,
  initialAlerts,
  initialLockedPreview = false,
  initialIsGuest = true,
  initialSearchTrial,
  initialSearchBlocked = false,
}: Cat11WorkspaceProps) {
  const isLocked = Boolean(initialLockedPreview || initialOpportunities.pagination.isLockedPreview);
  const [activeTab, setActiveTab] = useState<Cat11Tab>(initialTab);

  const syncUrl = useCallback((tab: Cat11Tab, filters?: Cat11QueryFilters) => {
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
      if (filters.audience) params.set("audience", filters.audience);
      if (filters.orgStatus) params.set("orgStatus", filters.orgStatus);
      if (filters.ntee) params.set("ntee", filters.ntee);
      if (filters.generalOperatingOnly) {
        params.set("generalOperatingOnly", "true");
      }
      if (filters.noMatchOnly) params.set("noMatchOnly", "true");
      if (filters.noLoiOnly) params.set("noLoiOnly", "true");
      if (filters.foundationsOnly) params.set("foundationsOnly", "true");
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

  const handleTabChange = (nextTab: Cat11Tab) => {
    setActiveTab(nextTab);
    syncUrl(nextTab);
  };

  const handleOpportunitiesSync = useCallback(
    (filters: Cat11QueryFilters) => {
      syncUrl("programmes", filters);
    },
    [syncUrl]
  );

  const tabs: Array<{
    id: Cat11Tab;
    label: string;
    countLabel: string;
    icon: typeof LayersIcon;
  }> = [
    {
      id: "programmes",
      label: "Federal, State & Foundation Grants",
      countLabel: String(stats.opportunitiesTotal),
      icon: LayersIcon,
    },
    {
      id: "providers",
      label: "IRS 990 Funder & Foundation Directory",
      countLabel: String(stats.funders990Count),
      icon: BuildingIcon,
    },
    {
      id: "alerts",
      label: "FY26 Nonprofit ALN Funding & Alerts",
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
            <strong className="text-[#5c371d]">$0 Grants &amp; 990 Transparency:</strong>{" "}
            Zero Candid subscriptions or consultant lead fees. Private Foundations (Ford,
            RWJF, W.K. Kellogg, Mellon) are clearly separated from Government NOFOs and
            note State SAA pass-through rules (FEMA NSGP).
          </span>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Link
            href="/grants/categories/housing-assistance?q=Continuum"
            className="rounded-full border border-[#5c371d] bg-[#ffffff] px-3 py-1 text-xs font-semibold text-[#5c371d] hover:bg-[#5c371d] hover:text-[#ffffff]"
          >
            HUD CoC / ESG (02)
          </Link>
          <Link
            href="/grants/categories/education-and-scholarships?q=fellowship"
            className="rounded-full border border-[#5c371d] bg-[#ffffff] px-3 py-1 text-xs font-semibold text-[#5c371d] hover:bg-[#5c371d] hover:text-[#ffffff]"
          >
            Fellowships (07)
          </Link>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Nonprofit & NGO Funding Views"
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
          endpoint="/api/cat-11/opportunities"
          currentPath="/grants/categories/nonprofit-and-ngo-funding"
          resourceLabel="programs & official portals"
          initialItems={initialOpportunities.items}
          initialPagination={initialOpportunities.pagination}
          initialQuery={initialOpportunities.filters?.q ?? ""}
        />
      ) : (
        <Cat11ProgrammesBrowser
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
          endpoint="/api/cat-11/providers"
          currentPath="/grants/categories/nonprofit-and-ngo-funding"
          resourceLabel="local offices & agencies"
          initialItems={initialProviders.items}
          initialPagination={initialProviders.pagination}
        />
      ) : (
        <Cat11ProvidersDirectory
          initialItems={initialProviders.items}
          initialPagination={initialProviders.pagination}
          initialFacets={initialProviders.facets}
        />
      )
      )}

      {activeTab === "alerts" && (
        <Cat11AlertsAndFunding
          initialAlerts={initialAlerts.alerts}
          initialPagination={initialAlerts.pagination}
          agencies={initialAlerts.agencies}
          alnFunding={initialAlerts.alnFunding}
        />
      )}
    </section>
  );
}
