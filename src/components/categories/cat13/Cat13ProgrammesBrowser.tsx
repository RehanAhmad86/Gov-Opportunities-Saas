"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import OpportunityCard from "@/components/opportunities/OpportunityCard";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  FilterIcon,
  SearchIcon,
} from "@/components/ui/Icons";
import { formatLabel } from "@/config/categories/cat01-meta";
import {
  CAT13_AUDIENCE_OPTIONS,
  CAT13_ENTITY_LABELS,
  CAT13_INSTRUMENT_LABELS,
  CAT13_LEVEL_LABELS,
  CAT13_PRODUCER_TYPE_OPTIONS,
  CAT13_SUBSECTION_LABELS,
} from "@/config/categories/cat13-meta";
import { US_STATES_AND_DC, getUsStateName } from "@/config/geography/us-states";
import type { Cat13QueryFilters } from "@/lib/validation/cat13-query-params";
import type {
  Cat01FacetCounts,
  Cat01SortMode,
  OpportunityListItemDTO,
  PaginationMeta,
} from "@/types/cat01-discovery";
import type { AudienceType, EntityType, GovLevel } from "@/types/ingestion";

interface Cat13ProgrammesBrowserProps {
  initialItems: OpportunityListItemDTO[];
  initialPagination: PaginationMeta;
  initialFacets: Cat01FacetCounts;
  initialFilters: Cat13QueryFilters;
  onSyncUrlParams: (filters: Cat13QueryFilters) => void;
}

const DEFAULT_FILTERS: Cat13QueryFilters = {
  q: "",
  state: "",
  stateOnly: false,
  subsection: "",
  fundingInstrument: "",
  producerType: "",
  entityType: "",
  level: "",
  audience: "",
  grantsAndCostShareOnly: false,
  loansOnly: false,
  disasterReliefOnly: false,
  requiresFsaFarmNumberOnly: false,
  includeClosed: false,
  sort: "best",
  page: 1,
  limit: 18,
};

export default function Cat13ProgrammesBrowser({
  initialItems,
  initialPagination,
  initialFacets,
  initialFilters,
  onSyncUrlParams,
}: Cat13ProgrammesBrowserProps) {
  const [filters, setFilters] = useState<Cat13QueryFilters>(initialFilters);
  const [searchInput, setSearchInput] = useState<string>(initialFilters.q);
  const [items, setItems] = useState<OpportunityListItemDTO[]>(initialItems);
  const [pagination, setPagination] = useState<PaginationMeta>(initialPagination);
  const [facets, setFacets] = useState<Cat01FacetCounts>(initialFacets);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false);

  const isFirstMount = useRef(true);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (mobileDrawerOpen) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prev;
      };
    }
    return undefined;
  }, [mobileDrawerOpen]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) =>
        prev.q === searchInput ? prev : { ...prev, q: searchInput, page: 1 }
      );
    }, 280);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    onSyncUrlParams(filters);
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const params = new URLSearchParams();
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
    params.set("page", String(filters.page));
    params.set("limit", String(filters.limit));

    async function load() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch(`/api/cat-13/opportunities?${params.toString()}`, {
          signal: controller.signal,
        });
        const data = (await res.json()) as {
          ok: boolean;
          items?: OpportunityListItemDTO[];
          pagination?: PaginationMeta;
          facets?: Cat01FacetCounts;
          error?: string;
        };
        if (!res.ok || !data.ok || !data.items || !data.pagination || !data.facets) {
          throw new Error(data.error ?? "Failed to fetch agriculture listings.");
        }
        setItems(data.items);
        setPagination(data.pagination);
        setFacets(data.facets);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setErrorMsg(err instanceof Error ? err.message : "Failed to load listings.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [filters, onSyncUrlParams]);

  const activeChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; onClear: () => void }> = [];
    if (filters.q) {
      chips.push({
        key: "q",
        label: `Search: "${filters.q}"`,
        onClear: () => {
          setSearchInput("");
          setFilters((p) => ({ ...p, q: "", page: 1 }));
        },
      });
    }
    if (filters.state) {
      chips.push({
        key: "state",
        label: `${getUsStateName(filters.state)}${filters.stateOnly ? " (State-only)" : ""}`,
        onClear: () =>
          setFilters((p) => ({ ...p, state: "", stateOnly: false, page: 1 })),
      });
    }
    if (filters.grantsAndCostShareOnly) {
      chips.push({
        key: "grantsAndCostShareOnly",
        label: "Grants & Cost-Share Only (No Loans)",
        onClear: () =>
          setFilters((p) => ({ ...p, grantsAndCostShareOnly: false, page: 1 })),
      });
    }
    if (filters.loansOnly) {
      chips.push({
        key: "loansOnly",
        label: "FSA Loans Only (Repayment Required)",
        onClear: () => setFilters((p) => ({ ...p, loansOnly: false, page: 1 })),
      });
    }
    if (filters.disasterReliefOnly) {
      chips.push({
        key: "disasterReliefOnly",
        label: "Crop & Livestock Disaster Relief",
        onClear: () =>
          setFilters((p) => ({ ...p, disasterReliefOnly: false, page: 1 })),
      });
    }
    if (filters.requiresFsaFarmNumberOnly) {
      chips.push({
        key: "requiresFsaFarmNumberOnly",
        label: "Requires FSA Farm Number",
        onClear: () =>
          setFilters((p) => ({ ...p, requiresFsaFarmNumberOnly: false, page: 1 })),
      });
    }
    if (filters.subsection) {
      chips.push({
        key: "subsection",
        label: formatLabel(CAT13_SUBSECTION_LABELS, filters.subsection),
        onClear: () => setFilters((p) => ({ ...p, subsection: "", page: 1 })),
      });
    }
    if (filters.fundingInstrument) {
      chips.push({
        key: "fundingInstrument",
        label: formatLabel(CAT13_INSTRUMENT_LABELS, filters.fundingInstrument),
        onClear: () =>
          setFilters((p) => ({ ...p, fundingInstrument: "", page: 1 })),
      });
    }
    if (filters.producerType) {
      const pt = CAT13_PRODUCER_TYPE_OPTIONS.find((x) => x.id === filters.producerType);
      chips.push({
        key: "producerType",
        label: pt?.label ?? filters.producerType,
        onClear: () => setFilters((p) => ({ ...p, producerType: "", page: 1 })),
      });
    }
    if (filters.entityType) {
      chips.push({
        key: "entityType",
        label: CAT13_ENTITY_LABELS[filters.entityType],
        onClear: () => setFilters((p) => ({ ...p, entityType: "", page: 1 })),
      });
    }
    if (filters.level) {
      chips.push({
        key: "level",
        label: CAT13_LEVEL_LABELS[filters.level],
        onClear: () => setFilters((p) => ({ ...p, level: "", page: 1 })),
      });
    }
    if (filters.audience) {
      const a = CAT13_AUDIENCE_OPTIONS.find((x) => x.id === filters.audience);
      chips.push({
        key: "audience",
        label: a?.label ?? filters.audience,
        onClear: () => setFilters((p) => ({ ...p, audience: "", page: 1 })),
      });
    }
    if (filters.includeClosed) {
      chips.push({
        key: "includeClosed",
        label: "Includes Closed Disaster Windows",
        onClear: () => setFilters((p) => ({ ...p, includeClosed: false, page: 1 })),
      });
    }
    return chips;
  }, [filters]);

  const filterSidebar = (
    <div className="space-y-5 text-sm">
      <div>
        <label
          htmlFor="cat13-state-select"
          className="block text-xs font-semibold uppercase tracking-wider text-[#764827]"
        >
          State &amp; County Disaster Filter
        </label>
        <select
          id="cat13-state-select"
          value={filters.state}
          onChange={(e) =>
            setFilters((p) => ({
              ...p,
              state: e.target.value,
              stateOnly: e.target.value ? p.stateOnly : false,
              page: 1,
            }))
          }
          className="mt-2 w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] px-3 py-2 text-xs text-[#1f140e] focus:border-[#9e5f2e] focus:outline-none"
        >
          <option value="">All 50 States &amp; DC (Nationwide)</option>
          {US_STATES_AND_DC.map((st) => (
            <option key={st.code} value={st.code}>
              {st.name} ({st.code})
            </option>
          ))}
        </select>
        {filters.state && (
          <label className="mt-2 flex cursor-pointer items-center gap-2 text-xs text-[#3f2d22]">
            <input
              type="checkbox"
              checked={filters.stateOnly}
              onChange={(e) =>
                setFilters((p) => ({ ...p, stateOnly: e.target.checked, page: 1 }))
              }
              className="rounded border-[#b3743c] text-[#5c371d] focus:ring-[#5c371d]"
            />
            <span>Show {filters.state}-specific ag &amp; disaster only</span>
          </label>
        )}
      </div>

      <div className="border-t border-[#f0e7da] pt-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
          Funding Instrument (Grants vs. Loans)
        </p>
        <div className="mt-2 space-y-2 text-xs text-[#3f2d22]">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={filters.grantsAndCostShareOnly}
              onChange={(e) =>
                setFilters((p) => ({
                  ...p,
                  grantsAndCostShareOnly: e.target.checked,
                  loansOnly: e.target.checked ? false : p.loansOnly,
                  page: 1,
                }))
              }
              className="rounded border-[#b3743c] text-[#5c371d]"
            />
            <span>Grants &amp; Cost-Share Only (No Loans)</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={filters.loansOnly}
              onChange={(e) =>
                setFilters((p) => ({
                  ...p,
                  loansOnly: e.target.checked,
                  grantsAndCostShareOnly: e.target.checked
                    ? false
                    : p.grantsAndCostShareOnly,
                  page: 1,
                }))
              }
              className="rounded border-[#b3743c] text-[#5c371d]"
            />
            <span>FSA Farm &amp; Emergency Loans Only</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={filters.disasterReliefOnly}
              onChange={(e) =>
                setFilters((p) => ({
                  ...p,
                  disasterReliefOnly: e.target.checked,
                  page: 1,
                }))
              }
              className="rounded border-[#b3743c] text-[#5c371d]"
            />
            <span>Crop &amp; Livestock Disaster Relief</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={filters.requiresFsaFarmNumberOnly}
              onChange={(e) =>
                setFilters((p) => ({
                  ...p,
                  requiresFsaFarmNumberOnly: e.target.checked,
                  page: 1,
                }))
              }
              className="rounded border-[#b3743c] text-[#5c371d]"
            />
            <span>Requires FSA Farm &amp; Tract Number</span>
          </label>
        </div>
      </div>

      <div className="border-t border-[#f0e7da] pt-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
          Subsection
        </p>
        <div className="mt-2 space-y-1">
          {Object.entries(CAT13_SUBSECTION_LABELS).map(([key, label]) => {
            const count =
              facets.bySubsection.find((f) => f.value === key)?.count ?? 0;
            const active = filters.subsection === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() =>
                  setFilters((p) => ({
                    ...p,
                    subsection: active ? "" : key,
                    page: 1,
                  }))
                }
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                  active
                    ? "bg-[#5c371d] font-semibold text-[#ffffff]"
                    : "text-[#3f2d22] hover:bg-[#f3ece2]"
                }`}
              >
                <span className="min-w-0 truncate pr-2">{label}</span>
                <span className="font-mono text-[11px] opacity-80">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-[#f0e7da] pt-4">
        <label
          htmlFor="cat13-producer-select"
          className="block text-xs font-semibold uppercase tracking-wider text-[#764827]"
        >
          Producer Profile
        </label>
        <select
          id="cat13-producer-select"
          value={filters.producerType}
          onChange={(e) =>
            setFilters((p) => ({ ...p, producerType: e.target.value, page: 1 }))
          }
          className="mt-2 w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] px-3 py-2 text-xs text-[#1f140e] focus:border-[#9e5f2e] focus:outline-none"
        >
          <option value="">All Producers &amp; Landowners</option>
          {CAT13_PRODUCER_TYPE_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="border-t border-[#f0e7da] pt-4">
        <label
          htmlFor="cat13-instrument-select"
          className="block text-xs font-semibold uppercase tracking-wider text-[#764827]"
        >
          Exact Instrument Type
        </label>
        <select
          id="cat13-instrument-select"
          value={filters.fundingInstrument}
          onChange={(e) =>
            setFilters((p) => ({ ...p, fundingInstrument: e.target.value, page: 1 }))
          }
          className="mt-2 w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] px-3 py-2 text-xs text-[#1f140e] focus:border-[#9e5f2e] focus:outline-none"
        >
          <option value="">All Instruments</option>
          {Object.entries(CAT13_INSTRUMENT_LABELS).map(([k, lbl]) => (
            <option key={k} value={k}>
              {lbl}
            </option>
          ))}
        </select>
      </div>

      <div className="border-t border-[#f0e7da] pt-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
          Level, Entity &amp; Audience
        </p>
        <div className="mt-2 grid grid-cols-1 gap-2">
          <select
            value={filters.level}
            onChange={(e) =>
              setFilters((p) => ({
                ...p,
                level: e.target.value as "" | GovLevel,
                page: 1,
              }))
            }
            aria-label="Filter by government level"
            className="w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] px-3 py-2 text-xs text-[#1f140e]"
          >
            <option value="">All Government Levels</option>
            {Object.entries(CAT13_LEVEL_LABELS).map(([k, lbl]) => (
              <option key={k} value={k}>
                {lbl}
              </option>
            ))}
          </select>

          <select
            value={filters.entityType}
            onChange={(e) =>
              setFilters((p) => ({
                ...p,
                entityType: e.target.value as "" | EntityType,
                page: 1,
              }))
            }
            aria-label="Filter by entity type"
            className="w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] px-3 py-2 text-xs text-[#1f140e]"
          >
            <option value="">All Entity Types</option>
            {Object.entries(CAT13_ENTITY_LABELS).map(([k, lbl]) => (
              <option key={k} value={k}>
                {lbl}
              </option>
            ))}
          </select>

          <select
            value={filters.audience}
            onChange={(e) =>
              setFilters((p) => ({
                ...p,
                audience: e.target.value as "" | AudienceType,
                page: 1,
              }))
            }
            aria-label="Filter by audience"
            className="w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] px-3 py-2 text-xs text-[#1f140e]"
          >
            <option value="">All Audiences</option>
            {CAT13_AUDIENCE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs text-[#594436]">
          <input
            type="checkbox"
            checked={filters.includeClosed}
            onChange={(e) =>
              setFilters((p) => ({
                ...p,
                includeClosed: e.target.checked,
                page: 1,
              }))
            }
            className="rounded border-[#b3743c] text-[#5c371d]"
          />
          <span>Show expired disaster windows ({facets.closedCount})</span>
        </label>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4 shadow-sm sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <SearchIcon
            size={16}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#764827]"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search EQIP high tunnels, SARE, SCBGP, FSA Microloan $50k, drought LFP, contiguous disaster counties..."
            className="w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] py-2.5 pr-4 pl-10 text-sm text-[#1f140e] focus:border-[#9e5f2e] focus:outline-none"
          />
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#d4c1aa] bg-[#faf6f0] px-3 py-2 text-xs font-semibold text-[#3f2d22] lg:hidden"
          >
            <FilterIcon size={14} />
            <span>Filters</span>
          </button>

          <select
            value={filters.sort}
            onChange={(e) =>
              setFilters((p) => ({
                ...p,
                sort: e.target.value as Cat01SortMode,
                page: 1,
              }))
            }
            aria-label="Sort results"
            className="rounded-xl border border-[#d4c1aa] bg-[#faf6f0] px-3 py-2 text-xs font-medium text-[#1f140e] focus:border-[#9e5f2e] focus:outline-none"
          >
            <option value="best">Grants &amp; Cost-Share First</option>
            <option value="benefit">Highest Award / Cap</option>
            <option value="deadline">Earliest Deadline</option>
            <option value="recent">Recently Verified</option>
          </select>
        </div>
      </div>

      {/* Quick Separation Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFilters(DEFAULT_FILTERS)}
          className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
            activeChips.length === 0
              ? "bg-[#5c371d] text-[#ffffff]"
              : "border border-[#d4c1aa] bg-[#ffffff] text-[#3f2d22] hover:bg-[#f3ece2]"
          }`}
        >
          All Active ({facets.totalActive})
        </button>
        <button
          type="button"
          onClick={() =>
            setFilters((p) => ({
              ...p,
              grantsAndCostShareOnly: !p.grantsAndCostShareOnly,
              loansOnly: false,
              page: 1,
            }))
          }
          className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
            filters.grantsAndCostShareOnly
              ? "bg-emerald-800 text-[#ffffff]"
              : "border border-[#d4c1aa] bg-[#ffffff] text-[#3f2d22] hover:bg-[#f3ece2]"
          }`}
        >
          Grants &amp; Cost-Share Only (No Loans)
        </button>
        <button
          type="button"
          onClick={() =>
            setFilters((p) => ({
              ...p,
              loansOnly: !p.loansOnly,
              grantsAndCostShareOnly: false,
              page: 1,
            }))
          }
          className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
            filters.loansOnly
              ? "bg-amber-800 text-[#ffffff]"
              : "border border-[#d4c1aa] bg-[#ffffff] text-[#3f2d22] hover:bg-[#f3ece2]"
          }`}
        >
          FSA Farm Loans Only (Must Repay)
        </button>
        <button
          type="button"
          onClick={() =>
            setFilters((p) => ({
              ...p,
              disasterReliefOnly: !p.disasterReliefOnly,
              page: 1,
            }))
          }
          className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
            filters.disasterReliefOnly
              ? "bg-[#5c371d] text-[#ffffff]"
              : "border border-[#d4c1aa] bg-[#ffffff] text-[#3f2d22] hover:bg-[#f3ece2]"
          }`}
        >
          County Ag Disaster Relief
        </button>
        <button
          type="button"
          onClick={() =>
            setFilters((p) => ({
              ...p,
              producerType:
                p.producerType === "beginning_farmer_under_10_yrs"
                  ? ""
                  : "beginning_farmer_under_10_yrs",
              page: 1,
            }))
          }
          className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
            filters.producerType === "beginning_farmer_under_10_yrs"
              ? "bg-[#5c371d] text-[#ffffff]"
              : "border border-[#d4c1aa] bg-[#ffffff] text-[#3f2d22] hover:bg-[#f3ece2]"
          }`}
        >
          Beginning Farmer (&lt;10 yrs · 90% EQIP)
        </button>
      </div>

      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.onClear}
              className="inline-flex items-center gap-1 rounded-full border border-[#cbb8a0] bg-[#f3ece2] px-3 py-1 text-xs font-medium text-[#3f2d22] hover:bg-[#e7d8c5]"
            >
              <span>{chip.label}</span>
              <CloseIcon size={12} />
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setSearchInput("");
              setFilters(DEFAULT_FILTERS);
            }}
            className="text-xs font-semibold text-[#764827] hover:underline"
          >
            Reset all
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[280px_1fr]">
        <aside className="hidden rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 shadow-sm lg:block">
          {filterSidebar}
        </aside>

        <div className="min-w-0 space-y-4">
          {errorMsg && (
            <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
              {errorMsg}
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-[#645042]">
            <span>
              Showing <strong>{items.length}</strong> of{" "}
              <strong>{pagination.total}</strong> verified USDA &amp; State Agriculture
              programmes
            </span>
            {loading && (
              <span className="font-medium text-[#764827]">Refreshing...</span>
            )}
          </div>

          {items.length === 0 ? (
            <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-10 text-center">
              <p className="text-base font-semibold text-[#1f140e]">
                No agriculture or conservation programmes match those filters
              </p>
              <p className="mt-1 text-xs text-[#645042]">
                Try clearing State-only mode or instrument restrictions.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setFilters(DEFAULT_FILTERS);
                }}
                className="mt-4 rounded-full bg-[#5c371d] px-4 py-2 text-xs font-semibold text-[#ffffff]"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {items.map((item) => (
                <OpportunityCard key={item.id} item={item} />
              ))}
            </div>
          )}

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={!pagination.hasPrevPage}
                onClick={() =>
                  setFilters((p) => ({ ...p, page: Math.max(1, p.page - 1) }))
                }
                className="inline-flex items-center gap-1 rounded-full border border-[#d4c1aa] bg-[#ffffff] px-4 py-2 text-xs font-semibold text-[#3f2d22] disabled:opacity-40"
              >
                <ChevronLeftIcon size={14} />
                <span>Previous</span>
              </button>
              <span className="font-mono text-xs text-[#594436]">
                Page {pagination.page} / {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={!pagination.hasNextPage}
                onClick={() => setFilters((p) => ({ ...p, page: p.page + 1 }))}
                className="inline-flex items-center gap-1 rounded-full border border-[#d4c1aa] bg-[#ffffff] px-4 py-2 text-xs font-semibold text-[#3f2d22] disabled:opacity-40"
              >
                <span>Next</span>
                <ChevronRightIcon size={14} />
              </button>
            </div>
          )}
        </div>
      </div>

      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/45 lg:hidden"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div
            className="h-full w-full max-w-xs overflow-y-auto bg-[#ffffff] p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-[#e4d8c8] pb-3">
              <span className="text-sm font-semibold text-[#1f140e]">
                Filter Agriculture &amp; Rural Dev
              </span>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="rounded-lg p-1 text-[#594436] hover:bg-[#f3ece2]"
                aria-label="Close filters"
              >
                <CloseIcon size={18} />
              </button>
            </div>
            {filterSidebar}
          </div>
        </div>
      )}
    </div>
  );
}
