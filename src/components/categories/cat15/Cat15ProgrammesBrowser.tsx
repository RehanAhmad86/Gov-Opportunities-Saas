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
  CAT15_AGE_OPTIONS,
  CAT15_AUDIENCE_OPTIONS,
  CAT15_ENTITY_LABELS,
  CAT15_HOUSING_OPTIONS,
  CAT15_INCOME_RULE_OPTIONS,
  CAT15_LEVEL_LABELS,
  CAT15_SUBSECTION_LABELS,
} from "@/config/categories/cat15-meta";
import { US_STATES_AND_DC, getUsStateName } from "@/config/geography/us-states";
import type { Cat15QueryFilters } from "@/lib/validation/cat15-query-params";
import type {
  Cat01FacetCounts,
  Cat01SortMode,
  OpportunityListItemDTO,
  PaginationMeta,
} from "@/types/cat01-discovery";
import type { AudienceType, EntityType, GovLevel } from "@/types/ingestion";

interface Cat15ProgrammesBrowserProps {
  initialItems: OpportunityListItemDTO[];
  initialPagination: PaginationMeta;
  initialFacets: Cat01FacetCounts;
  initialFilters: Cat15QueryFilters;
  onSyncUrlParams: (filters: Cat15QueryFilters) => void;
}

const DEFAULT_FILTERS: Cat15QueryFilters = {
  q: "",
  state: "",
  stateOnly: false,
  subsection: "",
  ageGroup: "",
  incomeRule: "",
  housingStatus: "",
  entityType: "",
  level: "",
  audience: "",
  noIncomeTestOnly: false,
  renterReliefOnly: false,
  propertyTaxOnly: false,
  pensionRecoveryOnly: false,
  includeClosed: false,
  sort: "best",
  page: 1,
  limit: 18,
};

export default function Cat15ProgrammesBrowser({
  initialItems,
  initialPagination,
  initialFacets,
  initialFilters,
  onSyncUrlParams,
}: Cat15ProgrammesBrowserProps) {
  const [filters, setFilters] = useState<Cat15QueryFilters>(initialFilters);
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
    params.set("page", String(filters.page));
    params.set("limit", String(filters.limit));

    async function load() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch(`/api/cat-15/opportunities?${params.toString()}`, {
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
          throw new Error(data.error ?? "Failed to fetch senior programmes.");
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
    if (filters.noIncomeTestOnly) {
      chips.push({
        key: "noIncomeTestOnly",
        label: "No Income Test",
        onClear: () => setFilters((p) => ({ ...p, noIncomeTestOnly: false, page: 1 })),
      });
    }
    if (filters.renterReliefOnly) {
      chips.push({
        key: "renterReliefOnly",
        label: "Renter Tax Rebates",
        onClear: () => setFilters((p) => ({ ...p, renterReliefOnly: false, page: 1 })),
      });
    }
    if (filters.propertyTaxOnly) {
      chips.push({
        key: "propertyTaxOnly",
        label: "Senior Property Tax Relief",
        onClear: () => setFilters((p) => ({ ...p, propertyTaxOnly: false, page: 1 })),
      });
    }
    if (filters.pensionRecoveryOnly) {
      chips.push({
        key: "pensionRecoveryOnly",
        label: "Pension Recovery & PBGC",
        onClear: () => setFilters((p) => ({ ...p, pensionRecoveryOnly: false, page: 1 })),
      });
    }
    if (filters.subsection) {
      chips.push({
        key: "subsection",
        label: formatLabel(CAT15_SUBSECTION_LABELS, filters.subsection),
        onClear: () => setFilters((p) => ({ ...p, subsection: "", page: 1 })),
      });
    }
    if (filters.ageGroup) {
      const a = CAT15_AGE_OPTIONS.find((x) => x.id === filters.ageGroup);
      chips.push({
        key: "ageGroup",
        label: a?.label ?? `Age ${filters.ageGroup}+`,
        onClear: () => setFilters((p) => ({ ...p, ageGroup: "", page: 1 })),
      });
    }
    if (filters.incomeRule) {
      const inc = CAT15_INCOME_RULE_OPTIONS.find((x) => x.id === filters.incomeRule);
      chips.push({
        key: "incomeRule",
        label: inc?.label ?? filters.incomeRule,
        onClear: () => setFilters((p) => ({ ...p, incomeRule: "", page: 1 })),
      });
    }
    if (filters.housingStatus) {
      const h = CAT15_HOUSING_OPTIONS.find((x) => x.id === filters.housingStatus);
      chips.push({
        key: "housingStatus",
        label: h?.label ?? filters.housingStatus,
        onClear: () => setFilters((p) => ({ ...p, housingStatus: "", page: 1 })),
      });
    }
    if (filters.entityType) {
      chips.push({
        key: "entityType",
        label: formatLabel(CAT15_ENTITY_LABELS, filters.entityType),
        onClear: () => setFilters((p) => ({ ...p, entityType: "", page: 1 })),
      });
    }
    if (filters.level) {
      chips.push({
        key: "level",
        label: formatLabel(CAT15_LEVEL_LABELS, filters.level),
        onClear: () => setFilters((p) => ({ ...p, level: "", page: 1 })),
      });
    }
    if (filters.audience) {
      const aud = CAT15_AUDIENCE_OPTIONS.find((x) => x.id === filters.audience);
      chips.push({
        key: "audience",
        label: aud?.label ?? filters.audience,
        onClear: () => setFilters((p) => ({ ...p, audience: "", page: 1 })),
      });
    }
    return chips;
  }, [filters]);

  const resetAllFilters = () => {
    setSearchInput("");
    setFilters(DEFAULT_FILTERS);
  };

  const renderSidebarContent = () => (
    <div className="space-y-5">
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
          Quick Senior Filters
        </h3>
        <div className="mt-2.5 space-y-2">
          <label className="flex cursor-pointer items-center gap-2 text-xs text-[#3f2d22]">
            <input
              type="checkbox"
              checked={filters.noIncomeTestOnly}
              onChange={(e) =>
                setFilters((p) => ({ ...p, noIncomeTestOnly: e.target.checked, page: 1 }))
              }
              className="h-4 w-4 rounded border-[#b3743c] accent-[#5c371d]"
            />
            <span>No Income Test (SSA / OAA / PBGC / Pass)</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-[#3f2d22]">
            <input
              type="checkbox"
              checked={filters.propertyTaxOnly}
              onChange={(e) =>
                setFilters((p) => ({ ...p, propertyTaxOnly: e.target.checked, page: 1 }))
              }
              className="h-4 w-4 rounded border-[#b3743c] accent-[#5c371d]"
            />
            <span>Senior Property Tax &amp; $6k Deduction</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-[#3f2d22]">
            <input
              type="checkbox"
              checked={filters.renterReliefOnly}
              onChange={(e) =>
                setFilters((p) => ({ ...p, renterReliefOnly: e.target.checked, page: 1 }))
              }
              className="h-4 w-4 rounded border-[#b3743c] accent-[#5c371d]"
            />
            <span>Renter Circuit Breaker / Tax Rebates</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-[#3f2d22]">
            <input
              type="checkbox"
              checked={filters.pensionRecoveryOnly}
              onChange={(e) =>
                setFilters((p) => ({
                  ...p,
                  pensionRecoveryOnly: e.target.checked,
                  page: 1,
                }))
              }
              className="h-4 w-4 rounded border-[#b3743c] accent-[#5c371d]"
            />
            <span>Pension Recovery (PBGC / ACL / EBSA)</span>
          </label>
        </div>
      </div>

      <div>
        <label
          htmlFor="cat15-filter-state"
          className="block text-xs font-semibold uppercase tracking-wider text-[#764827]"
        >
          State / DC Scope
        </label>
        <select
          id="cat15-filter-state"
          value={filters.state}
          onChange={(e) =>
            setFilters((p) => ({
              ...p,
              state: e.target.value,
              stateOnly: e.target.value ? p.stateOnly : false,
              page: 1,
            }))
          }
          className="mt-1.5 h-9 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-xs text-[#1f140e]"
        >
          <option value="">All States &amp; Nationwide</option>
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
              className="h-4 w-4 rounded border-[#b3743c] accent-[#5c371d]"
            />
            <span>Hide federal, show {filters.state} only</span>
          </label>
        )}
      </div>

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
          Subsection (15.1–15.6)
        </h3>
        <div className="mt-2 space-y-1">
          <button
            type="button"
            onClick={() => setFilters((p) => ({ ...p, subsection: "", page: 1 }))}
            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs ${
              filters.subsection === ""
                ? "bg-[#5c371d] font-semibold text-[#ffffff]"
                : "text-[#3f2d22] hover:bg-[#f3ece2]"
            }`}
          >
            <span>All 6 Subsections</span>
            <span className="font-mono text-[11px]">{facets.totalActive}</span>
          </button>
          {Object.entries(CAT15_SUBSECTION_LABELS).map(([key, label]) => {
            const c = facets.bySubsection.find((x) => x.value === key)?.count ?? 0;
            const active = filters.subsection === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setFilters((p) => ({ ...p, subsection: key, page: 1 }))}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs ${
                  active
                    ? "bg-[#5c371d] font-semibold text-[#ffffff]"
                    : "text-[#3f2d22] hover:bg-[#f3ece2]"
                }`}
              >
                <span className="truncate">{label}</span>
                <span className="shrink-0 font-mono text-[11px]">{c}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label
          htmlFor="cat15-filter-age"
          className="block text-xs font-semibold uppercase tracking-wider text-[#764827]"
        >
          Minimum Age / Eligibility
        </label>
        <select
          id="cat15-filter-age"
          value={filters.ageGroup}
          onChange={(e) =>
            setFilters((p) => ({ ...p, ageGroup: e.target.value, page: 1 }))
          }
          className="mt-1.5 h-9 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-xs text-[#1f140e]"
        >
          <option value="">Any Age / Eligibility</option>
          {CAT15_AGE_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="cat15-filter-income"
          className="block text-xs font-semibold uppercase tracking-wider text-[#764827]"
        >
          Income / Means Rule
        </label>
        <select
          id="cat15-filter-income"
          value={filters.incomeRule}
          onChange={(e) =>
            setFilters((p) => ({ ...p, incomeRule: e.target.value, page: 1 }))
          }
          className="mt-1.5 h-9 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-xs text-[#1f140e]"
        >
          <option value="">All Income &amp; Contribution Rules</option>
          {CAT15_INCOME_RULE_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="cat15-filter-housing"
          className="block text-xs font-semibold uppercase tracking-wider text-[#764827]"
        >
          Housing Status
        </label>
        <select
          id="cat15-filter-housing"
          value={filters.housingStatus}
          onChange={(e) =>
            setFilters((p) => ({ ...p, housingStatus: e.target.value, page: 1 }))
          }
          className="mt-1.5 h-9 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-xs text-[#1f140e]"
        >
          <option value="">Any (Homeowner or Renter)</option>
          {CAT15_HOUSING_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label
            htmlFor="cat15-filter-level"
            className="block text-[11px] font-semibold uppercase tracking-wider text-[#764827]"
          >
            Gov Level
          </label>
          <select
            id="cat15-filter-level"
            value={filters.level}
            onChange={(e) =>
              setFilters((p) => ({ ...p, level: e.target.value as "" | GovLevel, page: 1 }))
            }
            className="mt-1 h-9 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2 text-xs text-[#1f140e]"
          >
            <option value="">All</option>
            {Object.entries(CAT15_LEVEL_LABELS).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="cat15-filter-entity"
            className="block text-[11px] font-semibold uppercase tracking-wider text-[#764827]"
          >
            Type
          </label>
          <select
            id="cat15-filter-entity"
            value={filters.entityType}
            onChange={(e) =>
              setFilters((p) => ({
                ...p,
                entityType: e.target.value as "" | EntityType,
                page: 1,
              }))
            }
            className="mt-1 h-9 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2 text-xs text-[#1f140e]"
          >
            <option value="">All</option>
            <option value="programme">Standing Program</option>
            <option value="opportunity">ACL NOFO / Cycle</option>
          </select>
        </div>
      </div>

      <div>
        <label
          htmlFor="cat15-filter-audience"
          className="block text-xs font-semibold uppercase tracking-wider text-[#764827]"
        >
          Beneficiary Profile
        </label>
        <select
          id="cat15-filter-audience"
          value={filters.audience}
          onChange={(e) =>
            setFilters((p) => ({
              ...p,
              audience: e.target.value as "" | AudienceType,
              page: 1,
            }))
          }
          className="mt-1.5 h-9 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-xs text-[#1f140e]"
        >
          <option value="">All Audiences</option>
          {CAT15_AUDIENCE_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Search + Sort Bar */}
      <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <label htmlFor="cat15-search-q" className="sr-only">
              Search senior benefits, pensions, property tax freezes, PACE, SCSEP
            </label>
            <SearchIcon
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#764827]"
            />
            <input
              id="cat15-search-q"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search SSA COLA, PBGC pension, PACE, $6,000 deduction, Meals on Wheels, SCSEP, or state…"
              className="h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] pl-10 pr-4 text-sm text-[#1f140e] placeholder:text-[#764827]/70 focus:border-[#5c371d] focus:bg-[#ffffff] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-3.5 text-xs font-semibold text-[#3f2d22] lg:hidden"
            >
              <FilterIcon size={14} />
              <span>Filters</span>
            </button>

            <label htmlFor="cat15-sort" className="sr-only">
              Sort order
            </label>
            <select
              id="cat15-sort"
              value={filters.sort}
              onChange={(e) =>
                setFilters((p) => ({
                  ...p,
                  sort: e.target.value as Cat01SortMode,
                  page: 1,
                }))
              }
              className="h-10 rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-3 text-xs font-semibold text-[#1f140e]"
            >
              <option value="best">Best Match (Open + Federal First)</option>
              <option value="benefit">Highest Benefit / Cap</option>
              <option value="deadline">Closing Deadline First</option>
              <option value="recent">Recently Verified</option>
            </select>
          </div>
        </div>

        {activeChips.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#f0e7da] pt-3">
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.onClear}
                className="inline-flex items-center gap-1 rounded-full border border-[#d4c1aa] bg-[#f3ece2] px-2.5 py-1 text-xs font-medium text-[#5c371d] hover:bg-[#e7d8c5]"
              >
                <span>{chip.label}</span>
                <CloseIcon size={12} />
              </button>
            ))}
            <button
              type="button"
              onClick={resetAllFilters}
              className="text-xs font-semibold text-[#764827] hover:underline"
            >
              Reset all
            </button>
          </div>
        )}
      </div>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
        <aside className="hidden h-fit rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 lg:block">
          {renderSidebarContent()}
        </aside>

        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#594436]">
            <span>
              Showing <strong className="text-[#1f140e]">{items.length}</strong> of{" "}
              <strong className="text-[#1f140e]">{pagination.total}</strong> senior &amp;
              retirement programmes
            </span>
            <span className="font-mono">
              Page {pagination.page} / {pagination.totalPages}
            </span>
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
                  className="h-60 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff]"
                />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-10 text-center">
              <p className="text-base font-semibold text-[#1f140e]">
                No senior benefits matched your current filters
              </p>
              <p className="mt-1 text-sm text-[#594436]">
                Try broadening your age bracket or housing status, or reset all filters.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="mt-4 rounded-xl bg-[#5c371d] px-4 py-2 text-xs font-semibold text-[#ffffff]"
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
            <div className="flex items-center justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] px-4 py-3 text-xs">
              <button
                type="button"
                disabled={!pagination.hasPrevPage || loading}
                onClick={() =>
                  setFilters((p) => ({ ...p, page: Math.max(1, p.page - 1) }))
                }
                className="inline-flex items-center gap-1 rounded-lg border border-[#d6c5af] px-3 py-1.5 font-semibold text-[#3f2d22] disabled:opacity-40"
              >
                <ChevronLeftIcon size={14} /> Previous
              </button>
              <span className="font-mono text-[#594436]">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={!pagination.hasNextPage || loading}
                onClick={() => setFilters((p) => ({ ...p, page: p.page + 1 }))}
                className="inline-flex items-center gap-1 rounded-lg border border-[#d6c5af] px-3 py-1.5 font-semibold text-[#3f2d22] disabled:opacity-40"
              >
                Next <ChevronRightIcon size={14} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Category 15 Filters"
        >
          <div className="flex h-full w-full max-w-xs flex-col overflow-y-auto bg-[#ffffff] p-5">
            <div className="mb-4 flex items-center justify-between border-b border-[#e4d8c8] pb-3">
              <h2 className="text-sm font-semibold text-[#1f140e]">
                Filter Senior Benefits
              </h2>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="rounded-lg p-1 text-[#594436] hover:bg-[#f3ece2]"
                aria-label="Close filters"
              >
                <CloseIcon size={18} />
              </button>
            </div>
            {renderSidebarContent()}
          </div>
        </div>
      )}
    </div>
  );
}
