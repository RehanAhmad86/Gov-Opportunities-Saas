"use client";

import { useEffect, useRef, useState } from "react";
import {
  AccessGateHydrator,
  useAccessGate,
} from "@/components/auth/AccessGateContext";
import BlurredMoreResultsGrid from "@/components/auth/BlurredMoreResultsGrid";
import LockedSearchAndFilterBar from "@/components/auth/LockedSearchAndFilterBar";
import OpportunityCard from "@/components/opportunities/OpportunityCard";
import {
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  SearchIcon,
} from "@/components/ui/Icons";
import { CATEGORY_REGISTRY } from "@/config/categories/category-registry";
import { scrollToPageTop } from "@/lib/ui/scroll";
import type { SearchTrialStatusDTO } from "@/lib/auth/search-gate";
import {
  formatCompactUsd,
  formatIsoDate,
  isSafeHttpUrl,
} from "@/lib/formatting/display";
import type {
  AlnFundingDTO,
  OpportunityListItemDTO,
  PaginationMeta,
  PolicyAlertDTO,
} from "@/types/cat01-discovery";

interface AlertsWorkspaceProps {
  initialDeadlines: OpportunityListItemDTO[];
  initialAlerts: PolicyAlertDTO[];
  initialPagination: PaginationMeta;
  agencies: string[];
  categories: string[];
  topAlnFunding: AlnFundingDTO[];
  totalAlnUsd: number;
  totalAlnRows: number;
  initialLockedPreview?: boolean;
  initialIsGuest?: boolean;
  initialSearchTrial?: SearchTrialStatusDTO;
  initialSearchBlocked?: boolean;
}

export default function AlertsWorkspace({
  initialDeadlines,
  initialAlerts,
  initialPagination,
  agencies,
  categories,
  topAlnFunding,
  totalAlnUsd,
  totalAlnRows,
  initialLockedPreview = false,
  initialIsGuest = true,
  initialSearchTrial,
  initialSearchBlocked = false,
}: AlertsWorkspaceProps) {
  const { syncAccessState, openUnlockModal } = useAccessGate();
  const [lockedPreview, setLockedPreview] = useState(initialLockedPreview);
  const [tab, setTab] = useState<"deadlines" | "notices" | "funding">("deadlines");
  const [deadlines, setDeadlines] = useState(initialDeadlines);
  const [alerts, setAlerts] = useState(initialAlerts);
  const [pagination, setPagination] = useState(initialPagination);
  const [alns, setAlns] = useState(topAlnFunding);
  const [catFilter, setCatFilter] = useState("");
  const [agencyFilter, setAgencyFilter] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);

  const isFirst = useRef(true);
  const categoryNameMap = new Map(
    CATEGORY_REGISTRY.map((c) => [c.code, c.title])
  );

  useEffect(() => {
    if (lockedPreview) return;
    const t = setTimeout(() => {
      setQ((prev) => {
        if (prev === searchInput) return prev;
        setPage(1);
        return searchInput;
      });
    }, 280);
    return () => clearTimeout(t);
  }, [searchInput, lockedPreview]);

  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false;
      return;
    }
    const ctrl = new AbortController();
    const qs = new URLSearchParams();
    if (catFilter) qs.set("category", catFilter);
    if (agencyFilter) qs.set("agencySlug", agencyFilter);
    if (q) qs.set("q", q);
    qs.set("page", String(page));
    qs.set("limit", "12");

    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`/api/alerts/overview?${qs.toString()}`, {
          signal: ctrl.signal,
        });
        const json = (await res.json()) as {
          ok: boolean;
          code?: string;
          error?: string;
          upcomingDeadlines?: OpportunityListItemDTO[];
          alerts?: PolicyAlertDTO[];
          pagination?: PaginationMeta;
          topAlnFunding?: AlnFundingDTO[];
          isLockedPreview?: boolean;
          searchTrial?: SearchTrialStatusDTO;
        };
        if (json.searchTrial) {
          syncAccessState({ searchTrial: json.searchTrial });
        }
        if (res.status === 403 && json.code === "SEARCH_TRIAL_USED") {
          openUnlockModal({
            headline: "Your 1 free trial search has been used",
            subline:
              json.error ||
              "Unlock unlimited deadline and policy notice searches.",
          });
          return;
        }
        if (res.ok && json.ok) {
          if (json.upcomingDeadlines) setDeadlines(json.upcomingDeadlines);
          if (json.alerts) setAlerts(json.alerts);
          if (json.pagination) setPagination(json.pagination);
          if (json.topAlnFunding) setAlns(json.topAlnFunding);
          if (typeof json.isLockedPreview === "boolean") {
            setLockedPreview(json.isLockedPreview);
          }
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }

    void load();
    return () => ctrl.abort();
  }, [catFilter, agencyFilter, q, page, openUnlockModal, syncAccessState]);

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 px-4 py-7 sm:px-6 lg:px-8">
      <AccessGateHydrator
        isPaid={!initialLockedPreview}
        isGuest={initialIsGuest}
        searchTrial={initialSearchTrial}
        searchBlocked={initialSearchBlocked}
      />
      {/* Tab Selector */}
      <div
        role="tablist"
        aria-label="Alerts and deadlines views"
        className="flex flex-wrap gap-2 rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "deadlines"}
          onClick={() => setTab("deadlines")}
          className={`flex-1 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors sm:flex-none sm:text-sm ${
            tab === "deadlines"
              ? "bg-[#231710] text-[#fbf7f2]"
              : "text-[#594436] hover:bg-[#faf6f0]"
          }`}
        >
          Upcoming Deadlines ({deadlines.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "notices"}
          onClick={() => setTab("notices")}
          className={`flex-1 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors sm:flex-none sm:text-sm ${
            tab === "notices"
              ? "bg-[#231710] text-[#fbf7f2]"
              : "text-[#594436] hover:bg-[#faf6f0]"
          }`}
        >
          Federal Register Notices ({pagination.total})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "funding"}
          onClick={() => setTab("funding")}
          className={`flex-1 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors sm:flex-none sm:text-sm ${
            tab === "funding"
              ? "bg-[#231710] text-[#fbf7f2]"
              : "text-[#594436] hover:bg-[#faf6f0]"
          }`}
        >
          FY26 Obligations ({formatCompactUsd(totalAlnUsd)})
        </button>
      </div>

      {/* Shared Filters */}
      {lockedPreview ? (
        <LockedSearchAndFilterBar
          searchInput={searchInput}
          onSearchInputChange={setSearchInput}
          onSubmitSearch={() => {
            setPage(1);
            setQ(searchInput.trim());
          }}
          loading={loading}
          placeholder="Try 1 free search across upcoming deadlines and Federal notices..."
          lockedFilterChips={["Category Domain", "Federal Agency", "Full Notice Links"]}
          totalCount={pagination.total}
          shownCount={alerts.length}
        />
      ) : (
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="relative">
            <SearchIcon
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#764827]"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search Federal Register policy alerts…"
              className="h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] pl-9 pr-3 text-sm text-[#1f140e]"
            />
          </div>

          <select
            value={catFilter}
            onChange={(e) => {
              setCatFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-3 text-sm text-[#1f140e]"
          >
            <option value="">All Domains</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {categoryNameMap.get(c) ?? `Domain ${c}`}
              </option>
            ))}
          </select>

          <select
            value={agencyFilter}
            onChange={(e) => {
              setAgencyFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-3 text-sm text-[#1f140e]"
          >
            <option value="">All Federal Agencies ({agencies.length})</option>
            {agencies.map((ag) => (
              <option key={ag} value={ag}>
                {ag}
              </option>
            ))}
          </select>
        </div>
        </div>
      )}

      {tab === "deadlines" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {deadlines.map((item) => (
              <OpportunityCard key={item.id} item={item} />
            ))}
          </div>
          {lockedPreview && (
            <BlurredMoreResultsGrid
              hiddenCount={Math.max(12, pagination.total - deadlines.length)}
              resourceLabel="upcoming deadlines & official links"
            />
          )}
        </div>
      )}

      {tab === "notices" && (
        <div className="space-y-3">
          {loading ? (
            <div className="h-48 animate-pulse rounded-2xl bg-[#ffffff]" />
          ) : (
            alerts.map((a) => {
              const safeUrl = isSafeHttpUrl(a.htmlUrl) ? a.htmlUrl : null;
              return (
                <article
                  key={a.id}
                  className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#764827]">
                    <span className="font-mono font-semibold">
                      {a.agencySlug} ·{" "}
                      {categoryNameMap.get(a.primaryCategory) ?? "Federal"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarIcon size={12} />
                      {formatIsoDate(a.publicationDate)} · Doc {a.documentNumber}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-base font-semibold text-[#1f140e]">
                    {a.title}
                  </h3>
                  {a.abstractText && (
                    <p className="mt-1.5 text-sm leading-relaxed text-[#594436]">
                      {a.abstractText}
                    </p>
                  )}
                  {safeUrl && (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#5c371d] hover:underline"
                    >
                      <span>Read Official Federal Register Notice</span>
                      <ExternalLinkIcon size={12} />
                    </a>
                  )}
                </article>
              );
            })
          )}

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] px-4 py-3 text-sm">
              <span className="text-xs text-[#594436]">
                Page <strong>{pagination.page}</strong> of{" "}
                <strong>{pagination.totalPages}</strong>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => {
                    setPage((p) => Math.max(1, p - 1));
                    scrollToPageTop();
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-3 py-1.5 text-xs font-semibold text-[#3f2d22] disabled:opacity-40"
                >
                  <ChevronLeftIcon size={13} />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={!pagination.hasNextPage}
                  onClick={() => {
                    setPage((p) => p + 1);
                    scrollToPageTop();
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-3 py-1.5 text-xs font-semibold text-[#3f2d22] disabled:opacity-40"
                >
                  Next
                  <ChevronRightIcon size={13} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "funding" && (
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0e7da] pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
                USAspending FY26 Federal Assistance Obligations
              </p>
              <h2 className="mt-1 text-lg font-semibold text-[#1f140e]">
                Top Funded Federal Assistance Listing Numbers ({totalAlnRows} ALNs Tracked)
              </h2>
            </div>
            <span className="rounded-xl bg-[#231710] px-4 py-2 font-mono text-sm font-bold text-[#fbf7f2]">
              {formatCompactUsd(totalAlnUsd)} Total
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {alns.map((row) => (
              <div
                key={row.id}
                className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-3.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-semibold text-[#764827]">
                    ALN {row.aln} · {categoryNameMap.get(row.primaryCategory) ?? ""}
                  </span>
                  <span className="font-mono font-bold text-[#1f140e]">
                    {formatCompactUsd(row.obligatedAmountUsd)}
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-[#3f2d22]">
                  {row.programName}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
