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
  CAT07_ASSISTANCE_LABELS,
  CAT07_AUDIENCE_OPTIONS,
  CAT07_ENTITY_LABELS,
  CAT07_LEVEL_LABELS,
  CAT07_SOURCE_CLASS_LABELS,
  CAT07_STAGE_OPTIONS,
  CAT07_SUBSECTION_LABELS,
} from "@/config/categories/cat07-meta";
import { US_STATES_AND_DC, getUsStateName } from "@/config/geography/us-states";
import type { Cat07QueryFilters } from "@/lib/validation/cat07-query-params";
import type {
  Cat01FacetCounts,
  Cat01SortMode,
  OpportunityListItemDTO,
  PaginationMeta,
} from "@/types/cat01-discovery";
import type {
  AssistanceType,
  AudienceType,
  EntityType,
  GovLevel,
} from "@/types/ingestion";

interface Cat07ProgrammesBrowserProps {
  initialItems: OpportunityListItemDTO[];
  initialPagination: PaginationMeta;
  initialFacets: Cat01FacetCounts;
  initialFilters: Cat07QueryFilters;
  onSyncUrlParams: (filters: Cat07QueryFilters) => void;
}

const DEFAULT_FILTERS: Cat07QueryFilters = {
  q: "",
  state: "",
  stateOnly: false,
  subsection: "",
  entityType: "",
  level: "",
  assistanceType: "",
  audience: "",
  academicStage: "",
  noServiceCommitmentOnly: false,
  sourceClassification: "",
  includeClosed: false,
  sort: "best",
  page: 1,
  limit: 18,
};

export default function Cat07ProgrammesBrowser({
  initialItems,
  initialPagination,
  initialFacets,
  initialFilters,
  onSyncUrlParams,
}: Cat07ProgrammesBrowserProps) {
  const [filters, setFilters] = useState<Cat07QueryFilters>(initialFilters);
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
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }

    onSyncUrlParams(filters);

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
    if (filters.academicStage) params.set("academicStage", filters.academicStage);
    if (filters.noServiceCommitmentOnly) {
      params.set("noServiceCommitmentOnly", "true");
    }
    if (filters.sourceClassification) {
      params.set("sourceClassification", filters.sourceClassification);
    }
    if (filters.includeClosed) params.set("includeClosed", "true");
    if (filters.sort !== "best") params.set("sort", filters.sort);
    if (filters.page > 1) params.set("page", String(filters.page));
    params.set("limit", String(filters.limit));

    async function fetchResults() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch(`/api/cat-07/opportunities?${params.toString()}`, {
          signal: controller.signal,
        });
        const data = (await res.json()) as {
          ok: boolean;
          items?: OpportunityListItemDTO[];
          pagination?: PaginationMeta;
          facets?: Cat01FacetCounts;
          error?: string;
        };
        if (!res.ok || !data.ok || !data.items || !data.pagination) {
          throw new Error(data.error ?? "Failed to load education & scholarships.");
        }
        setItems(data.items);
        setPagination(data.pagination);
        if (data.facets) setFacets(data.facets);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Could not refresh education and scholarship results."
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void fetchResults();
    return () => controller.abort();
  }, [filters, onSyncUrlParams]);

  const updateFilter = <K extends keyof Cat07QueryFilters>(
    key: K,
    value: Cat07QueryFilters[K]
  ) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      page: key === "page" ? (value as number) : 1,
    }));
  };

  const resetAll = () => {
    setSearchInput("");
    setFilters({ ...DEFAULT_FILTERS });
  };

  const activeChips = useMemo(() => {
    const chips: Array<{ id: string; label: string; onClear: () => void }> = [];
    if (filters.q) {
      chips.push({
        id: "q",
        label: `Search: "${filters.q}"`,
        onClear: () => {
          setSearchInput("");
          updateFilter("q", "");
        },
      });
    }
    if (filters.state) {
      chips.push({
        id: "state",
        label: `State: ${getUsStateName(filters.state)}${filters.stateOnly ? " (State Grants Only)" : " (+ Federal)"}`,
        onClear: () =>
          setFilters((prev) => ({ ...prev, state: "", stateOnly: false, page: 1 })),
      });
    }
    if (filters.academicStage) {
      const sLabel =
        CAT07_STAGE_OPTIONS.find((s) => s.id === filters.academicStage)?.label ??
        filters.academicStage;
      chips.push({
        id: "academicStage",
        label: `Stage: ${sLabel}`,
        onClear: () => updateFilter("academicStage", ""),
      });
    }
    if (filters.noServiceCommitmentOnly) {
      chips.push({
        id: "noService",
        label: "No Service Commitment",
        onClear: () => updateFilter("noServiceCommitmentOnly", false),
      });
    }
    if (filters.subsection) {
      chips.push({
        id: "subsection",
        label: formatLabel(CAT07_SUBSECTION_LABELS, filters.subsection),
        onClear: () => updateFilter("subsection", ""),
      });
    }
    if (filters.entityType) {
      chips.push({
        id: "entityType",
        label: formatLabel(CAT07_ENTITY_LABELS, filters.entityType),
        onClear: () => updateFilter("entityType", ""),
      });
    }
    if (filters.level) {
      chips.push({
        id: "level",
        label: `Level: ${formatLabel(CAT07_LEVEL_LABELS, filters.level)}`,
        onClear: () => updateFilter("level", ""),
      });
    }
    if (filters.sourceClassification) {
      chips.push({
        id: "sourceClassification",
        label: CAT07_SOURCE_CLASS_LABELS[filters.sourceClassification],
        onClear: () => updateFilter("sourceClassification", ""),
      });
    }
    if (filters.assistanceType) {
      chips.push({
        id: "assistanceType",
        label: formatLabel(CAT07_ASSISTANCE_LABELS, filters.assistanceType),
        onClear: () => updateFilter("assistanceType", ""),
      });
    }
    if (filters.audience) {
      const audLabel =
        CAT07_AUDIENCE_OPTIONS.find((a) => a.id === filters.audience)?.label ??
        filters.audience;
      chips.push({
        id: "audience",
        label: `Audience: ${audLabel}`,
        onClear: () => updateFilter("audience", ""),
      });
    }
    return chips;
  }, [filters]);

  const filterSidebarContent = (
    <div className="space-y-5">
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
          Education Stage
        </h3>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {CAT07_STAGE_OPTIONS.map((st) => {
            const active = filters.academicStage === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() =>
                  updateFilter("academicStage", active ? "" : st.id)
                }
                className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "border-[#5c371d] bg-[#5c371d] text-[#ffffff]"
                    : "border-[#d4c1aa] bg-[#ffffff] text-[#3f2d22] hover:bg-[#f3ece2]"
                }`}
              >
                {st.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-[#e4d8c8] pt-4">
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#3f2d22]">
          <input
            type="checkbox"
            checked={filters.noServiceCommitmentOnly}
            onChange={(e) =>
              updateFilter("noServiceCommitmentOnly", e.target.checked)
            }
            className="h-4 w-4 accent-[#5c371d]"
          />
          <span>No service commitment / conversion risk</span>
        </label>
      </div>

      <div className="border-t border-[#e4d8c8] pt-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
          Record Type
        </h3>
        <div className="mt-2 space-y-1.5">
          <button
            type="button"
            onClick={() => updateFilter("entityType", "")}
            className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-semibold transition-colors ${
              filters.entityType === ""
                ? "bg-[#5c371d] text-[#ffffff]"
                : "bg-[#faf6f0] text-[#3f2d22] hover:bg-[#f3ece2]"
            }`}
          >
            <span>All Education &amp; Research Aid</span>
            <span className="font-mono text-[11px] opacity-80">
              {facets.totalActive}
            </span>
          </button>
          {facets.byEntityType.map((entry) => {
            const active = filters.entityType === entry.value;
            return (
              <button
                key={entry.value}
                type="button"
                onClick={() =>
                  updateFilter("entityType", active ? "" : (entry.value as EntityType))
                }
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#5c371d] text-[#ffffff]"
                    : "bg-[#faf6f0] text-[#3f2d22] hover:bg-[#f3ece2]"
                }`}
              >
                <span className="truncate">
                  {formatLabel(CAT07_ENTITY_LABELS, entry.value)}
                </span>
                <span className="ml-2 shrink-0 font-mono text-[11px] opacity-80">
                  {entry.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-[#e4d8c8] pt-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
          Education Tracks
        </h3>
        <div className="mt-2 space-y-1.5">
          <button
            type="button"
            onClick={() => updateFilter("subsection", "")}
            className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-semibold transition-colors ${
              filters.subsection === ""
                ? "bg-[#5c371d] text-[#ffffff]"
                : "bg-[#faf6f0] text-[#3f2d22] hover:bg-[#f3ece2]"
            }`}
          >
            <span>All Tracks</span>
          </button>
          {facets.bySubsection.map((entry) => {
            const active = filters.subsection === entry.value;
            return (
              <button
                key={entry.value}
                type="button"
                onClick={() =>
                  updateFilter("subsection", active ? "" : entry.value)
                }
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#5c371d] text-[#ffffff]"
                    : "bg-[#faf6f0] text-[#3f2d22] hover:bg-[#f3ece2]"
                }`}
              >
                <span className="min-w-0 flex-1 break-words pr-2">
                  {formatLabel(CAT07_SUBSECTION_LABELS, entry.value)}
                </span>
                <span className="shrink-0 font-mono text-[11px] opacity-80">
                  {entry.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-[#e4d8c8] pt-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
          Government Level
        </h3>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {(["federal", "state", "city"] as GovLevel[]).map((lvl) => {
            const active = filters.level === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => updateFilter("level", active ? "" : lvl)}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "border-[#5c371d] bg-[#5c371d] text-[#ffffff]"
                    : "border-[#d4c1aa] bg-[#ffffff] text-[#3f2d22] hover:bg-[#f3ece2]"
                }`}
              >
                {formatLabel(CAT07_LEVEL_LABELS, lvl)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-[#e4d8c8] pt-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
          Assistance Format
        </h3>
        <div className="mt-2 space-y-1.5">
          {facets.byAssistanceType.map((entry) => {
            const active = filters.assistanceType === entry.value;
            return (
              <button
                key={entry.value}
                type="button"
                onClick={() =>
                  updateFilter(
                    "assistanceType",
                    active ? "" : (entry.value as AssistanceType)
                  )
                }
                className={`flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#5c371d] text-[#ffffff]"
                    : "bg-[#faf6f0] text-[#3f2d22] hover:bg-[#f3ece2]"
                }`}
              >
                <span className="truncate">
                  {formatLabel(CAT07_ASSISTANCE_LABELS, entry.value)}
                </span>
                <span className="ml-2 shrink-0 font-mono text-[11px] opacity-80">
                  {entry.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-[#e4d8c8] pt-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
          Who It Helps
        </h3>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {CAT07_AUDIENCE_OPTIONS.map((aud) => {
            const active = filters.audience === aud.id;
            return (
              <button
                key={aud.id}
                type="button"
                onClick={() =>
                  updateFilter("audience", active ? "" : (aud.id as AudienceType))
                }
                className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "border-[#5c371d] bg-[#5c371d] text-[#ffffff]"
                    : "border-[#d4c1aa] bg-[#ffffff] text-[#3f2d22] hover:bg-[#f3ece2]"
                }`}
              >
                {aud.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4 shadow-xs sm:p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="min-w-0 md:col-span-5">
            <label
              htmlFor="cat07-search-q"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#764827]"
            >
              Keyword, Grant, Scholarship, or ALN
            </label>
            <div className="relative mt-1.5">
              <SearchIcon
                size={16}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#764827]"
              />
              <input
                id="cat07-search-q"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Try Pell, FAFSA, Promise, PSLF, IBR, NSF GRFP, GED..."
                className="min-h-[42px] w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] pr-3 pl-9 text-sm text-[#1f140e] placeholder:text-[#7a6352] focus:border-[#5c371d] focus:bg-[#ffffff] focus:outline-none"
              />
            </div>
          </div>

          <div className="min-w-0 md:col-span-4">
            <label
              htmlFor="cat07-state-select"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#764827]"
            >
              State Grants &amp; Free College Promises
            </label>
            <select
              id="cat07-state-select"
              value={filters.state}
              onChange={(e) => updateFilter("state", e.target.value)}
              className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] px-3 text-sm text-[#1f140e] focus:border-[#5c371d] focus:bg-[#ffffff] focus:outline-none"
            >
              <option value="">All US States + Federal Student Aid</option>
              {US_STATES_AND_DC.map((st) => (
                <option key={st.code} value={st.code}>
                  {st.name} ({st.code})
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0 md:col-span-3">
            <label
              htmlFor="cat07-sort-select"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#764827]"
            >
              Sort Order
            </label>
            <select
              id="cat07-sort-select"
              value={filters.sort}
              onChange={(e) => updateFilter("sort", e.target.value as Cat01SortMode)}
              className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] px-3 text-sm text-[#1f140e] focus:border-[#5c371d] focus:bg-[#ffffff] focus:outline-none"
            >
              <option value="best">Best Match (Open + Federal First)</option>
              <option value="deadline">Deadline Soonest</option>
              <option value="benefit">Highest Numeric Award</option>
              <option value="recent">Recently Verified</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#f0e7da] pt-3">
          <div className="flex flex-wrap items-center gap-3">
            {filters.state ? (
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#3f2d22]">
                <input
                  type="checkbox"
                  checked={filters.stateOnly}
                  onChange={(e) => updateFilter("stateOnly", e.target.checked)}
                  className="h-4 w-4 accent-[#5c371d]"
                />
                <span>
                  Show {getUsStateName(filters.state)} state aid &amp; university grants only
                </span>
              </label>
            ) : (
              <span className="text-xs text-[#594436]">
                Select any state for state higher-ed grant portals and tuition-free
                Promise programs.
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#5c371d] bg-[#ffffff] px-3.5 py-1.5 text-xs font-semibold text-[#5c371d] lg:hidden"
            >
              <FilterIcon size={14} />
              <span>Filters</span>
            </button>
            <span className="text-xs font-medium text-[#594436]">
              {loading ? (
                "Updating..."
              ) : (
                <>
                  <strong className="font-semibold text-[#1f140e]">
                    {pagination.total}
                  </strong>{" "}
                  education &amp; research programmes
                </>
              )}
            </span>
          </div>
        </div>

        {activeChips.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#f0e7da] pt-3">
            {activeChips.map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={chip.onClear}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#cbb8a0] bg-[#f3ece2] px-3 py-1 text-xs font-medium text-[#3f2d22] transition-colors hover:border-[#5c371d]"
              >
                <span>{chip.label}</span>
                <CloseIcon size={12} className="shrink-0 text-[#5c371d]" />
              </button>
            ))}
            <button
              type="button"
              onClick={resetAll}
              className="text-xs font-semibold text-[#5c371d] underline hover:text-[#3f2d22]"
            >
              Reset all
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[280px_1fr]">
        <aside className="hidden rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 lg:sticky lg:top-20 lg:z-20 lg:block">
          {filterSidebarContent}
        </aside>

        <div className="min-w-0 space-y-5">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
            >
              {errorMsg}
            </div>
          )}

          {items.length === 0 ? (
            <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-8 text-center">
              <h3 className="text-lg font-semibold text-[#1f140e]">
                No education programmes or fellowships matched your filters
              </h3>
              <button
                type="button"
                onClick={resetAll}
                className="mt-4 rounded-full bg-[#5c371d] px-4 py-2 text-xs font-semibold text-[#ffffff]"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div
              className={`grid auto-rows-fr grid-cols-1 gap-4 md:grid-cols-2 transition-opacity ${
                loading ? "opacity-60" : "opacity-100"
              }`}
            >
              {items.map((item) => (
                <OpportunityCard key={item.id} item={item} />
              ))}
            </div>
          )}

          {pagination.totalPages > 1 && (
            <nav
              aria-label="Education Pagination"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e4d8c8] bg-[#ffffff] px-4 py-3"
            >
              <span className="text-xs font-medium text-[#594436]">
                Page <strong className="text-[#1f140e]">{pagination.page}</strong> of{" "}
                <strong className="text-[#1f140e]">{pagination.totalPages}</strong> (
                {pagination.total} total)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => updateFilter("page", pagination.page - 1)}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[#d4c1aa] bg-[#ffffff] px-3.5 py-1.5 text-xs font-semibold text-[#3f2d22] disabled:opacity-40"
                >
                  <ChevronLeftIcon size={14} />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  disabled={!pagination.hasNextPage}
                  onClick={() => updateFilter("page", pagination.page + 1)}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[#d4c1aa] bg-[#ffffff] px-3.5 py-1.5 text-xs font-semibold text-[#3f2d22] disabled:opacity-40"
                >
                  <span>Next</span>
                  <ChevronRightIcon size={14} />
                </button>
              </div>
            </nav>
          )}
        </div>
      </div>

      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Filter Education & Scholarships"
        >
          <div
            className="fixed inset-0 bg-[#1e140e]/60"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative z-40 flex h-full w-full max-w-xs flex-col bg-[#ffffff] shadow-xl">
            <div className="flex items-center justify-between border-b border-[#e4d8c8] px-4 py-3.5">
              <span className="text-sm font-semibold text-[#1f140e]">
                Filter Education Aid
              </span>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close filters"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#e4d8c8] text-[#3f2d22]"
              >
                <CloseIcon size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">{filterSidebarContent}</div>
            <div className="border-t border-[#e4d8c8] p-4">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="w-full rounded-full bg-[#5c371d] px-4 py-2.5 text-sm font-semibold text-[#ffffff]"
              >
                Show {pagination.total} Results
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
