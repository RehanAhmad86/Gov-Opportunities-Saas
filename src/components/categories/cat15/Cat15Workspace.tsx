"use client";

import { AccessGateHydrator } from "@/components/auth/AccessGateContext";
import GatedCategoryPreviewBrowser from "@/components/categories/GatedCategoryPreviewBrowser";
import GatedCategoryProvidersPreview from "@/components/categories/GatedCategoryProvidersPreview";
import type { SearchTrialStatusDTO } from "@/lib/auth/search-gate";

import Link from "next/link";
import { useCallback, useState } from "react";
import Cat15AlertsAndFunding from "@/components/categories/cat15/Cat15AlertsAndFunding";
import Cat15ProgrammesBrowser from "@/components/categories/cat15/Cat15ProgrammesBrowser";
import Cat15ProvidersDirectory from "@/components/categories/cat15/Cat15ProvidersDirectory";
import Cat15QuickCheckPanel from "@/components/categories/cat15/Cat15QuickCheckPanel";
import {
  AlertCircleIcon,
  BuildingIcon,
  LayersIcon,
} from "@/components/ui/Icons";
import type { Cat15QueryFilters, Cat15Tab } from "@/lib/validation/cat15-query-params";
import type {
  Cat15OverviewStats,
  Cat15QuickCheckResult,
} from "@/services/cat15/senior-query.service";
import type {
  AlnFundingDTO,
  Cat01FacetCounts,
  OpportunityListItemDTO,
  PaginationMeta,
  PolicyAlertDTO,
  ServiceProviderDTO,
} from "@/types/cat01-discovery";

interface Cat15WorkspaceProps {
  initialTab: Cat15Tab;
  stats: Cat15OverviewStats;
  initialQuickCheck: Cat15QuickCheckResult;
  initialOpportunities: {
    items: OpportunityListItemDTO[];
    pagination: PaginationMeta;
    facets: Cat01FacetCounts;
    filters: Cat15QueryFilters;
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

export default function Cat15Workspace({
  initialTab,
  stats,
  initialQuickCheck,
  initialOpportunities,
  initialProviders,
  initialAlerts,
  initialLockedPreview = false,
  initialIsGuest = true,
  initialSearchTrial,
  initialSearchBlocked = false,
}: Cat15WorkspaceProps) {
  const isLocked = Boolean(initialLockedPreview || initialOpportunities.pagination.isLockedPreview);
  const [activeTab, setActiveTab] = useState<Cat15Tab>(initialTab);

  const syncUrl = useCallback((tab: Cat15Tab, filters?: Cat15QueryFilters) => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams();
    if (tab !== "programmes") params.set("tab", tab);
    if (filters && tab === "programmes") {
      if (filters.q) params.set("q", filters.q);
      if (filters.state) params.set("state", filters.state);
      if (filters.stateOnly) params.set("stateOnly", "true");
      if (filters.subsection) params.set("subsection", filters.subsection);
      if (filters.ageGroup) params.set("ageGroup", filters.ageGroup);
      if (filters.incomeRule) params.set("incomeRule", filters.incomeRule);
      if (filters.housingStatus) params.set("housingStatus", filters.housingStatus);
      if (filters.entityType) params.set("entityType", filters.entityType);
      if (filters.level) params.set("level", filters.level);
      if (filters.audience) params.set("audience", filters.audience);
      if (filters.noIncomeTestOnly) params.set("noIncomeTestOnly", "true");
      if (filters.renterReliefOnly) params.set("renterReliefOnly", "true");
      if (filters.propertyTaxOnly) params.set("propertyTaxOnly", "true");
      if (filters.pensionRecoveryOnly) params.set("pensionRecoveryOnly", "true");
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

  const handleTabChange = (nextTab: Cat15Tab) => {
    setActiveTab(nextTab);
    syncUrl(nextTab);
  };

  const handleOpportunitiesSync = useCallback(
    (filters: Cat15QueryFilters) => {
      syncUrl("programmes", filters);
    },
    [syncUrl]
  );

  const tabs: Array<{
    id: Cat15Tab;
    label: string;
    countLabel: string;
    icon: typeof LayersIcon;
  }> = [
    {
      id: "programmes",
      label: "SSA, Pensions, PACE, Tax Relief & Senior Aid",
      countLabel: String(stats.opportunitiesTotal),
      icon: LayersIcon,
    },
    {
      id: "providers",
      label: "Aging Units (SUAs), CMS Home Health & Pension Clinics",
      countLabel: String(stats.providersCount),
      icon: BuildingIcon,
    },
    {
      id: "alerts",
      label: "SSA/ACL/CMS Policy Alerts & FY26 ALN Funding",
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
            <strong className="text-amber-900">2026–2027 Statutory &amp; Cross-Link Boundaries:</strong>{" "}
            SSA/SSI rises <strong>+3.6%</strong> in Jan 2027 (SSI Aged{" "}
            <strong>$1,029 / $1,544</strong>); OBBBA{" "}
            <strong>$6,000 Senior Deduction</strong> applies for{" "}
            <strong>2025–2028</strong> (stacks on standard deduction; excludes MFS);
            Part B standard premium <strong>$202.90</strong> (2026) &rarr;{" "}
            <strong>$209.40</strong> (2027). Direct portals only — zero fees.
          </span>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Link
            href="/grants/categories/healthcare-and-medical-support"
            className="rounded-full border border-amber-800 bg-[#ffffff] px-3 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-800 hover:text-[#ffffff]"
          >
            Medicare QMB / LIS / SHIP (03)
          </Link>
          <Link
            href="/grants/categories/housing-assistance"
            className="rounded-full border border-amber-800 bg-[#ffffff] px-3 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-800 hover:text-[#ffffff]"
          >
            Sec. 202 Senior Housing (02)
          </Link>
          <Link
            href="/grants/categories/childcare-and-family-support"
            className="rounded-full border border-amber-800 bg-[#ffffff] px-3 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-800 hover:text-[#ffffff]"
          >
            SNAP ESAP (04)
          </Link>
        </div>
      </div>

      <Cat15QuickCheckPanel initialResult={initialQuickCheck} />

      <div
        role="tablist"
        aria-label="Seniors & Retirement Views"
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
          endpoint="/api/cat-15/opportunities"
          currentPath="/grants/categories/senior-citizens-and-retirement"
          resourceLabel="programs & official portals"
          initialItems={initialOpportunities.items}
          initialPagination={initialOpportunities.pagination}
          initialQuery={initialOpportunities.filters?.q ?? ""}
        />
      ) : (
        <Cat15ProgrammesBrowser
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
          endpoint="/api/cat-15/providers"
          currentPath="/grants/categories/senior-citizens-and-retirement"
          resourceLabel="local offices & agencies"
          initialItems={initialProviders.items}
          initialPagination={initialProviders.pagination}
        />
      ) : (
        <Cat15ProvidersDirectory
          initialItems={initialProviders.items}
          initialPagination={initialProviders.pagination}
          initialFacets={initialProviders.facets}
        />
      )
      )}

      {activeTab === "alerts" && (
        <Cat15AlertsAndFunding
          initialAlerts={initialAlerts.alerts}
          initialPagination={initialAlerts.pagination}
          agencies={initialAlerts.agencies}
          alnFunding={initialAlerts.alnFunding}
        />
      )}
    </section>
  );
}
