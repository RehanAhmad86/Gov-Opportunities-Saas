"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import CrawlablePaginationBar from "@/components/categories/CrawlablePaginationBar";
import ResearchCard from "@/components/research/ResearchCard";
import { SearchIcon, ShieldCheckIcon } from "@/components/ui/Icons";
import { formatResearchRegionName } from "@/lib/research/format";
import type {
  ResearchFacetOptionsDTO,
  ResearchListResponseDTO,
  ResearchOpportunityItemDTO,
  ResearchQueryFilters,
  ResearchSortOption,
} from "@/lib/research/types";
import { scrollToPageTop } from "@/lib/ui/scroll";

interface ResearchWorkspaceProps {
  initialFilters: ResearchQueryFilters;
  initialItems: ResearchOpportunityItemDTO[];
  initialPagination: ResearchListResponseDTO["pagination"];
  initialFacetOptions: ResearchFacetOptionsDTO;
}

export default function ResearchWorkspace({
  initialFilters,
  initialItems,
  initialPagination,
  initialFacetOptions,
}: ResearchWorkspaceProps) {
  const [filters, setFilters] = useState<ResearchQueryFilters>(initialFilters);
  const [searchInput, setSearchInput] = useState(initialFilters.q);
  const [items, setItems] =
    useState<ResearchOpportunityItemDTO[]>(initialItems);
  const [pagination, setPagination] = useState(initialPagination);
  const [facetOptions, setFacetOptions] =
    useState<ResearchFacetOptionsDTO>(initialFacetOptions);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isFirstRender = useRef(true);
  const abortRef = useRef<AbortController | null>(null);

  const syncUrl = useCallback((f: ResearchQueryFilters) => {
    if (typeof window === "undefined") return;
    const qs = new URLSearchParams();
    if (f.q) qs.set("q", f.q);
    if (f.programTrack) qs.set("programTrack", f.programTrack);
    if (f.region) qs.set("region", f.region);
    if (f.applicantScope) qs.set("applicantScope", f.applicantScope);
    if (f.opportunityStatus && f.opportunityStatus !== "all_active") {
      qs.set("opportunityStatus", f.opportunityStatus);
    }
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
    }, 360);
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
    if (filters.programTrack) qs.set("programTrack", filters.programTrack);
    if (filters.region) qs.set("region", filters.region);
    if (filters.applicantScope) {
      qs.set("applicantScope", filters.applicantScope);
    }
    qs.set("opportunityStatus", filters.opportunityStatus);
    qs.set("sort", filters.sort);
    qs.set("page", String(filters.page));
    qs.set("limit", String(filters.limit));

    setLoading(true);
    setErrorMsg(null);

    fetch(`/api/research?${qs.toString()}`, { signal: ctrl.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as ResearchListResponseDTO;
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
        console.error("[ResearchWorkspace] Query failed:", err);
        setErrorMsg(
          timedOut
            ? "Request timed out. Try narrowing your filters by track, region, or keyword."
            : "Unable to refresh active research funding calls right now. Please try again."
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
      filters.programTrack ||
      filters.region ||
      filters.applicantScope ||
      filters.opportunityStatus !== "all_active"
  );

  const resetFilters = () => {
    setSearchInput("");
    setFilters((prev) => ({
      ...prev,
      q: "",
      programTrack: "",
      region: "",
      applicantScope: "",
      opportunityStatus: "all_active",
      sort: "deadline_asc",
      page: 1,
    }));
  };

  const queryParamsForPagination = useMemo(() => {
    const out: Record<string, string | undefined> = {};
    if (filters.q) out.q = filters.q;
    if (filters.programTrack) out.programTrack = filters.programTrack;
    if (filters.region) out.region = filters.region;
    if (filters.applicantScope) out.applicantScope = filters.applicantScope;
    if (filters.opportunityStatus !== "all_active") {
      out.opportunityStatus = filters.opportunityStatus;
    }
    if (filters.sort && filters.sort !== "deadline_asc") out.sort = filters.sort;
    return out;
  }, [filters]);

  return (
    <section className="space-y-5">
      {/* Search + Filters + Sort Panel */}
      <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4 shadow-sm sm:p-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setFilters((prev) => ({ ...prev, q: searchInput.trim(), page: 1 }));
          }}
          className="grid grid-cols-1 gap-3 md:grid-cols-12"
        >
          <div className="md:col-span-8">
            <label
              htmlFor="research-search-q"
              className="block text-xs font-semibold text-[#3f2d22]"
            >
              Keyword Search (Topic, Fellowship, Funder, or Call ID)
            </label>
            <div className="relative mt-1 flex items-center gap-2">
              <div className="relative flex-1">
                <SearchIcon
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#764827]"
                />
                <input
                  id="research-search-q"
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="e.g. PhD Fellowship, Cancer Biology, Quantum, AI, Horizon, Postdoctoral..."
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
              htmlFor="research-sort"
              className="block text-xs font-semibold text-[#3f2d22]"
            >
              Sort By
            </label>
            <select
              id="research-sort"
              value={filters.sort}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  sort: e.target.value as ResearchSortOption,
                  page: 1,
                }))
              }
              className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-3 text-sm text-[#1f140e]"
            >
              <option value="deadline_asc">Soonest Deadline</option>
              <option value="newest_desc">Most Recently Opened</option>
            </select>
          </div>
        </form>

        {/* 4 Facet Dropdowns */}
        <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor="research-track"
              className="block text-xs font-semibold text-[#3f2d22]"
            >
              Program Track
            </label>
            <select
              id="research-track"
              value={filters.programTrack}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  programTrack: e.target.value,
                  page: 1,
                }))
              }
              className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
            >
              <option value="">All Program Tracks</option>
              {facetOptions.programTracks.map((track) => (
                <option key={track} value={track}>
                  {track}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="research-region"
              className="block text-xs font-semibold text-[#3f2d22]"
            >
              Region
            </label>
            <select
              id="research-region"
              value={filters.region}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  region: e.target.value,
                  page: 1,
                }))
              }
              className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
            >
              <option value="">All Regions (US · EU · UK)</option>
              {facetOptions.regions.map((region) => (
                <option key={region} value={region}>
                  {formatResearchRegionName(region)} ({region})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="research-scope"
              className="block text-xs font-semibold text-[#3f2d22]"
            >
              Applicant Type
            </label>
            <select
              id="research-scope"
              value={filters.applicantScope}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  applicantScope: e.target.value,
                  page: 1,
                }))
              }
              className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
            >
              <option value="">All Applicant Types</option>
              {facetOptions.applicantScopes.map((scope) => (
                <option key={scope} value={scope}>
                  {scope}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="research-status"
              className="block text-xs font-semibold text-[#3f2d22]"
            >
              Call Status
            </label>
            <select
              id="research-status"
              value={filters.opportunityStatus}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  opportunityStatus: e.target.value as
                    | "all_active"
                    | "open"
                    | "forecasted",
                  page: 1,
                }))
              }
              className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
            >
              <option value="all_active">All Active (Open + Forthcoming)</option>
              <option value="open">Open for Submissions Only</option>
              <option value="forecasted">Forthcoming Calls Only</option>
            </select>
          </div>
        </div>

        {/* Summary & Reset Row */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-[#f0e7da] pt-3">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#5c371d]">
            <ShieldCheckIcon size={14} className="shrink-0" />
            <span>
              {pagination.total.toLocaleString("en-US")} active{" "}
              {pagination.total === 1 ? "funding call" : "funding calls"}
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
              href="/grants/readiness"
              className="rounded-full border border-[#d6c5af] bg-[#ffffff] px-3 py-1 text-xs font-semibold text-[#3f2d22] transition-colors hover:border-[#b3743c] hover:text-[#5c371d]"
            >
              Check Document Readiness →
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
            No active research calls matched those filters
          </p>
          <p className="mt-1 text-sm text-[#594436]">
            Try broadening your keyword search or clearing region and program
            track filters.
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
            <ResearchCard key={item.id} item={item} />
          ))}
        </div>
      )}

      {/* Crawlable + Scroll-to-Top Pagination */}
      <CrawlablePaginationBar
        pagination={pagination}
        basePath="/research"
        queryParams={queryParamsForPagination}
        ariaLabel="Active research funding calls pagination"
        onPageSelect={(targetPage) => {
          setFilters((prev) => ({ ...prev, page: targetPage }));
          scrollToPageTop();
        }}
      />
      {pagination.total > pagination.totalPages * pagination.limit && (
        <p className="text-center text-xs text-[#594436]">
          Showing the first{" "}
          {(pagination.totalPages * pagination.limit).toLocaleString("en-US")}{" "}
          active matches out of {pagination.total.toLocaleString("en-US")}.
          Use Program Track, Region, Applicant Type, or Keyword search to narrow
          further.
        </p>
      )}
    </section>
  );
}
