"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import CrawlablePaginationBar from "@/components/categories/CrawlablePaginationBar";
import RfpCard from "@/components/rfps/RfpCard";
import {
  SearchIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import type {
  RfpFilterOptionsDTO,
  RfpListItemDTO,
  RfpListResponseDTO,
  RfpPaginationMeta,
  RfpQueryFilters,
  RfpSortOption,
} from "@/lib/rfps/types";
import { scrollToPageTop } from "@/lib/ui/scroll";

const UNRESTRICTED_SET_ASIDE_VALUE = "__none__";

interface RfpsWorkspaceProps {
  initialFilters: RfpQueryFilters;
  initialItems: RfpListItemDTO[];
  initialPagination: RfpPaginationMeta;
  initialFacetOptions: RfpFilterOptionsDTO;
}

export default function RfpsWorkspace({
  initialFilters,
  initialItems,
  initialPagination,
  initialFacetOptions,
}: RfpsWorkspaceProps) {
  const [filters, setFilters] = useState<RfpQueryFilters>(initialFilters);
  const [searchInput, setSearchInput] = useState(initialFilters.q);
  const [items, setItems] = useState<RfpListItemDTO[]>(initialItems);
  const [pagination, setPagination] =
    useState<RfpPaginationMeta>(initialPagination);
  const [facetOptions, setFacetOptions] =
    useState<RfpFilterOptionsDTO>(initialFacetOptions);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isFirstRender = useRef(true);
  const abortRef = useRef<AbortController | null>(null);

  const syncUrl = useCallback((f: RfpQueryFilters) => {
    if (typeof window === "undefined") return;
    const qs = new URLSearchParams();
    if (f.q) qs.set("q", f.q);
    if (f.industryCategory) qs.set("industryCategory", f.industryCategory);
    if (f.popState) qs.set("popState", f.popState);
    if (f.noticeType) qs.set("noticeType", f.noticeType);
    if (f.setAside) qs.set("setAside", f.setAside);
    if (f.status && f.status !== "open") qs.set("status", f.status);
    if (f.sort && f.sort !== "deadline_asc") qs.set("sort", f.sort);
    if (f.page > 1) qs.set("page", String(f.page));
    const str = qs.toString();
    window.history.replaceState(
      null,
      "",
      str ? `${window.location.pathname}?${str}` : window.location.pathname
    );
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      const normalized = searchInput.trim();
      setFilters((prev) =>
        prev.q === normalized ? prev : { ...prev, q: normalized, page: 1 }
      );
    }, 380);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    syncUrl(filters);
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    if (abortRef.current) {
      abortRef.current.abort();
    }
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    let timedOut = false;
    const timeoutId = setTimeout(() => {
      timedOut = true;
      ctrl.abort();
    }, 12000);

    const qs = new URLSearchParams();
    if (filters.q) qs.set("q", filters.q);
    if (filters.industryCategory) {
      qs.set("industryCategory", filters.industryCategory);
    }
    if (filters.popState) qs.set("popState", filters.popState);
    if (filters.noticeType) qs.set("noticeType", filters.noticeType);
    if (filters.setAside) qs.set("setAside", filters.setAside);
    qs.set("status", filters.status);
    qs.set("sort", filters.sort);
    qs.set("page", String(filters.page));
    qs.set("limit", String(filters.limit));

    setLoading(true);
    setErrorMsg(null);

    fetch(`/api/rfps?${qs.toString()}`, { signal: ctrl.signal })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return (await res.json()) as RfpListResponseDTO;
      })
      .then((data) => {
        if (ctrl.signal.aborted) return;
        setItems(data.items);
        setPagination(data.pagination);
        if (data.filters) {
          setFacetOptions(data.filters);
        }
        setLoading(false);
      })
      .catch((err) => {
        if (ctrl.signal.aborted && !timedOut) return;
        console.error("[RfpsWorkspace] Query failed:", err);
        setErrorMsg(
          timedOut
            ? "Request timed out. Try narrowing your filters by state, industry, or keyword."
            : "Unable to refresh federal RFPs right now. Please try again."
        );
        setLoading(false);
      })
      .finally(() => {
        clearTimeout(timeoutId);
      });

    return () => {
      clearTimeout(timeoutId);
      ctrl.abort();
    };
  }, [filters, syncUrl]);

  const hasActiveFilters = Boolean(
    filters.q ||
      filters.industryCategory ||
      filters.popState ||
      filters.noticeType ||
      filters.setAside ||
      filters.status !== "open"
  );

  const resetFilters = () => {
    setSearchInput("");
    setFilters((prev) => ({
      ...prev,
      q: "",
      industryCategory: "",
      popState: "",
      noticeType: "",
      setAside: "",
      status: "open",
      sort: "deadline_asc",
      page: 1,
    }));
  };

  const queryParamsForPagination = useMemo(() => {
    const out: Record<string, string | undefined> = {};
    if (filters.q) out.q = filters.q;
    if (filters.industryCategory) out.industryCategory = filters.industryCategory;
    if (filters.popState) out.popState = filters.popState;
    if (filters.noticeType) out.noticeType = filters.noticeType;
    if (filters.setAside) out.setAside = filters.setAside;
    if (filters.status && filters.status !== "open") out.status = filters.status;
    if (filters.sort && filters.sort !== "deadline_asc") out.sort = filters.sort;
    return out;
  }, [filters]);

  return (
    <section className="space-y-5">
      {/* Search + 5 Filter Dropdowns + Sort Control Panel */}
      <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4 shadow-sm sm:p-5">
        {/* Top Row: Search Bar + Sort Selector */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setFilters((prev) => ({ ...prev, q: searchInput, page: 1 }));
          }}
          className="grid grid-cols-1 gap-3 md:grid-cols-12"
        >
          <div className="md:col-span-8">
            <label
              htmlFor="rfp-search-q"
              className="block text-xs font-semibold text-[#3f2d22]"
            >
              Keyword Search (Title, Agency, or Solicitation / Award #)
            </label>
            <div className="relative mt-1 flex items-center gap-2">
              <div className="relative flex-1">
                <SearchIcon
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#764827]"
                />
                <input
                  id="rfp-search-q"
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="e.g. Cybersecurity, Navy, HVAC, N6264927Q0102..."
                  className="h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] pl-9 pr-3 text-sm text-[#1f140e] focus:border-[#b3743c] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-[#5c371d] px-4 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#462915]"
              >
                Search
              </button>
            </div>
          </div>

          <div className="md:col-span-4">
            <label
              htmlFor="rfp-sort"
              className="block text-xs font-semibold text-[#3f2d22]"
            >
              Sort By
            </label>
            <select
              id="rfp-sort"
              value={filters.sort}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  sort: e.target.value as RfpSortOption,
                  page: 1,
                }))
              }
              className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-3 text-sm text-[#1f140e]"
            >
              <option value="deadline_asc">Soonest Deadline</option>
              <option value="posted_desc">Newest Posted</option>
            </select>
          </div>
        </form>

        {/* Filter Dropdowns */}
        <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label
              htmlFor="rfp-industry"
              className="block text-xs font-semibold text-[#3f2d22]"
            >
              Industry Category
            </label>
            <select
              id="rfp-industry"
              value={filters.industryCategory}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  industryCategory: e.target.value,
                  page: 1,
                }))
              }
              className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
            >
              <option value="">All Industries</option>
              {facetOptions.industryCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="rfp-state"
              className="block text-xs font-semibold text-[#3f2d22]"
            >
              State / Territory
            </label>
            <select
              id="rfp-state"
              value={filters.popState}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  popState: e.target.value,
                  page: 1,
                }))
              }
              className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
            >
              <option value="">All States &amp; Locations</option>
              {facetOptions.states.map((st) => (
                <option key={st.code} value={st.code}>
                  {st.name} ({st.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="rfp-notice-type"
              className="block text-xs font-semibold text-[#3f2d22]"
            >
              Notice Type
            </label>
            <select
              id="rfp-notice-type"
              value={filters.noticeType}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  noticeType: e.target.value,
                  page: 1,
                }))
              }
              className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
            >
              <option value="">All Notice Types</option>
              {facetOptions.noticeTypes.map((nt) => (
                <option key={nt} value={nt}>
                  {nt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="rfp-set-aside"
              className="block text-xs font-semibold text-[#3f2d22]"
            >
              Set-Aside
            </label>
            <select
              id="rfp-set-aside"
              value={filters.setAside}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  setAside: e.target.value,
                  page: 1,
                }))
              }
              className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
            >
              <option value="">All Set-Asides</option>
              <option value={UNRESTRICTED_SET_ASIDE_VALUE}>
                Unrestricted / No Set-Aside
              </option>
              {facetOptions.setAsides.map((sa) => (
                <option key={sa} value={sa}>
                  {sa}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="rfp-status"
              className="block text-xs font-semibold text-[#3f2d22]"
            >
              Status
            </label>
            <select
              id="rfp-status"
              value={filters.status}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  status: e.target.value,
                  page: 1,
                }))
              }
              className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
            >
              <option value="open">Open Solicitations Only</option>
              <option value="closed">Closed Notices Only</option>
              <option value="all">All Statuses</option>
            </select>
          </div>
        </div>

        {/* Summary & Reset Row */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-[#f0e7da] pt-3">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#5c371d]">
            <ShieldCheckIcon size={14} className="shrink-0" />
            <span>
              {pagination.total.toLocaleString("en-US")} matching federal{" "}
              {pagination.total === 1 ? "solicitation" : "solicitations"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-full border border-[#cbb8a0] bg-[#faf6f0] px-3 py-1 text-xs font-semibold text-[#5c371d] transition-colors hover:border-[#b3743c] hover:bg-[#f3ece2]"
              >
                Reset Filters
              </button>
            )}
            <Link
              href="/dashboard/readiness"
              className="rounded-full border border-[#d6c5af] bg-[#ffffff] px-3 py-1 text-xs font-semibold text-[#3f2d22] transition-colors hover:border-[#b3743c] hover:text-[#5c371d]"
            >
              Check SAM.gov UEI Readiness →
            </Link>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-950">
          {errorMsg}
        </div>
      )}

      {/* Results Grid / Loading / Empty State */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-72 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff]"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-8 text-center">
          <p className="text-base font-semibold text-[#1f140e]">
            No federal RFPs matched those filters
          </p>
          <p className="mt-1 text-sm text-[#594436]">
            Try broadening your keyword search, switching state/industry filters,
            or viewing all statuses.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 inline-flex items-center justify-center rounded-full bg-[#5c371d] px-4 py-2 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#462915]"
            >
              Reset All Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <RfpCard key={item.id} item={item} />
          ))}
        </div>
      )}

      {/* Crawlable + Client Scroll-to-Top Pagination */}
      <CrawlablePaginationBar
        pagination={pagination}
        basePath="/rfps"
        queryParams={queryParamsForPagination}
        ariaLabel="Federal RFPs pagination"
        onPageSelect={(targetPage) => {
          setFilters((prev) => ({ ...prev, page: targetPage }));
          scrollToPageTop();
        }}
      />
      {pagination.total > pagination.totalPages * pagination.limit && (
        <p className="text-center text-xs text-[#594436]">
          Showing the first{" "}
          {(pagination.totalPages * pagination.limit).toLocaleString("en-US")}{" "}
          sorted matches out of {pagination.total.toLocaleString("en-US")}. Use
          State, Industry, Set-Aside, or Keyword search to narrow further.
        </p>
      )}
    </section>
  );
}
