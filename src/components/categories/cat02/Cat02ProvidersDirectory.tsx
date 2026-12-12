"use client";

import { useEffect, useRef, useState } from "react";
import {
  BuildingIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  MapPinIcon,
  PhoneIcon,
  SearchIcon,
} from "@/components/ui/Icons";
import { getUsStateName } from "@/config/geography/us-states";
import { getSafeHostname, isSafeHttpUrl } from "@/lib/formatting/display";
import type { PaginationMeta, ServiceProviderDTO } from "@/types/cat01-discovery";
import { scrollToPageTop } from "@/lib/ui/scroll";

interface Cat02ProvidersDirectoryProps {
  initialItems: ServiceProviderDTO[];
  initialPagination: PaginationMeta;
  initialFacets: { states: string[]; providerTypes: string[] };
}

export default function Cat02ProvidersDirectory({
  initialItems,
  initialPagination,
  initialFacets,
}: Cat02ProvidersDirectoryProps) {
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
        const res = await fetch(`/api/cat-02/providers?${params.toString()}`, {
          signal: controller.signal,
        });
        const data = (await res.json()) as {
          ok: boolean;
          items?: ServiceProviderDTO[];
          pagination?: PaginationMeta;
          error?: string;
        };
        if (!res.ok || !data.ok || !data.items || !data.pagination) {
          throw new Error(data.error ?? "Failed to load local housing providers.");
        }
        setItems(data.items);
        setPagination(data.pagination);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setErrorMsg(err instanceof Error ? err.message : "Could not load providers.");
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
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f0e7da] pb-3">
          <div>
            <h2 className="text-lg font-semibold text-[#1f140e]">
              PHAs, HUD Counseling Agencies &amp; Assisted Properties
            </h2>
            <p className="mt-0.5 text-xs text-[#594436]">
              Synced live from HUD Open Data ArcGIS FeatureServers (Public Housing
              Authorities, HUD Housing Counselors, Section 202 Elderly Properties, &amp;
              USDA Rural Rental Assets). Always verify local waitlist status directly.
            </p>
          </div>
          <span className="rounded-full bg-[#f3ece2] px-3 py-1 text-xs font-semibold text-[#5c371d]">
            {pagination.total} verified locations
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="min-w-0 md:col-span-6">
            <label
              htmlFor="cat02-provider-q"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#764827]"
            >
              Search City, ZIP, Agency Name, or Services
            </label>
            <div className="relative mt-1.5">
              <SearchIcon
                size={16}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#764827]"
              />
              <input
                id="cat02-provider-q"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search Chicago, foreclosure, Section 8, 60612..."
                className="min-h-[42px] w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] pr-3 pl-9 text-sm text-[#1f140e] placeholder:text-[#7a6352] focus:border-[#5c371d] focus:bg-[#ffffff] focus:outline-none"
              />
            </div>
          </div>

          <div className="min-w-0 md:col-span-3">
            <label
              htmlFor="cat02-provider-state"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#764827]"
            >
              State Covered
            </label>
            <select
              id="cat02-provider-state"
              value={stateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                setPage(1);
              }}
              className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] px-3 text-sm text-[#1f140e] focus:border-[#5c371d] focus:bg-[#ffffff] focus:outline-none"
            >
              <option value="">All Covered States ({initialFacets.states.length})</option>
              {initialFacets.states.map((st) => (
                <option key={st} value={st}>
                  {getUsStateName(st)} ({st})
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0 md:col-span-3">
            <label
              htmlFor="cat02-provider-type"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#764827]"
            >
              Provider / Property Type
            </label>
            <select
              id="cat02-provider-type"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
              className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] px-3 text-sm text-[#1f140e] focus:border-[#5c371d] focus:bg-[#ffffff] focus:outline-none"
            >
              <option value="">All Provider Types</option>
              {initialFacets.providerTypes.map((pt) => (
                <option key={pt} value={pt}>
                  {pt}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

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
          <p className="text-base font-semibold text-[#1f140e]">
            No local housing entities matched your search
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchInput("");
              setQ("");
              setStateFilter("");
              setTypeFilter("");
              setPage(1);
            }}
            className="mt-4 rounded-full bg-[#5c371d] px-4 py-2 text-xs font-semibold text-[#ffffff]"
          >
            Reset Provider Filters
          </button>
        </div>
      ) : (
        <div
          className={`grid auto-rows-fr grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 transition-opacity ${
            loading ? "opacity-60" : "opacity-100"
          }`}
        >
          {items.map((p) => {
            const safeUrl = isSafeHttpUrl(p.officialUrl) ? p.officialUrl : null;
            const host = getSafeHostname(safeUrl);
            const locParts = [
              p.geography.city,
              p.geography.county && p.geography.county !== p.geography.city
                ? `${p.geography.county} County`
                : null,
              p.geography.state,
              p.geography.zip,
            ].filter(Boolean);

            return (
              <article
                key={p.id}
                className="flex h-full min-w-0 flex-col rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#f3ece2] px-2.5 py-0.5 text-[11px] font-semibold text-[#5c371d]">
                    <BuildingIcon size={12} className="shrink-0" />
                    <span className="truncate">{p.providerType}</span>
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      p.sourceClassification === "nonprofit_community"
                        ? "border border-cyan-200 bg-cyan-50 text-cyan-950"
                        : "border border-emerald-300 bg-emerald-50 text-emerald-900"
                    }`}
                  >
                    {p.sourceClassification === "nonprofit_community"
                      ? "HUD-Approved Nonprofit"
                      : "Official"}
                  </span>
                </div>

                <h3 className="mt-3 break-words text-base font-semibold leading-snug text-[#1f140e]">
                  {p.name}
                </h3>

                {(p.geography.address || locParts.length > 0) && (
                  <div className="mt-2 flex items-start gap-1.5 text-xs text-[#3f2d22]">
                    <MapPinIcon size={14} className="mt-0.5 shrink-0 text-[#764827]" />
                    <div className="min-w-0">
                      {p.geography.address && (
                        <p className="break-words font-medium">{p.geography.address}</p>
                      )}
                      {locParts.length > 0 && (
                        <p className="text-[#594436]">{locParts.join(", ")}</p>
                      )}
                    </div>
                  </div>
                )}

                {p.phone && (
                  <div className="mt-2">
                    <a
                      href={`tel:${p.phone.replace(/[^0-9+]/g, "")}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4c1aa] bg-[#faf6f0] px-2.5 py-1.5 font-mono text-xs font-semibold text-[#5c371d] hover:border-[#5c371d]"
                    >
                      <PhoneIcon size={13} className="shrink-0" />
                      <span>{p.phone}</span>
                    </a>
                  </div>
                )}

                {p.notes && (
                  <p className="mt-2.5 line-clamp-3 break-words text-xs leading-relaxed text-[#594436]">
                    {p.notes}
                  </p>
                )}

                <div className="mt-auto pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#f0e7da] pt-3">
                    <span className="font-mono text-[11px] text-[#594436]">
                      State: {p.geography.state}
                    </span>
                    {safeUrl && host && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-[#5c371d] px-3 py-1.5 text-xs font-semibold text-[#ffffff] hover:bg-[#462915]"
                      >
                        <span className="max-w-[9rem] truncate">{host}</span>
                        <ExternalLinkIcon size={12} className="shrink-0" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <nav
          aria-label="Housing Providers Pagination"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e4d8c8] bg-[#ffffff] px-4 py-3"
        >
          <span className="text-xs font-medium text-[#594436]">
            Page <strong className="text-[#1f140e]">{pagination.page}</strong> of{" "}
            <strong className="text-[#1f140e]">{pagination.totalPages}</strong> (
            {pagination.total} locations)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!pagination.hasPrevPage}
              onClick={() => {
                setPage((p) => Math.max(1, p - 1));
                scrollToPageTop();
              }}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[#d4c1aa] bg-[#ffffff] px-3.5 py-1.5 text-xs font-semibold text-[#3f2d22] disabled:opacity-40"
            >
              <ChevronLeftIcon size={14} />
              <span>Previous</span>
            </button>
            <button
              type="button"
              disabled={!pagination.hasNextPage}
              onClick={() => {
                setPage((p) => p + 1);
                scrollToPageTop();
              }}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[#d4c1aa] bg-[#ffffff] px-3.5 py-1.5 text-xs font-semibold text-[#3f2d22] disabled:opacity-40"
            >
              <span>Next</span>
              <ChevronRightIcon size={14} />
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}
