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

interface Cat15AlertsAndFundingProps {
  initialAlerts: PolicyAlertDTO[];
  initialPagination: PaginationMeta;
  agencies: string[];
  alnFunding: AlnFundingDTO[];
}

export default function Cat15AlertsAndFunding({
  initialAlerts,
  initialPagination,
  agencies,
  alnFunding,
}: Cat15AlertsAndFundingProps) {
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
        const res = await fetch(`/api/cat-15/alerts?${params.toString()}`, {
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
      {/* USAspending.gov FY2026 Cat. 15 Obligations */}
      <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
              USAspending.gov FY2026 Senior, Aging & Retirement ALNs
            </p>
            <h2 className="mt-1 text-lg font-semibold text-[#1f140e]">
              OAA Title III Nutrition/Caregivers, SFMNP, CSFP, SCSEP & SSA Allocations
            </h2>
          </div>
          <p className="font-mono text-sm font-bold text-[#5c371d]">
            {formatCompactUsd(totalFunding)} total FY26
          </p>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#e4d8c8] bg-[#f3ece2] text-xs font-semibold text-[#5c371d]">
                <th className="px-3 py-2.5">ALN</th>
                <th className="px-3 py-2.5">Program Title</th>
                <th className="px-3 py-2.5 text-right">FY2026 Obligated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0e7da]">
              {alnFunding.map((row) => (
                <tr key={row.id}>
                  <td className="px-3 py-2 font-mono font-semibold text-[#5c371d]">
                    {row.aln}
                  </td>
                  <td className="px-3 py-2 text-[#1f140e]">{row.programName}</td>
                  <td className="px-3 py-2 text-right font-mono font-semibold text-[#1f140e]">
                    {formatCompactUsd(row.obligatedAmountUsd)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Federal Register Policy Alerts */}
      <section className="space-y-4">
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="relative md:col-span-2">
              <label htmlFor="cat15-alert-q" className="sr-only">
                Search Federal Register notices
              </label>
              <SearchIcon
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#764827]"
              />
              <input
                id="cat15-alert-q"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search COLA notices, PACE rules, OAA Title III, or IRS senior notices…"
                className="h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] pl-9 pr-3 text-sm text-[#1f140e] placeholder:text-[#764827]/70 focus:border-[#5c371d] focus:bg-[#ffffff] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="cat15-alert-agency" className="sr-only">
                Filter by federal agency
              </label>
              <select
                id="cat15-alert-agency"
                value={agencySlug}
                onChange={(e) => {
                  setAgencySlug(e.target.value);
                  setPage(1);
                }}
                className="h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-3 text-sm text-[#1f140e] focus:border-[#5c371d] focus:bg-[#ffffff] focus:outline-none"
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
      </section>
    </div>
  );
}
