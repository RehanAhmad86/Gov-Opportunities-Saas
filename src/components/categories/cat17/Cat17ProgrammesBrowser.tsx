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
  CAT17_ASSISTANCE_OPTIONS,
  CAT17_AUDIENCE_OPTIONS,
  CAT17_ENTITY_LABELS,
  CAT17_LEVEL_LABELS,
  CAT17_SUBSECTION_LABELS,
} from "@/config/categories/cat17-meta";
import { US_STATES_AND_DC, getUsStateName } from "@/config/geography/us-states";
import type { Cat17QueryFilters } from "@/lib/validation/cat17-query-params";
import type {
  Cat01FacetCounts,
  Cat01SortMode,
  OpportunityListItemDTO,
  PaginationMeta,
} from "@/types/cat01-discovery";
import type { AssistanceType, AudienceType, EntityType, GovLevel } from "@/types/ingestion";

interface Cat17ProgrammesBrowserProps {
  initialItems: OpportunityListItemDTO[];
  initialPagination: PaginationMeta;
  initialFacets: Cat01FacetCounts;
  initialFilters: Cat17QueryFilters;
  onSyncUrlParams: (filters: Cat17QueryFilters) => void;
}

const DEFAULT_FILTERS: Cat17QueryFilters = {
  q: "",
  state: "",
  stateOnly: false,
  subsection: "",
  entityType: "",
  level: "",
  assistanceType: "",
  audience: "",
  govOnly: false,
  disasterIaOnly: false,
  includeLoans: true,
  includeClosed: false,
  sort: "best",
  page: 1,
  limit: 18,
};

export default function Cat17ProgrammesBrowser({
  initialItems,
  initialPagination,
  initialFacets,
  initialFilters,
  onSyncUrlParams,
}: Cat17ProgrammesBrowserProps) {
  const [filters, setFilters] = useState<Cat17QueryFilters>(initialFilters);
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

    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const params = new URLSearchParams();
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
    params.set("page", String(filters.page));
    params.set("limit", String(filters.limit));

    async function load() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch(`/api/cat-17/opportunities?${params.toString()}`, {
          signal: controller.signal,
        });
        const json = (await res.json()) as {
          ok: boolean;
          items?: OpportunityListItemDTO[];
          pagination?: PaginationMeta;
          facets?: Cat01FacetCounts;
          error?: string;
        };
        if (!res.ok || !json.ok || !json.items || !json.pagination || !json.facets) {
          throw new Error(json.error ?? "Failed to filter Category 17 resources.");
        }
        setItems(json.items);
        setPagination(json.pagination);
        setFacets(json.facets);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setErrorMsg(
          err instanceof Error ? err.message : "Could not load Category 17 programmes."
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [filters, onSyncUrlParams]);

  const activeFilterCount = useMemo(() => {
    let c = 0;
    if (filters.state) c++;
    if (filters.stateOnly) c++;
    if (filters.subsection) c++;
    if (filters.entityType) c++;
    if (filters.level) c++;
    if (filters.assistanceType) c++;
    if (filters.audience) c++;
    if (filters.govOnly) c++;
    if (filters.disasterIaOnly) c++;
    if (!filters.includeLoans) c++;
    if (filters.includeClosed) c++;
    return c;
  }, [filters]);

  function resetAll() {
    setSearchInput("");
    setFilters(DEFAULT_FILTERS);
  }

  function renderFilterSidebar() {
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#1f140e]">Filter Resources</h3>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={resetAll}
              className="text-xs font-semibold text-[#764827] hover:underline"
            >
              Reset ({activeFilterCount})
            </button>
          )}
        </div>

        <div className="space-y-2 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
            Quick Toggles
          </p>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-[#3f2d22]">
            <input
              type="checkbox"
              checked={filters.govOnly}
              onChange={(e) =>
                setFilters((f) => ({ ...f, govOnly: e.target.checked, page: 1 }))
              }
            />
            <span>Official Government Only (Hide 211 / Feeding America Nonprofit)</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-[#3f2d22]">
            <input
              type="checkbox"
              checked={filters.disasterIaOnly}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  disasterIaOnly: e.target.checked,
                  page: 1,
                }))
              }
            />
            <span>FEMA Individual Assistance (IA) Declared Only</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-[#3f2d22]">
            <input
              type="checkbox"
              checked={filters.includeLoans}
              onChange={(e) =>
                setFilters((f) => ({ ...f, includeLoans: e.target.checked, page: 1 }))
              }
            />
            <span>Include SBA Disaster Loans (Must Be Repaid)</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-[#3f2d22]">
            <input
              type="checkbox"
              checked={filters.includeClosed}
              onChange={(e) =>
                setFilters((f) => ({ ...f, includeClosed: e.target.checked, page: 1 }))
              }
            />
            <span>Include Closed Historical (FCC ACP)</span>
          </label>
        </div>

        <div>
          <label htmlFor="c17-f-state" className="block text-xs font-semibold text-[#3f2d22]">
            State / DC
          </label>
          <select
            id="c17-f-state"
            value={filters.state}
            onChange={(e) =>
              setFilters((f) => ({ ...f, state: e.target.value, page: 1 }))
            }
            className="mt-1 h-9 w-full rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-xs text-[#1f140e]"
          >
            <option value="">All States &amp; National</option>
            {US_STATES_AND_DC.map((st) => (
              <option key={st.code} value={st.code}>
                {st.code} — {st.name}
              </option>
            ))}
          </select>
          {filters.state && (
            <label className="mt-1.5 flex cursor-pointer items-center gap-2 text-xs text-[#594436]">
              <input
                type="checkbox"
                checked={filters.stateOnly}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, stateOnly: e.target.checked, page: 1 }))
                }
              />
              <span>Only {getUsStateName(filters.state)}-specific programs</span>
            </label>
          )}
        </div>

        <div>
          <label htmlFor="c17-f-sub" className="block text-xs font-semibold text-[#3f2d22]">
            Subsection
          </label>
          <select
            id="c17-f-sub"
            value={filters.subsection}
            onChange={(e) =>
              setFilters((f) => ({ ...f, subsection: e.target.value, page: 1 }))
            }
            className="mt-1 h-9 w-full rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-xs text-[#1f140e]"
          >
            <option value="">All 5 Subsections</option>
            {Object.entries(CAT17_SUBSECTION_LABELS).map(([k, label]) => {
              const count = facets.bySubsection.find((x) => x.value === k)?.count ?? 0;
              return (
                <option key={k} value={k}>
                  {label} ({count})
                </option>
              );
            })}
          </select>
        </div>

        <div>
          <label htmlFor="c17-f-assist" className="block text-xs font-semibold text-[#3f2d22]">
            Assistance Type
          </label>
          <select
            id="c17-f-assist"
            value={filters.assistanceType}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                assistanceType: e.target.value as "" | AssistanceType,
                page: 1,
              }))
            }
            className="mt-1 h-9 w-full rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-xs text-[#1f140e]"
          >
            <option value="">All Assistance Types</option>
            {CAT17_ASSISTANCE_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="c17-f-aud" className="block text-xs font-semibold text-[#3f2d22]">
            Target Audience
          </label>
          <select
            id="c17-f-aud"
            value={filters.audience}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                audience: e.target.value as "" | AudienceType,
                page: 1,
              }))
            }
            className="mt-1 h-9 w-full rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-xs text-[#1f140e]"
          >
            <option value="">All Audiences</option>
            {CAT17_AUDIENCE_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="c17-f-ent" className="block text-xs font-semibold text-[#3f2d22]">
            Record Kind
          </label>
          <select
            id="c17-f-ent"
            value={filters.entityType}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                entityType: e.target.value as "" | EntityType,
                page: 1,
              }))
            }
            className="mt-1 h-9 w-full rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-xs text-[#1f140e]"
          >
            <option value="">All Kinds</option>
            {(Object.keys(CAT17_ENTITY_LABELS) as EntityType[]).map((k) => (
              <option key={k} value={k}>
                {formatLabel(CAT17_ENTITY_LABELS, k)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="c17-f-lvl" className="block text-xs font-semibold text-[#3f2d22]">
            Government Level
          </label>
          <select
            id="c17-f-lvl"
            value={filters.level}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                level: e.target.value as "" | GovLevel,
                page: 1,
              }))
            }
            className="mt-1 h-9 w-full rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-xs text-[#1f140e]"
          >
            <option value="">All Levels</option>
            {(Object.keys(CAT17_LEVEL_LABELS) as GovLevel[]).map((k) => (
              <option key={k} value={k}>
                {formatLabel(CAT17_LEVEL_LABELS, k)}
              </option>
            ))}
          </select>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
      <aside className="hidden h-fit rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 lg:block">
        {renderFilterSidebar()}
      </aside>

      <div className="min-w-0 space-y-5">
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <label htmlFor="c17-search" className="sr-only">
                Search FEMA IHP, OpenFEMA disasters, 211, Lifeline, CFPB, CPSC, IMLS, NAUPA or PFD
              </label>
              <SearchIcon
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#764827]"
              />
              <input
                id="c17-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search FEMA IHP ($44,800/$46,400), SBA Disaster, 211, Lifeline, ACP, CFPB, NAUPA, PFD…"
                className="h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] pl-9 pr-3 text-sm text-[#1f140e]"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-3 text-xs font-semibold text-[#3f2d22] lg:hidden"
              >
                <FilterIcon size={14} />
                <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}</span>
              </button>

              <label htmlFor="c17-sort" className="sr-only">
                Sort programmes
              </label>
              <select
                id="c17-sort"
                value={filters.sort}
                onChange={(e) =>
                  setFilters((f) => ({
                    ...f,
                    sort: e.target.value as Cat01SortMode,
                    page: 1,
                  }))
                }
                className="h-10 rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-3 text-xs font-semibold text-[#1f140e]"
              >
                <option value="best">Best Match</option>
                <option value="benefit">Highest Max Cap</option>
                <option value="deadline">Nearest Deadline</option>
                <option value="recent">Recently Verified</option>
              </select>
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#594436]">
            <span>
              Showing <strong>{items.length}</strong> of <strong>{pagination.total}</strong>{" "}
              verified Category 17 entries
            </span>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetAll}
                className="font-semibold text-[#764827] hover:underline"
              >
                Clear {activeFilterCount} active filter{activeFilterCount > 1 ? "s" : ""}
              </button>
            )}
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900"
          >
            {errorMsg}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-64 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff]"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-8 text-center">
            <p className="text-base font-semibold text-[#1f140e]">
              No Category 17 programmes matched those filters
            </p>
            <p className="mt-1 text-sm text-[#594436]">
              Try resetting filters or enabling &ldquo;Include Closed Historical (FCC ACP)&rdquo;.
            </p>
            <button
              type="button"
              onClick={resetAll}
              className="mt-4 rounded-xl bg-[#231710] px-4 py-2 text-xs font-semibold text-[#fbf7f2]"
            >
              Reset All Filters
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
          <div className="flex items-center justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] px-4 py-3 text-sm">
            <span className="text-xs text-[#594436]">
              Page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!pagination.hasPrevPage}
                onClick={() =>
                  setFilters((f) => ({ ...f, page: Math.max(1, f.page - 1) }))
                }
                className="inline-flex items-center gap-1 rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-3 py-1.5 text-xs font-semibold text-[#3f2d22] disabled:opacity-40"
              >
                <ChevronLeftIcon size={13} />
                Prev
              </button>
              <button
                type="button"
                disabled={!pagination.hasNextPage}
                onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
                className="inline-flex items-center gap-1 rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-3 py-1.5 text-xs font-semibold text-[#3f2d22] disabled:opacity-40"
              >
                Next
                <ChevronRightIcon size={13} />
              </button>
            </div>
          </div>
        )}
      </div>

      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/40 lg:hidden"
          role="dialog"
          aria-modal="true"
        >
          <div className="h-full w-full max-w-xs overflow-y-auto bg-[#ffffff] p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#e4d8c8] pb-3">
              <span className="text-sm font-semibold text-[#1f140e]">Filters</span>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="rounded-lg p-1 text-[#594436]"
              >
                <CloseIcon size={18} />
              </button>
            </div>
            {renderFilterSidebar()}
          </div>
        </div>
      )}
    </div>
  );
}

