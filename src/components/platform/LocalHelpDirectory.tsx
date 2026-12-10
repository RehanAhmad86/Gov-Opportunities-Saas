"use client";

import { useEffect, useRef, useState } from "react";
import {
  AccessGateHydrator,
  useAccessGate,
} from "@/components/auth/AccessGateContext";
import BlurredMoreResultsGrid from "@/components/auth/BlurredMoreResultsGrid";
import GuestPreviewBanner from "@/components/auth/GuestPreviewBanner";
import LockedSearchAndFilterBar from "@/components/auth/LockedSearchAndFilterBar";
import UnlockTriggerButton from "@/components/auth/UnlockTriggerButton";
import {
  BuildingIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  MapPinIcon,
  SearchIcon,
} from "@/components/ui/Icons";
import { CATEGORY_REGISTRY } from "@/config/categories/category-registry";
import { scrollToPageTop } from "@/lib/ui/scroll";
import { getUsStateName } from "@/config/geography/us-states";
import type { SearchTrialStatusDTO } from "@/lib/auth/search-gate";
import { getSafeHostname, isSafeHttpUrl } from "@/lib/formatting/display";
import type { PaginationMeta, ServiceProviderDTO } from "@/types/cat01-discovery";

interface LocalHelpDirectoryProps {
  initialItems: ServiceProviderDTO[];
  initialPagination: PaginationMeta;
  initialFacets: {
    states: string[];
    categories: string[];
    nonprofitCount: number;
    governmentCount: number;
  };
  initialCategory?: string;
  initialGuestLimited?: boolean;
  initialIsGuest?: boolean;
  initialSearchTrial?: SearchTrialStatusDTO;
  initialSearchBlocked?: boolean;
}

export default function LocalHelpDirectory({
  initialItems,
  initialPagination,
  initialFacets,
  initialCategory = "",
  initialGuestLimited = false,
  initialIsGuest = true,
  initialSearchTrial,
  initialSearchBlocked = false,
}: LocalHelpDirectoryProps) {
  const { syncAccessState, openUnlockModal } = useAccessGate();
  const [items, setItems] = useState(initialItems);
  const [pagination, setPagination] = useState(initialPagination);
  const [guestLimited, setGuestLimited] = useState(initialGuestLimited);
  const [stateFilter, setStateFilter] = useState("");
  const [catFilter, setCatFilter] = useState(initialCategory);
  const [sourceClass, setSourceClass] = useState<"" | "government" | "nonprofit_community">("");
  const [openOnly, setOpenOnly] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);

  const isFirst = useRef(true);
  const categoryNameMap = new Map(
    CATEGORY_REGISTRY.map((c) => [c.code, c.title])
  );

  useEffect(() => {
    if (guestLimited) return;
    const t = setTimeout(() => {
      setQ((prev) => {
        if (prev === searchInput) return prev;
        setPage(1);
        return searchInput;
      });
    }, 280);
    return () => clearTimeout(t);
  }, [searchInput, guestLimited]);

  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false;
      return;
    }

    const ctrl = new AbortController();
    const qs = new URLSearchParams();
    if (stateFilter) qs.set("state", stateFilter);
    if (catFilter) qs.set("category", catFilter);
    if (sourceClass) qs.set("sourceClassification", sourceClass);
    if (openOnly) qs.set("openOnly", "true");
    if (q) qs.set("q", q);
    qs.set("page", String(page));
    qs.set("limit", "18");

    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`/api/local-help?${qs.toString()}`, {
          signal: ctrl.signal,
        });
        const json = (await res.json()) as {
          ok: boolean;
          code?: string;
          error?: string;
          items?: ServiceProviderDTO[];
          pagination?: PaginationMeta;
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
              "Unlock unlimited local office lookups and full state filters.",
          });
          return;
        }
        if (res.ok && json.ok && json.items && json.pagination) {
          setItems(json.items);
          setPagination(json.pagination);
          setGuestLimited(
            Boolean(json.isLockedPreview ?? json.pagination.isLockedPreview)
          );
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }

    void load();
    return () => ctrl.abort();
  }, [stateFilter, catFilter, sourceClass, openOnly, q, page, openUnlockModal, syncAccessState]);

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 px-4 py-7 sm:px-6 lg:px-8">
      <AccessGateHydrator
        isPaid={!initialGuestLimited}
        isGuest={initialIsGuest}
        searchTrial={initialSearchTrial}
        searchBlocked={initialSearchBlocked}
      />

      {guestLimited ? (
        <LockedSearchAndFilterBar
          searchInput={searchInput}
          onSearchInputChange={setSearchInput}
          onSubmitSearch={() => {
            setPage(1);
            setQ(searchInput.trim());
          }}
          loading={loading}
          placeholder="Try 1 free search for local offices by city or state..."
          lockedFilterChips={["State", "Category", "Gov vs Nonprofit", "Open Intake Only"]}
          totalCount={pagination.total}
          shownCount={items.length}
        />
      ) : (
        <div className="rounded-2xl border border-[#d6c5af] bg-[#ffffff] p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <label htmlFor="lh-q" className="sr-only">
              Search local offices by city, county, ZIP, or office name
            </label>
            <SearchIcon
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#764827]"
            />
            <input
              id="lh-q"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="City, ZIP, PHA, Legal Aid, 211, AAA…"
              className="h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] pl-9 pr-3 text-sm text-[#1f140e]"
            />
          </div>

          <select
            aria-label="Filter by state"
            value={stateFilter}
            onChange={(e) => {
              setStateFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-3 text-sm text-[#1f140e]"
          >
            <option value="">All States ({initialFacets.states.length})</option>
            {initialFacets.states.map((st) => (
              <option key={st} value={st}>
                {st} — {getUsStateName(st)}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by category"
            value={catFilter}
            onChange={(e) => {
              setCatFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-3 text-sm text-[#1f140e]"
          >
            <option value="">All Aid Domains</option>
            {initialFacets.categories.map((c) => (
              <option key={c} value={c}>
                {categoryNameMap.get(c) ?? `Domain ${c}`}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by organization type"
            value={sourceClass}
            onChange={(e) => {
              setSourceClass(e.target.value as typeof sourceClass);
              setPage(1);
            }}
            className="h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-3 text-sm text-[#1f140e]"
          >
            <option value="">
              All Sources ({initialFacets.governmentCount} Gov ·{" "}
              {initialFacets.nonprofitCount} Nonprofit)
            </option>
            <option value="government">Official Government Agencies Only</option>
            <option value="nonprofit_community">
              Nonprofit / Community (211 &amp; Legal Aid)
            </option>
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#f0e7da] pt-3 text-xs text-[#594436]">
          <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-[#3f2d22]">
            <input
              type="checkbox"
              checked={openOnly}
              onChange={(e) => {
                setOpenOnly(e.target.checked);
                setPage(1);
              }}
            />
            <span>Hide Waitlist-Closed / Closed Offices</span>
          </label>
          <span>
            Showing <strong>{items.length}</strong> of{" "}
            <strong>{pagination.total}</strong> local offices
          </span>
        </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff]"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => {
            const safeUrl = isSafeHttpUrl(p.officialUrl) ? p.officialUrl : null;
            const isNonprofit = p.sourceClassification === "nonprofit_community";
            return (
              <article
                key={p.id}
                className="flex h-full min-w-0 flex-col justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#f3ece2] px-2 py-0.5 text-[11px] font-semibold text-[#5c371d]">
                      <BuildingIcon size={12} />
                      {categoryNameMap.get(p.primaryCategory) ?? "Local Office"}
                    </span>
                    <span className="rounded-md border border-[#e4d8c8] bg-[#faf6f0] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#3f2d22]">
                      {p.geography.state}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {isNonprofit ? (
                      <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                        Nonprofit / Community
                      </span>
                    ) : (
                      <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-900">
                        Official Government
                      </span>
                    )}
                    {p.status === "waitlist_closed" && (
                      <span className="rounded bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-900">
                        Waitlist Closed
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2 text-base font-semibold leading-snug text-[#1f140e]">
                    {p.name}
                  </h3>

                  {p.isLockedPreview ? (
                    <div className="mt-3 space-y-2 border-t border-[#f0e7da] pt-3">
                      <p
                        aria-hidden="true"
                        className="select-none text-xs text-[#594436] blur-[4px] opacity-70 pointer-events-none"
                      >
                        124 Main St, Suite 200 · (555) 014-8200
                      </p>
                      <UnlockTriggerButton
                        label="Unlock Address & Website"
                        headline={`Unlock local office details for ${p.name}`}
                        compact
                        fullWidth
                      />
                    </div>
                  ) : (
                    (p.geography.address || p.geography.city || p.geography.zip) && (
                      <p className="mt-1.5 flex items-start gap-1.5 text-xs text-[#594436]">
                        <MapPinIcon size={13} className="mt-0.5 shrink-0 text-[#764827]" />
                        <span>
                          {[
                          p.geography.address,
                          p.geography.city,
                          p.geography.state,
                          p.geography.zip,
                        ]
                          .filter(Boolean)
                          .join(", ")}
                      </span>
                    </p>
                  ))}

                  {p.notes && (
                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#594436]">
                      {p.notes}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#e4d8c8] pt-3 text-xs">
                  {p.phone ? (
                    <span className="font-mono font-semibold text-[#3f2d22]">
                      {p.phone}
                    </span>
                  ) : (
                    <span className="text-[#764827]">{getSafeHostname(p.officialUrl)}</span>
                  )}
                  {safeUrl && (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#5c371d] hover:underline"
                    >
                      <span>Visit Official Site</span>
                      <ExternalLinkIcon size={12} />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {guestLimited && !loading ? (
        <>
          <BlurredMoreResultsGrid
            hiddenCount={Math.max(0, pagination.total - items.length)}
            resourceLabel="verified local offices & contacts"
          />
          <GuestPreviewBanner
            shownCount={items.length}
            totalMatched={pagination.total}
            resourceLabel="verified local offices"
            currentPath="/grants/local-help"
          />
        </>
      ) : null}

      {pagination.totalPages > 1 && !guestLimited && (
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
    </section>
  );
}
