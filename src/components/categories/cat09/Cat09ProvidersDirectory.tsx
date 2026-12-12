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
import { CAT09_PROVIDER_TYPE_LABELS } from "@/config/categories/cat09-meta";
import { getUsStateName } from "@/config/geography/us-states";
import { getSafeHostname, isSafeHttpUrl } from "@/lib/formatting/display";
import type { PaginationMeta, ServiceProviderDTO } from "@/types/cat01-discovery";
import { scrollToPageTop } from "@/lib/ui/scroll";

interface Cat09ProvidersDirectoryProps {
  initialItems: ServiceProviderDTO[];
  initialPagination: PaginationMeta;
  initialFacets: { states: string[]; providerTypes: string[] };
}

export default function Cat09ProvidersDirectory({
  initialItems,
  initialPagination,
  initialFacets,
}: Cat09ProvidersDirectoryProps) {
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
        const res = await fetch(`/api/cat-09/providers?${params.toString()}`, {
          signal: controller.signal,
        });
        const data = (await res.json()) as {
          ok: boolean;
          items?: ServiceProviderDTO[];
          pagination?: PaginationMeta;
          error?: string;
        };
        if (!res.ok || !data.ok || !data.items || !data.pagination) {
          throw new Error(data.error ?? "Failed to load legal providers.");
        }
        setItems(data.items);
        setPagination(data.pagination);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Could not load FHAP/FHIP agencies and housing legal offices."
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
            placeholder="Search city, ZIP, Human Rights Commission, Fair Housing Center, HCIDLA..."
            className="w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] py-2.5 pr-4 pl-10 text-sm text-[#1f140e] focus:border-[#9e5f2e] focus:outline-none"
          />
        </div>

        <select
          value={stateFilter}
          onChange={(e) => {
            setStateFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-[#d4c1aa] bg-[#faf6f0] px-3 py-2 text-xs font-medium text-[#1f140e] sm:text-sm"
        >
          <option value="">All Indexed States</option>
          {initialFacets.states.map((st) => (
            <option key={st} value={st}>
              {getUsStateName(st)} ({st})
            </option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-[#d4c1aa] bg-[#faf6f0] px-3 py-2 text-xs font-medium text-[#1f140e] sm:text-sm"
        >
          <option value="">All Legal Office Types</option>
          {initialFacets.providerTypes.map((pt) => (
            <option key={pt} value={pt}>
              {CAT09_PROVIDER_TYPE_LABELS[pt] ?? pt}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center justify-between text-xs text-[#645042]">
        <span>
          Showing <strong className="text-[#1f140e]">{items.length}</strong> of{" "}
          <strong className="text-[#1f140e]">{pagination.total}</strong> HUD FHAP
          enforcement agencies, FHIP centers &amp; municipal housing legal offices
        </span>
        {loading && <span className="text-[#9e5f2e]">Updating…</span>}
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-900">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {items.map((p) => {
          const safeUrl = isSafeHttpUrl(p.officialUrl) ? p.officialUrl : null;
          return (
            <article
              key={p.id}
              className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4 shadow-sm"
            >
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#f3ece2] px-2.5 py-0.5 text-[11px] font-semibold text-[#5c371d]">
                    <BuildingIcon size={12} />
                    <span>
                      {CAT09_PROVIDER_TYPE_LABELS[p.providerType] ?? p.providerType}
                    </span>
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-800">
                    {p.geography.state}
                  </span>
                </div>

                <h3 className="text-sm font-semibold leading-snug text-[#1f140e]">
                  {p.name}
                </h3>

                <div className="flex items-start gap-1.5 text-xs text-[#574538]">
                  <MapPinIcon size={14} className="mt-0.5 shrink-0 text-[#9e5f2e]" />
                  <span className="min-w-0 break-words">
                    {[p.geography.address, p.geography.city, p.geography.state, p.geography.zip]
                      .filter(Boolean)
                      .join(", ")}
                  </span>
                </div>

                {p.phone && (
                  <p className="font-mono text-xs text-[#5c371d]">{p.phone}</p>
                )}

                {p.notes && (
                  <p className="line-clamp-3 text-xs leading-relaxed text-[#645042]">
                    {p.notes}
                  </p>
                )}
              </div>

              {safeUrl && (
                <div className="mt-4 flex items-center justify-between border-t border-[#f0e7db] pt-3">
                  <span className="text-[11px] text-[#764827]">
                    {p.sourceClassification === "nonprofit_community"
                      ? "Nonprofit / Community"
                      : "Official Agency"}
                  </span>
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5c371d] hover:text-[#9e5f2e]"
                  >
                    <span>{getSafeHostname(safeUrl) || "Official Site"}</span>
                    <ExternalLinkIcon size={12} />
                  </a>
                </div>
              )}
            </article>
          );
        })}
      </div>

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
              onClick={() => {
                setPage((p) => Math.max(1, p - 1));
                scrollToPageTop();
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[#d4c1aa] px-3 py-1.5 font-medium disabled:opacity-40"
            >
              <ChevronLeftIcon size={14} />
              <span>Prev</span>
            </button>
            <button
              type="button"
              disabled={!pagination.hasNextPage}
              onClick={() => {
                setPage((p) => p + 1);
                scrollToPageTop();
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[#d4c1aa] px-3 py-1.5 font-medium disabled:opacity-40"
            >
              <span>Next</span>
              <ChevronRightIcon size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
