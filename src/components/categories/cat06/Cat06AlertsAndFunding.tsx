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

interface Cat06AlertsAndFundingProps {
  initialAlerts: PolicyAlertDTO[];
  initialPagination: PaginationMeta;
  agencies: string[];
  alnFunding: AlnFundingDTO[];
}

export default function Cat06AlertsAndFunding({
  initialAlerts,
  initialPagination,
  agencies,
  alnFunding,
}: Cat06AlertsAndFundingProps) {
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
        const res = await fetch(`/api/cat-06/alerts?${params.toString()}`, {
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
      } catch {
        // ignore abort
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [agencySlug, q, page]);

  const positiveAlns = alnFunding.filter((a) => a.obligatedAmountUsd > 0);
  const maxObligation = Math.max(1, ...positiveAlns.map((a) => a.obligatedAmountUsd));

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6 lg:col-span-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-[#1f140e]">
            FY26 Transit &amp; Clean Fleet Obligations
          </h2>
          <span className="rounded-full bg-[#f3ece2] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#5c371d]">
            USAspending
          </span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-[#594436]">
          Live FY26 Assistance Listing (ALN) federal obligations for FTA Urban/Rural
          Transit, Low-No Buses (`20.526`), Senior/Disability Mobility (`20.513`), and
          NEVI/FHWA highway clean transport.
        </p>

        <ul className="mt-4 space-y-3.5">
          {positiveAlns.map((row) => {
            const widthPct = Math.max(
              3,
              Math.round((row.obligatedAmountUsd / maxObligation) * 100)
            );
            return (
              <li
                key={row.id}
                className="rounded-xl border border-[#f0e7da] bg-[#faf6f0] p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <span className="font-mono text-[11px] font-bold text-[#764827]">
                      ALN {row.aln}
                    </span>
                    <p className="break-words text-xs font-semibold text-[#1f140e]">
                      {row.programName}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-bold text-[#5c371d]">
                    {formatCompactUsd(row.obligatedAmountUsd)}
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#e4d8c8]">
                  <div
                    className="h-full rounded-full bg-[#5c371d]"
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="space-y-4 lg:col-span-7">
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-[#1f140e]">
                Federal Register FTA, FHWA &amp; EPA Clean Bus Alerts
              </h2>
              <p className="mt-0.5 text-xs text-[#594436]">
                Official NEVI charging, transit grant, and school bus notices.
              </p>
            </div>
            <span className="rounded-full bg-[#f3ece2] px-3 py-1 text-xs font-semibold text-[#5c371d]">
              {pagination.total} notices
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="relative">
              <SearchIcon
                size={15}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#764827]"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search transit, NEVI, school bus..."
                aria-label="Search EV and transit policy alerts"
                className="min-h-[40px] w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] pr-3 pl-9 text-sm text-[#1f140e] placeholder:text-[#7a6352] focus:border-[#5c371d] focus:bg-[#ffffff] focus:outline-none"
              />
            </div>

            <select
              value={agencySlug}
              onChange={(e) => {
                setAgencySlug(e.target.value);
                setPage(1);
              }}
              aria-label="Filter alerts by federal transportation agency"
              className="min-h-[40px] w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] px-3 text-sm text-[#1f140e] focus:border-[#5c371d] focus:bg-[#ffffff] focus:outline-none"
            >
              <option value="">All Transit, Highway &amp; EPA Agencies</option>
              {agencies.map((ag) => (
                <option key={ag} value={ag}>
                  {ag.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className={`space-y-3 transition-opacity ${loading ? "opacity-60" : ""}`}>
          {alerts.map((al) => {
            const pubDate = formatIsoDate(al.publicationDate);
            const safeUrl = isSafeHttpUrl(al.htmlUrl) ? al.htmlUrl : null;
            return (
              <article
                key={al.id}
                className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-md bg-[#f3ece2] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#5c371d]">
                    {al.agencySlug.replace(/-/g, " ")}
                  </span>
                  {pubDate && (
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-[#594436]">
                      <CalendarIcon size={12} />
                      <span>{pubDate}</span>
                    </span>
                  )}
                </div>

                <h3 className="mt-2 break-words text-sm font-semibold leading-snug text-[#1f140e] sm:text-base">
                  {al.title}
                </h3>

                {al.abstractText && (
                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#594436] sm:text-sm">
                    {al.abstractText}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#f0e7da] pt-2.5">
                  <span className="font-mono text-[11px] text-[#594436]">
                    Doc #{al.documentNumber}
                  </span>
                  {safeUrl && (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#5c371d] hover:underline"
                    >
                      <span>Read on FederalRegister.gov</span>
                      <ExternalLinkIcon size={12} />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {pagination.totalPages > 1 && (
          <nav
            aria-label="EV & Transportation Alerts Pagination"
            className="flex items-center justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] px-4 py-3"
          >
            <span className="text-xs font-medium text-[#594436]">
              Page <strong className="text-[#1f140e]">{pagination.page}</strong> of{" "}
              <strong className="text-[#1f140e]">{pagination.totalPages}</strong>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!pagination.hasPrevPage}
                onClick={() => {
                  setPage((p) => Math.max(1, p - 1));
                  scrollToPageTop();
                }}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#d4c1aa] px-3 py-1 text-xs font-semibold text-[#3f2d22] disabled:opacity-40"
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
                className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#d4c1aa] px-3 py-1 text-xs font-semibold text-[#3f2d22] disabled:opacity-40"
              >
                <span>Next</span>
                <ChevronRightIcon size={14} />
              </button>
            </div>
          </nav>
        )}
      </section>
    </div>
  );
}
