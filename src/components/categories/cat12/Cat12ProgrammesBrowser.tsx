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
  CAT12_AUDIENCE_OPTIONS,
  CAT12_ENTITY_LABELS,
  CAT12_LEVEL_LABELS,
  CAT12_SITUATION_OPTIONS,
  CAT12_SUBSECTION_LABELS,
  CAT12_SUPPORT_FORMAT_LABELS,
} from "@/config/categories/cat12-meta";
import { US_STATES_AND_DC, getUsStateName } from "@/config/geography/us-states";
import type { Cat12QueryFilters } from "@/lib/validation/cat12-query-params";
import type {
  Cat01FacetCounts,
  Cat01SortMode,
  OpportunityListItemDTO,
  PaginationMeta,
} from "@/types/cat01-discovery";
import type { AudienceType, EntityType, GovLevel } from "@/types/ingestion";

interface Cat12ProgrammesBrowserProps {
  initialItems: OpportunityListItemDTO[];
  initialPagination: PaginationMeta;
  initialFacets: Cat01FacetCounts;
  initialFilters: Cat12QueryFilters;
  onSyncUrlParams: (filters: Cat12QueryFilters) => void;
}

const DEFAULT_FILTERS: Cat12QueryFilters = {
  q: "",
  state: "",
  stateOnly: false,
  subsection: "",
  supportFormat: "",
  situation: "",
  entityType: "",
  level: "",
  audience: "",
  stcOnly: false,
  noWaitingWeekOnly: false,
  duaActiveOnly: false,
  includeClosed: false,
  sort: "best",
  page: 1,
  limit: 18,
};

export default function Cat12ProgrammesBrowser({
  initialItems,
  initialPagination,
  initialFacets,
  initialFilters,
  onSyncUrlParams,
}: Cat12ProgrammesBrowserProps) {
  const [filters, setFilters] = useState<Cat12QueryFilters>(initialFilters);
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
    params.set("page", String(filters.page));
    params.set("limit", String(filters.limit));

    async function load() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch(`/api/cat-12/opportunities?${params.toString()}`, {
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
          throw new Error(data.error ?? "Failed to fetch employment & UI listings.");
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
    if (filters.subsection) {
      chips.push({
        key: "subsection",
        label: formatLabel(CAT12_SUBSECTION_LABELS, filters.subsection),
        onClear: () => setFilters((p) => ({ ...p, subsection: "", page: 1 })),
      });
    }
    if (filters.supportFormat) {
      chips.push({
        key: "supportFormat",
        label: formatLabel(CAT12_SUPPORT_FORMAT_LABELS, filters.supportFormat),
        onClear: () => setFilters((p) => ({ ...p, supportFormat: "", page: 1 })),
      });
    }
    if (filters.situation) {
      const s = CAT12_SITUATION_OPTIONS.find((x) => x.id === filters.situation);
      chips.push({
        key: "situation",
        label: s?.label ?? filters.situation,
        onClear: () => setFilters((p) => ({ ...p, situation: "", page: 1 })),
      });
    }
    if (filters.stcOnly) {
      chips.push({
        key: "stcOnly",
        label: "Work-Sharing (STC) States",
        onClear: () => setFilters((p) => ({ ...p, stcOnly: false, page: 1 })),
      });
    }
    if (filters.noWaitingWeekOnly) {
      chips.push({
        key: "noWaitingWeekOnly",
        label: "No Unpaid Waiting Week",
        onClear: () =>
          setFilters((p) => ({ ...p, noWaitingWeekOnly: false, page: 1 })),
      });
    }
    if (filters.duaActiveOnly) {
      chips.push({
        key: "duaActiveOnly",
        label: "Disaster UI (DUA 97.034)",
        onClear: () => setFilters((p) => ({ ...p, duaActiveOnly: false, page: 1 })),
      });
    }
    if (filters.entityType) {
      chips.push({
        key: "entityType",
        label: CAT12_ENTITY_LABELS[filters.entityType],
        onClear: () => setFilters((p) => ({ ...p, entityType: "", page: 1 })),
      });
    }
    if (filters.level) {
      chips.push({
        key: "level",
        label: CAT12_LEVEL_LABELS[filters.level],
        onClear: () => setFilters((p) => ({ ...p, level: "", page: 1 })),
      });
    }
    if (filters.audience) {
      const a = CAT12_AUDIENCE_OPTIONS.find((x) => x.id === filters.audience);
      chips.push({
        key: "audience",
        label: a?.label ?? filters.audience,
        onClear: () => setFilters((p) => ({ ...p, audience: "", page: 1 })),
      });
    }
    if (filters.includeClosed) {
      chips.push({
        key: "includeClosed",
        label: "Includes Expired Windows",
        onClear: () => setFilters((p) => ({ ...p, includeClosed: false, page: 1 })),
      });
    }
    return chips;
  }, [filters]);

  const filterSidebar = (
    <div className="space-y-5 text-sm">
      <div>
        <label
          htmlFor="cat12-state-select"
          className="block text-xs font-semibold uppercase tracking-wider text-[#764827]"
        >
          Work State (File UI Where You Worked)
        </label>
        <select
          id="cat12-state-select"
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
            <span>Show {filters.state}-specific portals &amp; DUA only</span>
          </label>
        )}
      </div>

      <div className="border-t border-[#f0e7da] pt-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
          UI &amp; Disaster Rules
        </p>
        <div className="mt-2 space-y-2 text-xs text-[#3f2d22]">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={filters.duaActiveOnly}
              onChange={(e) =>
                setFilters((p) => ({
                  ...p,
                  duaActiveOnly: e.target.checked,
                  page: 1,
                }))
              }
              className="rounded border-[#b3743c] text-[#5c371d]"
            />
            <span>Disaster Unemployment (DUA 97.034)</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={filters.stcOnly}
              onChange={(e) =>
                setFilters((p) => ({ ...p, stcOnly: e.target.checked, page: 1 }))
              }
              className="rounded border-[#b3743c] text-[#5c371d]"
            />
            <span>Work-Sharing (STC) States Only</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={filters.noWaitingWeekOnly}
              onChange={(e) =>
                setFilters((p) => ({
                  ...p,
                  noWaitingWeekOnly: e.target.checked,
                  page: 1,
                }))
              }
              className="rounded border-[#b3743c] text-[#5c371d]"
            />
            <span>No Unpaid Waiting Week</span>
          </label>
        </div>
      </div>

      <div className="border-t border-[#f0e7da] pt-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
          Subsection
        </p>
        <div className="mt-2 space-y-1">
          {Object.entries(CAT12_SUBSECTION_LABELS).map(([key, label]) => {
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
          htmlFor="cat12-situation-select"
          className="block text-xs font-semibold uppercase tracking-wider text-[#764827]"
        >
          Your Situation
        </label>
        <select
          id="cat12-situation-select"
          value={filters.situation}
          onChange={(e) =>
            setFilters((p) => ({ ...p, situation: e.target.value, page: 1 }))
          }
          className="mt-2 w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] px-3 py-2 text-xs text-[#1f140e] focus:border-[#9e5f2e] focus:outline-none"
        >
          <option value="">All Job-Seeker Situations</option>
          {CAT12_SITUATION_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="border-t border-[#f0e7da] pt-4">
        <label
          htmlFor="cat12-format-select"
          className="block text-xs font-semibold uppercase tracking-wider text-[#764827]"
        >
          Support Format
        </label>
        <select
          id="cat12-format-select"
          value={filters.supportFormat}
          onChange={(e) =>
            setFilters((p) => ({ ...p, supportFormat: e.target.value, page: 1 }))
          }
          className="mt-2 w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] px-3 py-2 text-xs text-[#1f140e] focus:border-[#9e5f2e] focus:outline-none"
        >
          <option value="">All Support Formats</option>
          {Object.entries(CAT12_SUPPORT_FORMAT_LABELS).map(([k, lbl]) => (
            <option key={k} value={k}>
              {lbl}
            </option>
          ))}
        </select>
      </div>

      <div className="border-t border-[#f0e7da] pt-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
          Government Level &amp; Type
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
            {Object.entries(CAT12_LEVEL_LABELS).map(([k, lbl]) => (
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
            {Object.entries(CAT12_ENTITY_LABELS).map(([k, lbl]) => (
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
            {CAT12_AUDIENCE_OPTIONS.map((opt) => (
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
          <span>Show expired FEMA DUA windows ({facets.closedCount})</span>
        </label>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Search & Sort Bar */}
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
            placeholder="Search State UI (e.g. CA, TX, NY), DUA, STC work-sharing, RESEA, Federal Bonding, SYEP..."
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
            <option value="best">Best Match (Open First)</option>
            <option value="benefit">Highest Weekly Cap / Award</option>
            <option value="deadline">Earliest Deadline</option>
            <option value="recent">Recently Verified</option>
          </select>
        </div>
      </div>

      {/* Quick Situation & Programme Filter Pills */}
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
            setFilters((p) => ({ ...p, duaActiveOnly: !p.duaActiveOnly, page: 1 }))
          }
          className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
            filters.duaActiveOnly
              ? "bg-[#5c371d] text-[#ffffff]"
              : "border border-[#d4c1aa] bg-[#ffffff] text-[#3f2d22] hover:bg-[#f3ece2]"
          }`}
        >
          Disaster UI (DUA 97.034)
        </button>
        <button
          type="button"
          onClick={() =>
            setFilters((p) => ({ ...p, stcOnly: !p.stcOnly, page: 1 }))
          }
          className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
            filters.stcOnly
              ? "bg-[#5c371d] text-[#ffffff]"
              : "border border-[#d4c1aa] bg-[#ffffff] text-[#3f2d22] hover:bg-[#f3ece2]"
          }`}
        >
          Work-Sharing (STC) States
        </button>
        <button
          type="button"
          onClick={() =>
            setFilters((p) => ({
              ...p,
              noWaitingWeekOnly: !p.noWaitingWeekOnly,
              page: 1,
            }))
          }
          className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
            filters.noWaitingWeekOnly
              ? "bg-[#5c371d] text-[#ffffff]"
              : "border border-[#d4c1aa] bg-[#ffffff] text-[#3f2d22] hover:bg-[#f3ece2]"
          }`}
        >
          No Waiting Week States
        </button>
        <button
          type="button"
          onClick={() =>
            setFilters((p) => ({
              ...p,
              situation:
                p.situation === "justice_involved_reentry"
                  ? ""
                  : "justice_involved_reentry",
              page: 1,
            }))
          }
          className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
            filters.situation === "justice_involved_reentry"
              ? "bg-[#5c371d] text-[#ffffff]"
              : "border border-[#d4c1aa] bg-[#ffffff] text-[#3f2d22] hover:bg-[#f3ece2]"
          }`}
        >
          Reentry &amp; Bonding
        </button>
      </div>

      {/* Active Filter Chips */}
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

      {/* Main Grid: Sidebar + Results */}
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
              <strong>{pagination.total}</strong> verified UI, DUA &amp; employment
              listings
            </span>
            {loading && (
              <span className="font-medium text-[#764827]">Refreshing...</span>
            )}
          </div>

          {items.length === 0 ? (
            <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-10 text-center">
              <p className="text-base font-semibold text-[#1f140e]">
                No employment or UI programmes match those filters
              </p>
              <p className="mt-1 text-xs text-[#645042]">
                Try clearing state-only mode or broadening your situation filter.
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

      {/* Mobile Filter Drawer */}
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
                Filter Employment &amp; UI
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
