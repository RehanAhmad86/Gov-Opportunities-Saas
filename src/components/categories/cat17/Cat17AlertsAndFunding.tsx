"use client";

import { useEffect, useRef, useState } from "react";
import {
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  SearchIcon,
} from "@/components/ui/Icons";
import {
  formatCompactUsd,
  formatIsoDate,
  isSafeHttpUrl,
} from "@/lib/formatting/display";
import type {
  AlnFundingDTO,
  PaginationMeta,
  PolicyAlertDTO,
} from "@/types/cat01-discovery";
import { scrollToPageTop } from "@/lib/ui/scroll";

interface Cat17AlertsAndFundingProps {
  initialAlerts: PolicyAlertDTO[];
  initialPagination: PaginationMeta;
  agencies: string[];
  alnFunding: AlnFundingDTO[];
}

export default function Cat17AlertsAndFunding({
  initialAlerts,
  initialPagination,
  agencies,
  alnFunding,
}: Cat17AlertsAndFundingProps) {
  const [alerts, setAlerts] = useState<PolicyAlertDTO[]>(initialAlerts);
  const [pagination, setPagination] = useState<PaginationMeta>(initialPagination);
  const [agencySlug, setAgencySlug] = useState<string>("");
  const [searchInput, setSearchInput] = useState<string>("");
  const [q, setQ] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);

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
    if (agencySlug) params.set("agencySlug", agencySlug);
    if (q) params.set("q", q);
    params.set("page", String(page));
    params.set("limit", "12");

    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`/api/cat-17/alerts?${params.toString()}`, {
          signal: controller.signal,
        });
        const data = (await res.json()) as {
          ok: boolean;
          alerts?: PolicyAlertDTO[];
          pagination?: PaginationMeta;
        };
        if (res.ok && data.ok && data.alerts && data.pagination) {
          setAlerts(data.alerts);
          setPagination(data.pagination);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [agencySlug, q, page]);

  const totalFunding = alnFunding.reduce(
    (sum, item) => sum + item.obligatedAmountUsd,
    0
  );

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
              USAspending FY26 Federal Obligations (Exclusively Owned by Cat 17)
            </p>
            <h2 className="mt-1 text-lg font-semibold text-[#1f140e]">
              FEMA Disaster, EFSP, TEFAP Commodity, IMLS Library &amp; CDBG ALNs
            </h2>
          </div>
          <span className="rounded-xl bg-[#231710] px-3.5 py-2 font-mono text-sm font-bold text-[#fbf7f2]">
            {formatCompactUsd(totalFunding)}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {alnFunding.map((row) => (
            <div
              key={row.id}
              className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-3.5"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono font-semibold text-[#764827]">ALN {row.aln}</span>
                <span className="font-mono font-bold text-[#1f140e]">
                  {formatCompactUsd(row.obligatedAmountUsd)}
                </span>
              </div>
              <p className="mt-1 text-xs font-medium leading-snug text-[#3f2d22]">
                {row.programName}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="relative md:col-span-2">
              <label htmlFor="cat17-alert-q" className="sr-only">
                Search FEMA, FCC, FTC and CPSC Federal Register notices
              </label>
              <SearchIcon
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#764827]"
              />
              <input
                id="cat17-alert-q"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search FEMA disasters, IHP caps, Lifeline broadband, FTC fraud, CPSC recalls…"
                className="h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] pl-9 pr-3 text-sm text-[#1f140e]"
              />
            </div>

            <div>
              <label htmlFor="cat17-alert-agency" className="sr-only">
                Filter by federal agency
              </label>
              <select
                id="cat17-alert-agency"
                value={agencySlug}
                onChange={(e) => {
                  setAgencySlug(e.target.value);
                  setPage(1);
                }}
                className="h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-3 text-sm text-[#1f140e]"
              >
                <option value="">All Agencies ({agencies.length})</option>
                {agencies.map((ag) => (
                  <option key={ag} value={ag}>
                    {ag}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-28 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff]"
              />
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {alerts.map((a) => {
              const safeUrl = isSafeHttpUrl(a.htmlUrl) ? a.htmlUrl : null;
              return (
                <article
                  key={a.id}
                  className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#764827]">
                    <span className="font-mono font-semibold">{a.agencySlug}</span>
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
                      <span>Read Official Federal Register Document</span>
                      <ExternalLinkIcon size={12} />
                    </a>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] px-4 py-3 text-sm">
            <span className="text-xs text-[#594436]">
              Page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong> (
              {pagination.total} notices)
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
    </div>
  );
}

