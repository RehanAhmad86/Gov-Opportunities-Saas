"use client";

import { useEffect, useRef, useState } from "react";
import {
  BuildingIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  MapPinIcon,
  SearchIcon,
} from "@/components/ui/Icons";
import { CAT15_PROVIDER_TYPE_LABELS } from "@/config/categories/cat15-meta";
import { getUsStateName } from "@/config/geography/us-states";
import { getSafeHostname, isSafeHttpUrl } from "@/lib/formatting/display";
import type { PaginationMeta, ServiceProviderDTO } from "@/types/cat01-discovery";
import { scrollToPageTop } from "@/lib/ui/scroll";

interface Cat15ProvidersDirectoryProps {
  initialItems: ServiceProviderDTO[];
  initialPagination: PaginationMeta;
  initialFacets: { states: string[]; providerTypes: string[] };
}

export default function Cat15ProvidersDirectory({
  initialItems,
  initialPagination,
  initialFacets,
}: Cat15ProvidersDirectoryProps) {
  const [items, setItems] = useState<ServiceProviderDTO[]>(initialItems);
  const [pagination, setPagination] = useState<PaginationMeta>(initialPagination);
  const [stateFilter, setStateFilter] = useState<string>("");
  const [typeFilter, setTypeFilter] = useState<string>("");
  const [searchInput, setSearchInput] = useState<string>("");
  const [q, setQ] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isFirst = useRef(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQ((prev) => {
        if (prev === searchInput) return prev;
        setPage(1);
        return searchInput;
      });
    }, 280);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false;
      return;
    }

    const controller = new AbortController();
    const params = new URLSearchParams();
    if (stateFilter) params.set("state", stateFilter);
    if (typeFilter) params.set("providerType", typeFilter);
    if (q) params.set("q", q);
    params.set("page", String(page));
    params.set("limit", "18");

    async function load() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch(`/api/cat-15/providers?${params.toString()}`, {
          signal: controller.signal,
        });
        const data = (await res.json()) as {
          ok: boolean;
          items?: ServiceProviderDTO[];
          pagination?: PaginationMeta;
          error?: string;
        };
        if (!res.ok || !data.ok || !data.items || !data.pagination) {
          throw new Error(data.error ?? "Failed to load aging & home health providers.");
        }
        setItems(data.items);
        setPagination(data.pagination);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Could not load aging & Medicare home health providers."
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [stateFilter, typeFilter, q, page]);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <label htmlFor="cat15-prov-q" className="sr-only">
              Search aging agencies, home health providers, or cities
            </label>
            <SearchIcon
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#764827]"
            />
            <input
              id="cat15-prov-q"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search Area Agencies on Aging, CMS Home Health, or pension clinics…"
              className="h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] pl-9 pr-3 text-sm text-[#1f140e] placeholder:text-[#764827]/70 focus:border-[#5c371d] focus:bg-[#ffffff] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="cat15-prov-state" className="sr-only">
              Filter by state
            </label>
            <select
              id="cat15-prov-state"
              value={stateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                setPage(1);
              }}
              className="h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-3 text-sm text-[#1f140e] focus:border-[#5c371d] focus:bg-[#ffffff] focus:outline-none"
            >
              <option value="">All States ({initialFacets.states.length})</option>
              {initialFacets.states.map((st) => (
                <option key={st} value={st}>
                  {getUsStateName(st)} ({st})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="cat15-prov-type" className="sr-only">
              Filter by agency type
            </label>
            <select
              id="cat15-prov-type"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
              className="h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-3 text-sm text-[#1f140e] focus:border-[#5c371d] focus:bg-[#ffffff] focus:outline-none"
            >
              <option value="">All Senior Provider Types</option>
              {initialFacets.providerTypes.map((pt) => (
                <option key={pt} value={pt}>
                  {CAT15_PROVIDER_TYPE_LABELS[pt] ?? pt}
                </option>
              ))}
            </select>
          </div>
        </div>

        <p className="mt-3 text-xs text-[#594436]">
          Showing <span className="font-semibold text-[#1f140e]">{items.length}</span> of{" "}
          <span className="font-semibold text-[#1f140e]">{pagination.total}</span>{" "}
          verified State Units on Aging, Eldercare Locator hubs, ACL Regional Pension Counseling projects, and CMS Home Health Agencies.
        </p>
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
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-48 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff]"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-8 text-center">
          <p className="text-base font-semibold text-[#1f140e]">
            No aging agencies or Medicare home health providers matched these filters
          </p>
          <p className="mt-1 text-sm text-[#594436]">
            Clear your state or type selection, or call Eldercare Locator directly at{" "}
            <span className="font-semibold text-[#5c371d]">1-800-677-1116</span>.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => {
            const safeUrl = isSafeHttpUrl(p.officialUrl) ? p.officialUrl : null;
            return (
              <article
                key={p.id}
                className="flex h-full min-w-0 flex-col justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#f3ece2] px-2 py-0.5 text-[11px] font-semibold text-[#5c371d]">
                      <BuildingIcon size={12} />
                      {CAT15_PROVIDER_TYPE_LABELS[p.providerType] ?? p.providerType}
                    </span>
                    <span className="shrink-0 rounded-md border border-[#e4d8c8] bg-[#faf6f0] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#3f2d22]">
                      {p.geography.state}
                    </span>
                  </div>

                  <h3 className="mt-2.5 text-base font-semibold leading-snug text-[#1f140e]">
                    {p.name}
                  </h3>

                  {(p.geography.address || p.geography.city || p.geography.zip) && (
                    <p className="mt-1.5 flex items-start gap-1.5 text-xs text-[#594436]">
                      <MapPinIcon size={13} className="mt-0.5 shrink-0 text-[#764827]" />
                      <span>
                        {[p.geography.address, p.geography.city, p.geography.state, p.geography.zip]
                          .filter(Boolean)
                          .join(", ")}
                      </span>
                    </p>
                  )}

                  {p.notes && (
                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#594436]">
                      {p.notes}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#f0e7da] pt-3">
                  {p.phone ? (
                    <a
                      href={`tel:${p.phone}`}
                      className="font-mono text-xs font-semibold text-[#5c371d] hover:underline"
                    >
                      {p.phone}
                    </a>
                  ) : (
                    <span className="text-xs text-[#764827]">Official Portal</span>
                  )}

                  {safeUrl && (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#5c371d] hover:underline"
                    >
                      <span>{getSafeHostname(safeUrl) ?? "Visit"}</span>
                      <ExternalLinkIcon size={12} />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] px-4 py-3 text-xs">
          <button
            type="button"
            disabled={!pagination.hasPrevPage || loading}
            onClick={() => {
              setPage((p) => Math.max(1, p - 1));
              scrollToPageTop();
            }}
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
            onClick={() => {
              setPage((p) => p + 1);
              scrollToPageTop();
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-[#d6c5af] px-3 py-1.5 font-semibold text-[#3f2d22] disabled:opacity-40"
          >
            Next <ChevronRightIcon size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
