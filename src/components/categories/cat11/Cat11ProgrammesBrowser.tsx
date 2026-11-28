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
  CAT11_AUDIENCE_OPTIONS,
  CAT11_ENTITY_LABELS,
  CAT11_LEVEL_LABELS,
  CAT11_NTEE_OPTIONS,
  CAT11_ORG_STATUS_OPTIONS,
  CAT11_SOURCE_CLASS_LABELS,
  CAT11_SUBSECTION_LABELS,
} from "@/config/categories/cat11-meta";
import { US_STATES_AND_DC, getUsStateName } from "@/config/geography/us-states";
import type { Cat11QueryFilters } from "@/lib/validation/cat11-query-params";
import type {
  Cat01FacetCounts,
  Cat01SortMode,
  OpportunityListItemDTO,
  PaginationMeta,
} from "@/types/cat01-discovery";
import type {
  AudienceType,
  EntityType,
  GovLevel,
  SourceClassification,
} from "@/types/ingestion";

interface Cat11ProgrammesBrowserProps {
  initialItems: OpportunityListItemDTO[];
  initialPagination: PaginationMeta;
  initialFacets: Cat01FacetCounts;
  initialFilters: Cat11QueryFilters;
  onSyncUrlParams: (filters: Cat11QueryFilters) => void;
}

const DEFAULT_FILTERS: Cat11QueryFilters = {
  q: "",
  state: "",
  stateOnly: false,
  subsection: "",
  entityType: "",
  level: "",
  audience: "",
  orgStatus: "",
  ntee: "",
  generalOperatingOnly: false,
  noMatchOnly: false,
  noLoiOnly: false,
  sourceClassification: "",
  foundationsOnly: false,
  includeClosed: false,
  sort: "best",
  page: 1,
  limit: 18,
};

export default function Cat11ProgrammesBrowser({
  initialItems,
  initialPagination,
  initialFacets,
  initialFilters,
  onSyncUrlParams,
}: Cat11ProgrammesBrowserProps) {
  const [filters, setFilters] = useState<Cat11QueryFilters>(initialFilters);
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
    if (filters.entityType) params.set("entityType", filters.entityType);
    if (filters.level) params.set("level", filters.level);
    if (filters.audience) params.set("audience", filters.audience);
    if (filters.orgStatus) params.set("orgStatus", filters.orgStatus);
    if (filters.ntee) params.set("ntee", filters.ntee);
    if (filters.generalOperatingOnly) params.set("generalOperatingOnly", "true");
    if (filters.noMatchOnly) params.set("noMatchOnly", "true");
    if (filters.noLoiOnly) params.set("noLoiOnly", "true");
    if (filters.foundationsOnly) params.set("foundationsOnly", "true");
    if (filters.sourceClassification) {
      params.set("sourceClassification", filters.sourceClassification);
    }
    if (filters.includeClosed) params.set("includeClosed", "true");
    if (filters.sort !== "best") params.set("sort", filters.sort);
    params.set("page", String(filters.page));
    params.set("limit", String(filters.limit));

    async function load() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch(`/api/cat-11/opportunities?${params.toString()}`, {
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
          throw new Error(data.error ?? "Failed to fetch nonprofit funding listings.");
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
    if (filters.foundationsOnly) {
      chips.push({
        key: "foundationsOnly",
        label: "Private & Community Foundations Only",
        onClear: () => setFilters((p) => ({ ...p, foundationsOnly: false, page: 1 })),
      });
    }
    if (filters.sourceClassification) {
      chips.push({
        key: "sourceClassification",
        label: CAT11_SOURCE_CLASS_LABELS[filters.sourceClassification],
        onClear: () =>
          setFilters((p) => ({ ...p, sourceClassification: "", page: 1 })),
      });
    }
    if (filters.subsection) {
      chips.push({
        key: "subsection",
        label: formatLabel(CAT11_SUBSECTION_LABELS, filters.subsection),
        onClear: () => setFilters((p) => ({ ...p, subsection: "", page: 1 })),
      });
    }
    if (filters.orgStatus) {
      const os = CAT11_ORG_STATUS_OPTIONS.find((x) => x.id === filters.orgStatus);
      chips.push({
        key: "orgStatus",
        label: os?.label ?? filters.orgStatus,
        onClear: () => setFilters((p) => ({ ...p, orgStatus: "", page: 1 })),
      });
    }
    if (filters.ntee) {
      const n = CAT11_NTEE_OPTIONS.find((x) => x.id === filters.ntee);
      chips.push({
        key: "ntee",
        label: n?.label ?? filters.ntee,
        onClear: () => setFilters((p) => ({ ...p, ntee: "", page: 1 })),
      });
    }
    if (filters.generalOperatingOnly) {
      chips.push({
        key: "generalOperatingOnly",
        label: "General Operating Support",
        onClear: () =>
          setFilters((p) => ({ ...p, generalOperatingOnly: false, page: 1 })),
      });
    }
    if (filters.noMatchOnly) {
      chips.push({
        key: "noMatchOnly",
        label: "No Match Required",
        onClear: () => setFilters((p) => ({ ...p, noMatchOnly: false, page: 1 })),
      });
    }
    if (filters.noLoiOnly) {
      chips.push({
        key: "noLoiOnly",
        label: "No LOI Required",
        onClear: () => setFilters((p) => ({ ...p, noLoiOnly: false, page: 1 })),
      });
    }
    if (filters.entityType) {
      chips.push({
        key: "entityType",
        label: CAT11_ENTITY_LABELS[filters.entityType],
        onClear: () => setFilters((p) => ({ ...p, entityType: "", page: 1 })),
      });
    }
    if (filters.level) {
      chips.push({
        key: "level",
        label: CAT11_LEVEL_LABELS[filters.level],
        onClear: () => setFilters((p) => ({ ...p, level: "", page: 1 })),
      });
    }
    if (filters.audience) {
      const a = CAT11_AUDIENCE_OPTIONS.find((x) => x.id === filters.audience);
      chips.push({
        key: "audience",
        label: a?.label ?? filters.audience,
        onClear: () => setFilters((p) => ({ ...p, audience: "", page: 1 })),
      });
    }
    if (filters.includeClosed) {
      chips.push({
        key: "includeClosed",
        label: "Include closed",
        onClear: () => setFilters((p) => ({ ...p, includeClosed: false, page: 1 })),
      });
    }
    return chips;
  }, [filters]);

  const resetAll = () => {
    setSearchInput("");
    setFilters(DEFAULT_FILTERS);
  };

  const renderFiltersSidebar = () => (
    <div className="space-y-5">
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#5c371d]">
          Nonprofit State / Territory
        </label>
        <select
          value={filters.state}
          onChange={(e) =>
            setFilters((p) => ({
              ...p,
              state: e.target.value,
              stateOnly: e.target.value ? p.stateOnly : false,
              page: 1,
            }))
          }
          className="w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] px-3 py-2 text-sm text-[#1f140e] focus:border-[#9e5f2e] focus:outline-none"
        >
          <option value="">All U.S. States &amp; Nationwide</option>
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
              className="rounded border-[#9e5f2e] text-[#5c371d]"
            />
            <span>Hide national, show {filters.state} only</span>
          </label>
        )}
      </div>

      <div>
        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#5c371d]">
          Nonprofit Track
        </div>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => setFilters((p) => ({ ...p, subsection: "", page: 1 }))}
            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
              !filters.subsection
                ? "bg-[#5c371d] text-[#ffffff]"
                : "text-[#3f2d22] hover:bg-[#f3ece2]"
            }`}
          >
            <span>All Nonprofit Tracks</span>
            <span className="font-mono text-[11px]">{facets.totalActive}</span>
          </button>
          {Object.entries(CAT11_SUBSECTION_LABELS).map(([key, label]) => {
            const count = facets.bySubsection.find((b) => b.value === key)?.count ?? 0;
            const active = filters.subsection === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() =>
                  setFilters((p) => ({ ...p, subsection: active ? "" : key, page: 1 }))
                }
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                  active
                    ? "bg-[#5c371d] font-semibold text-[#ffffff]"
                    : "text-[#3f2d22] hover:bg-[#f3ece2]"
                }`}
              >
                <span className="min-w-0 flex-1 leading-snug">{label}</span>
                <span className="shrink-0 font-mono text-[11px] opacity-80">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#5c371d]">
          Eligible Org Status
        </label>
        <select
          value={filters.orgStatus}
          onChange={(e) =>
            setFilters((p) => ({ ...p, orgStatus: e.target.value, page: 1 }))
          }
          className="w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] px-3 py-2 text-sm text-[#1f140e]"
        >
          <option value="">All Nonprofit Statuses</option>
          {CAT11_ORG_STATUS_OPTIONS.map((os) => (
            <option key={os.id} value={os.id}>
              {os.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#5c371d]">
          NTEE Mission Focus
        </label>
        <select
          value={filters.ntee}
          onChange={(e) => setFilters((p) => ({ ...p, ntee: e.target.value, page: 1 }))}
          className="w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] px-3 py-2 text-sm text-[#1f140e]"
        >
          <option value="">All IRS NTEE Focus Areas</option>
          {CAT11_NTEE_OPTIONS.map((n) => (
            <option key={n.id} value={n.id}>
              {n.label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-3">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-[#5c371d]">
          Grant Terms &amp; Restrictions
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-xs text-[#3f2d22]">
          <input
            type="checkbox"
            checked={filters.generalOperatingOnly}
            onChange={(e) =>
              setFilters((p) => ({
                ...p,
                generalOperatingOnly: e.target.checked,
                page: 1,
              }))
            }
            className="rounded border-[#9e5f2e] text-[#5c371d]"
          />
          <span>Allows General Operating Support</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-xs text-[#3f2d22]">
          <input
            type="checkbox"
            checked={filters.noMatchOnly}
            onChange={(e) =>
              setFilters((p) => ({ ...p, noMatchOnly: e.target.checked, page: 1 }))
            }
            className="rounded border-[#9e5f2e] text-[#5c371d]"
          />
          <span>No matching funds required</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-xs text-[#3f2d22]">
          <input
            type="checkbox"
            checked={filters.noLoiOnly}
            onChange={(e) =>
              setFilters((p) => ({ ...p, noLoiOnly: e.target.checked, page: 1 }))
            }
            className="rounded border-[#9e5f2e] text-[#5c371d]"
          />
          <span>Open RFP (No prior LOI)</span>
        </label>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#5c371d]">
          Audience Served
        </label>
        <select
          value={filters.audience}
          onChange={(e) =>
            setFilters((p) => ({
              ...p,
              audience: e.target.value as "" | AudienceType,
              page: 1,
            }))
          }
          className="w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] px-3 py-2 text-sm text-[#1f140e]"
        >
          <option value="">All Nonprofit Sectors</option>
          {CAT11_AUDIENCE_OPTIONS.map((aud) => (
            <option key={aud.id} value={aud.id}>
              {aud.label}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase text-[#5c371d]">
            Level
          </label>
          <select
            value={filters.level}
            onChange={(e) =>
              setFilters((p) => ({
                ...p,
                level: e.target.value as "" | GovLevel,
                page: 1,
              }))
            }
            className="w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] px-2.5 py-1.5 text-xs text-[#1f140e]"
          >
            <option value="">Any Level</option>
            {Object.entries(CAT11_LEVEL_LABELS).map(([k, lbl]) => (
              <option key={k} value={k}>
                {lbl}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase text-[#5c371d]">
            Format
          </label>
          <select
            value={filters.entityType}
            onChange={(e) =>
              setFilters((p) => ({
                ...p,
                entityType: e.target.value as "" | EntityType,
                page: 1,
              }))
            }
            className="w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] px-2.5 py-1.5 text-xs text-[#1f140e]"
          >
            <option value="">All Listings</option>
            {Object.entries(CAT11_ENTITY_LABELS).map(([k, lbl]) => (
              <option key={k} value={k}>
                {lbl}
              </option>
            ))}
          </select>
        </div>
      </div>

      {facets.closedCount > 0 && (
        <label className="flex cursor-pointer items-center gap-2 text-xs text-[#3f2d22]">
          <input
            type="checkbox"
            checked={filters.includeClosed}
            onChange={(e) =>
              setFilters((p) => ({ ...p, includeClosed: e.target.checked, page: 1 }))
            }
            className="rounded border-[#9e5f2e] text-[#5c371d]"
          />
          <span>Show closed grants ({facets.closedCount})</span>
        </label>
      )}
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
            placeholder="Search FEMA NSGP, AmeriCorps VISTA, CDBG, NEA, NEH, IMLS, Ford Foundation, RWJF, CA Grants..."
            aria-label="Search Category 11 nonprofit grants"
            className="w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] py-2.5 pr-4 pl-10 text-sm text-[#1f140e] placeholder:text-[#7a6453] focus:border-[#9e5f2e] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
            className="rounded-xl border border-[#d4c1aa] bg-[#faf6f0] px-3 py-2 text-xs font-medium text-[#1f140e] sm:text-sm"
          >
            <option value="best">Best Match (Gov First + Open)</option>
            <option value="benefit">Highest Award Ceiling</option>
            <option value="deadline">Upcoming Deadlines First</option>
            <option value="recent">Recently Verified</option>
          </select>

          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#5c371d] bg-[#f3ece2] px-3 py-2 text-xs font-semibold text-[#5c371d] lg:hidden"
          >
            <FilterIcon size={14} />
            <span>Filters</span>
          </button>
        </div>
      </div>

      {/* Mandatory Source Origin Segmented Filter */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-[#5c371d]">Source Separation:</span>
        {[
          {
            id: "all",
            label: "All Sources",
            active: !filters.sourceClassification && !filters.foundationsOnly,
            onClick: () =>
              setFilters((p) => ({
                ...p,
                sourceClassification: "",
                foundationsOnly: false,
                page: 1,
              })),
          },
          {
            id: "gov",
            label: "Official Government Only",
            active: filters.sourceClassification === ("government" as SourceClassification),
            onClick: () =>
              setFilters((p) => ({
                ...p,
                sourceClassification: "government",
                foundationsOnly: false,
                page: 1,
              })),
          },
          {
            id: "foundations",
            label: "Private & Community Foundations Only",
            active: filters.foundationsOnly || filters.sourceClassification === "private_foundation",
            onClick: () =>
              setFilters((p) => ({
                ...p,
                sourceClassification: "",
                foundationsOnly: true,
                page: 1,
              })),
          },
        ].map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={pill.onClick}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              pill.active
                ? pill.id === "foundations"
                  ? "border-purple-800 bg-purple-800 text-[#ffffff]"
                  : "border-[#5c371d] bg-[#5c371d] text-[#ffffff]"
                : "border-[#d4c1aa] bg-[#ffffff] text-[#3f2d22] hover:border-[#9e5f2e]"
            }`}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.onClear}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#cbb8a0] bg-[#f3ece2] px-3 py-1 text-xs font-medium text-[#3f2d22] hover:bg-[#e8dccb]"
            >
              <span>{chip.label}</span>
              <CloseIcon size={12} />
            </button>
          ))}
          <button
            type="button"
            onClick={resetAll}
            className="text-xs font-semibold text-[#764827] underline hover:text-[#5c371d]"
          >
            Reset all filters
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
        <aside className="hidden rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4 shadow-sm lg:block lg:self-start">
          {renderFiltersSidebar()}
        </aside>

        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#645042]">
            <span>
              Showing <strong className="text-[#1f140e]">{items.length}</strong> of{" "}
              <strong className="text-[#1f140e]">{pagination.total}</strong> nonprofit
              &amp; foundation grant listings
            </span>
            {loading && <span className="font-medium text-[#9e5f2e]">Refreshing…</span>}
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-900">
              {errorMsg}
            </div>
          )}

          {items.length === 0 ? (
            <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-8 text-center">
              <p className="text-sm font-semibold text-[#1f140e]">
                No Category 11 nonprofit grants matched those filters.
              </p>
              <button
                type="button"
                onClick={resetAll}
                className="mt-4 rounded-full bg-[#5c371d] px-4 py-2 text-xs font-semibold text-[#ffffff] hover:bg-[#492a15]"
              >
                Reset filters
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
            <div className="flex items-center justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] px-4 py-3 text-xs text-[#3f2d22]">
              <span>
                Page <strong>{pagination.page}</strong> of{" "}
                <strong>{pagination.totalPages}</strong>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!pagination.hasPrevPage}
                  onClick={() =>
                    setFilters((p) => ({ ...p, page: Math.max(1, p.page - 1) }))
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[#d4c1aa] px-3 py-1.5 font-medium disabled:opacity-40"
                >
                  <ChevronLeftIcon size={14} />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  disabled={!pagination.hasNextPage}
                  onClick={() => setFilters((p) => ({ ...p, page: p.page + 1 }))}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#d4c1aa] px-3 py-1.5 font-medium disabled:opacity-40"
                >
                  <span>Next</span>
                  <ChevronRightIcon size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 lg:hidden">
          <div className="flex h-full w-full max-w-sm flex-col bg-[#ffffff] p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#e4d8c8] pb-3">
              <span className="text-sm font-semibold text-[#1f140e]">
                Filter Nonprofit Grants
              </span>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close filters drawer"
                className="rounded-lg p-1 text-[#5c371d] hover:bg-[#f3ece2]"
              >
                <CloseIcon size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto pr-1">{renderFiltersSidebar()}</div>
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              className="mt-4 w-full rounded-xl bg-[#5c371d] py-2.5 text-sm font-semibold text-[#ffffff]"
            >
              Show {pagination.total} Results
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
