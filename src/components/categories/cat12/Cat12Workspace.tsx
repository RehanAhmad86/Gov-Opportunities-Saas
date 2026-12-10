"use client";

import { AccessGateHydrator, useAccessGate } from "@/components/auth/AccessGateContext";
import GatedCategoryPreviewBrowser from "@/components/categories/GatedCategoryPreviewBrowser";
import GatedCategoryProvidersPreview from "@/components/categories/GatedCategoryProvidersPreview";
import type { SearchTrialStatusDTO } from "@/lib/auth/search-gate";

import Link from "next/link";
import { useCallback, useState } from "react";
import Cat12AlertsAndFunding from "@/components/categories/cat12/Cat12AlertsAndFunding";
import Cat12ProgrammesBrowser from "@/components/categories/cat12/Cat12ProgrammesBrowser";
import Cat12ProvidersDirectory from "@/components/categories/cat12/Cat12ProvidersDirectory";
import {
  AlertCircleIcon,
  BuildingIcon,
  ExternalLinkIcon,
  LayersIcon,
} from "@/components/ui/Icons";
import { STATE_UI_RULES } from "@/config/geography/state-ui-rules";
import type { Cat12QueryFilters, Cat12Tab } from "@/lib/validation/cat12-query-params";
import type {
  BlsStateUiSnapshot,
  Cat12OverviewStats,
} from "@/services/cat12/employment-query.service";
import type {
  AlnFundingDTO,
  Cat01FacetCounts,
  OpportunityListItemDTO,
  PaginationMeta,
  PolicyAlertDTO,
  ServiceProviderDTO,
} from "@/types/cat01-discovery";

interface Cat12WorkspaceProps {
  initialTab: Cat12Tab;
  stats: Cat12OverviewStats;
  initialBlsSnapshot: BlsStateUiSnapshot;
  initialOpportunities: {
    items: OpportunityListItemDTO[];
    pagination: PaginationMeta;
    facets: Cat01FacetCounts;
    filters: Cat12QueryFilters;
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

export default function Cat12Workspace({
  initialTab,
  stats,
  initialBlsSnapshot,
  initialOpportunities,
  initialProviders,
  initialAlerts,
  initialLockedPreview = false,
  initialIsGuest = true,
  initialSearchTrial,
  initialSearchBlocked = false,
}: Cat12WorkspaceProps) {
  const isLocked = Boolean(initialLockedPreview || initialOpportunities.pagination.isLockedPreview);
  const [activeTab, setActiveTab] = useState<Cat12Tab>(initialTab);
  const [blsSnapshot, setBlsSnapshot] =
    useState<BlsStateUiSnapshot>(initialBlsSnapshot);
  const [lookupState, setLookupState] = useState<string>(
    initialBlsSnapshot.stateRule.state
  );
  const { openUnlockModal } = useAccessGate();
  const [lookupLoading, setLookupLoading] = useState<boolean>(false);

  const handleStateLookup = async (nextState: string) => {
    setLookupState(nextState);
    setLookupLoading(true);
    try {
      const res = await fetch(
        `/api/cat-12/bls-rates?state=${encodeURIComponent(nextState)}`
      );
      const data = (await res.json()) as {
        ok: boolean;
        code?: string;
        error?: string;
      } & BlsStateUiSnapshot;
      if (res.ok && data.ok && data.stateRule) {
        setBlsSnapshot(data);
      } else if (res.status === 403 || data.code === "CALCULATOR_LIMIT_REACHED") {
        openUnlockModal({
          headline: "Calculator run limit reached",
          subline: data.error,
        });
      }
    } catch {
      // keep previous snapshot safely
    } finally {
      setLookupLoading(false);
    }
  };

  const syncUrl = useCallback((tab: Cat12Tab, filters?: Cat12QueryFilters) => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams();
    if (tab !== "programmes") params.set("tab", tab);
    if (filters && tab === "programmes") {
      if (filters.q) params.set("q", filters.q);
      if (filters.state) params.set("state", filters.state);
      if (filters.stateOnly) params.set("stateOnly", "true");
      if (filters.subsection) params.set("subsection", filters.subsection);
      if (filters.supportFormat) params.set("supportFormat", filters.supportFormat);
      if (filters.situation) params.set("situation", filters.situation);
      if (filters.entityType) params.set("entityType", filters.entityType);
      if (filters.level) params.set("level", filters.level);
      if (filters.audience) params.set("audience", filters.audience);
      if (filters.stcOnly) params.set("stcOnly", "true");
      if (filters.noWaitingWeekOnly) params.set("noWaitingWeekOnly", "true");
      if (filters.duaActiveOnly) params.set("duaActiveOnly", "true");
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

  const handleTabChange = (nextTab: Cat12Tab) => {
    setActiveTab(nextTab);
    syncUrl(nextTab);
  };

  const handleOpportunitiesSync = useCallback(
    (filters: Cat12QueryFilters) => {
      syncUrl("programmes", filters);
    },
    [syncUrl]
  );

  const tabs: Array<{
    id: Cat12Tab;
    label: string;
    countLabel: string;
    icon: typeof LayersIcon;
  }> = [
    {
      id: "programmes",
      label: "State UI, DUA & Employment Programs",
      countLabel: String(stats.opportunitiesTotal),
      icon: LayersIcon,
    },
    {
      id: "providers",
      label: "State UI Agencies & Bonding Offices",
      countLabel: String(stats.providersCount),
      icon: BuildingIcon,
    },
    {
      id: "alerts",
      label: "FY26 DOL ALN Funding & Notices",
      countLabel: String(stats.alertsCount),
      icon: AlertCircleIcon,
    },
  ];

  const sr = blsSnapshot.stateRule;

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <AccessGateHydrator
        isPaid={!isLocked}
        isGuest={initialIsGuest}
        searchTrial={initialSearchTrial}
        searchBlocked={initialSearchBlocked}
      />
      {/* Live BLS Unemployment & State UI Rules Bar */}
      <div className="mb-5 rounded-2xl border border-[#cbb8a0] bg-[#ffffff] p-4 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
              Live BLS Labor Market &amp; State UI Rules Lookup ({blsSnapshot.nationalPeriod})
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-[#1f140e]">
              <span>
                U.S. Rate: <strong className="font-mono">{blsSnapshot.nationalRatePct}%</strong>
              </span>
              <span>
                {sr.stateName} BLS Rate:{" "}
                <strong className="font-mono text-[#5c371d]">{blsSnapshot.stateRatePct}%</strong>
              </span>
              <span>
                Weekly Benefit:{" "}
                <strong className="font-mono">
                  ${sr.minWeeklyUsd}–${sr.maxWeeklyUsd}/wk
                </strong>{" "}
                ({sr.maxWeeks} wks)
              </span>
              <span>
                Waiting Week:{" "}
                <strong>{sr.waitingWeekRequired ? "1 week unpaid" : "None"}</strong>
              </span>
              <span>
                STC Work-Sharing:{" "}
                <strong>{sr.stcWorkSharing ? "Yes" : "No"}</strong>
              </span>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <select
              value={lookupState}
              onChange={(e) => void handleStateLookup(e.target.value)}
              aria-label="Inspect State UI rules and live BLS unemployment rate"
              className="rounded-xl border border-[#d4c1aa] bg-[#faf6f0] px-3 py-2 text-xs font-semibold text-[#1f140e] focus:border-[#9e5f2e] focus:outline-none"
            >
              {STATE_UI_RULES.map((r) => (
                <option key={r.state} value={r.state}>
                  {r.stateName} ({r.state})
                </option>
              ))}
            </select>
            <a
              href={sr.portalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-[#5c371d] px-3.5 py-2 text-xs font-semibold text-[#ffffff] hover:bg-[#462915]"
            >
              <span>{lookupLoading ? "Checking..." : `${sr.state} UI Portal`}</span>
              <ExternalLinkIcon size={12} />
            </a>
          </div>
        </div>
      </div>

      {/* Cross-Category Non-Duplication Integrity Notice */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#cbb8a0] bg-[#f3ece2] px-4 py-3 text-xs text-[#1f140e] sm:text-sm">
        <div className="flex min-w-0 items-center gap-2.5">
          <AlertCircleIcon size={16} className="shrink-0 text-[#5c371d]" />
          <span className="min-w-0 break-words">
            <strong className="text-[#5c371d]">File Where You Worked:</strong> UI claims
            must be filed directly with the State UI Agency where your base-period wages
            were earned (zero fees). OpenFEMA DUA windows trigger strict{" "}
            <strong>30-day</strong> deadlines for self-employed/gig workers.
          </span>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Link
            href="/grants/categories/free-training-and-skill-dev"
            className="rounded-full border border-[#5c371d] bg-[#ffffff] px-3 py-1 text-xs font-semibold text-[#5c371d] hover:bg-[#5c371d] hover:text-[#ffffff]"
          >
            WIOA Training &amp; TAA (08)
          </Link>
          <Link
            href="/grants/categories/business-grants-and-funding?q=WOTC"
            className="rounded-full border border-[#5c371d] bg-[#ffffff] px-3 py-1 text-xs font-semibold text-[#5c371d] hover:bg-[#5c371d] hover:text-[#ffffff]"
          >
            Employer WOTC (10)
          </Link>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Employment & Unemployment Views"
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
          endpoint="/api/cat-12/opportunities"
          currentPath="/grants/categories/employment-and-unemployment"
          resourceLabel="programs & official portals"
          initialItems={initialOpportunities.items}
          initialPagination={initialOpportunities.pagination}
          initialQuery={initialOpportunities.filters?.q ?? ""}
        />
      ) : (
        <Cat12ProgrammesBrowser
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
          endpoint="/api/cat-12/providers"
          currentPath="/grants/categories/employment-and-unemployment"
          resourceLabel="local offices & agencies"
          initialItems={initialProviders.items}
          initialPagination={initialProviders.pagination}
        />
      ) : (
        <Cat12ProvidersDirectory
          initialItems={initialProviders.items}
          initialPagination={initialProviders.pagination}
          initialFacets={initialProviders.facets}
        />
      )
      )}

      {activeTab === "alerts" && (
        <Cat12AlertsAndFunding
          initialAlerts={initialAlerts.alerts}
          initialPagination={initialAlerts.pagination}
          agencies={initialAlerts.agencies}
          alnFunding={initialAlerts.alnFunding}
        />
      )}
    </section>
  );
}
