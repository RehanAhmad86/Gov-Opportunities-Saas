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

interface Cat08AlertsAndFundingProps {
  initialAlerts: PolicyAlertDTO[];
  initialPagination: PaginationMeta;
  agencies: string[];
  alnFunding: AlnFundingDTO[];
}

export default function Cat08AlertsAndFunding({
  initialAlerts,
  initialPagination,
  agencies,
  alnFunding,
}: Cat08AlertsAndFundingProps) {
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
        const res = await fetch(`/api/cat-08/alerts?${params.toString()}`, {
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
  const negativeOrAdjusted = alnFunding.filter((a) => a.obligatedAmountUsd < 0);

  return (
    <div className="space-y-8">
      {/* USAspending FY26 Workforce ALN Obligations */}
      <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 shadow-sm">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-[#1f140e]">
            FY 2026 Federal Workforce &amp; Apprenticeship Obligations (USAspending.gov)
          </h2>
          <p className="mt-1 text-xs text-[#645042]">
            Live FY26 Assistance Listing (ALN) federal funding obligated across WIOA Adult,
            Dislocated Worker, Youth, Wagner-Peyser, Registered Apprenticeship, YouthBuild &amp; TAA.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#e4d8c8] text-[11px] uppercase tracking-wider text-[#764827]">
                <th className="py-2 pr-4 font-semibold">ALN</th>
                <th className="py-2 pr-4 font-semibold">Federal Workforce Program</th>
                <th className="py-2 text-right font-semibold">FY 2026 Obligated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0e7db]">
              {positiveAlns.map((row) => (
                <tr key={row.id}>
                  <td className="py-2.5 pr-4 font-mono font-semibold text-[#5c371d]">
                    {row.aln}
                  </td>
                  <td className="py-2.5 pr-4 text-[#1f140e]">{row.programName}</td>
                  <td className="py-2.5 text-right font-mono font-semibold text-emerald-800">
                    {formatCompactUsd(row.obligatedAmountUsd)}
                  </td>
                </tr>
              ))}
              {negativeOrAdjusted.map((row) => (
                <tr key={row.id} className="bg-[#faf6f0]/70">
                  <td className="py-2 pr-4 font-mono text-xs text-[#764827]">{row.aln}</td>
                  <td className="py-2 pr-4 text-xs text-[#645042]">
                    {row.programName} (FY26 de-obligation / adjustment)
                  </td>
                  <td className="py-2 text-right font-mono text-xs text-amber-800">
                    {formatCompactUsd(row.obligatedAmountUsd)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Federal Register Policy Notices */}
      <div className="space-y-4">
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
              placeholder="Search DOL ETA WIOA rules, Apprenticeship updates, NTIA Digital Equity notices..."
              className="w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] py-2.5 pr-4 pl-10 text-sm text-[#1f140e] focus:border-[#9e5f2e] focus:outline-none"
            />
          </div>

          <select
            value={agencySlug}
            onChange={(e) => {
              setAgencySlug(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#d4c1aa] bg-[#faf6f0] px-3 py-2 text-xs font-medium text-[#1f140e] sm:text-sm"
          >
            <option value="">All Federal Agencies</option>
            {agencies.map((ag) => (
              <option key={ag} value={ag}>
                {ag}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between text-xs text-[#645042]">
          <span>
            Showing <strong className="text-[#1f140e]">{alerts.length}</strong> of{" "}
            <strong className="text-[#1f140e]">{pagination.total}</strong> Federal Register
            workforce &amp; training notices
          </span>
          {loading && <span className="text-[#9e5f2e]">Updating…</span>}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {alerts.map((al) => {
            const safeUrl = isSafeHttpUrl(al.htmlUrl) ? al.htmlUrl : null;
            return (
              <article
                key={al.id}
                className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4 shadow-sm"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="rounded-full bg-[#f3ece2] px-2.5 py-0.5 font-semibold text-[#5c371d]">
                      {al.agencySlug}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[#645042]">
                      <CalendarIcon size={12} />
                      {formatIsoDate(al.publicationDate)}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold leading-snug text-[#1f140e]">
                    {al.title}
                  </h3>
                  {al.abstractText && (
                    <p className="line-clamp-3 text-xs leading-relaxed text-[#645042]">
                      {al.abstractText}
                    </p>
                  )}
                </div>

                {safeUrl && (
                  <div className="mt-3 flex items-center justify-between border-t border-[#f0e7db] pt-2.5 text-xs">
                    <span className="font-mono text-[11px] text-[#764827]">
                      Doc #{al.documentNumber}
                    </span>
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#5c371d] hover:text-[#9e5f2e]"
                    >
                      <span>FederalRegister.gov</span>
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
    </div>
  );
}
