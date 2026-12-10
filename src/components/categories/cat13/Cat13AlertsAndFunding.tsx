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

interface Cat13AlertsAndFundingProps {
  initialAlerts: PolicyAlertDTO[];
  initialPagination: PaginationMeta;
  agencies: string[];
  alnFunding: AlnFundingDTO[];
}

export default function Cat13AlertsAndFunding({
  initialAlerts,
  initialPagination,
  agencies,
  alnFunding,
}: Cat13AlertsAndFundingProps) {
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
        const res = await fetch(`/api/cat-13/alerts?${params.toString()}`, {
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
      <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 shadow-sm">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-[#1f140e]">
            FY 2026 Federal USDA Conservation, Farm Grants &amp; Disaster Funding (USAspending.gov)
          </h2>
          <p className="mt-1 text-xs text-[#645042]">
            Live FY26 Assistance Listing (ALN) federal funding obligated across NRCS
            EQIP (`10.912`), CSP (`10.924`), ACEP (`10.931`), CRP (`10.069`), Emergency
            Conservation (`10.054`), NAP (`10.451`), SARE (`10.215`), and Rural Water (`10.760`).
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#e4d8c8] text-[11px] uppercase tracking-wider text-[#764827]">
                <th className="py-2 pr-4 font-semibold">ALN</th>
                <th className="py-2 pr-4 font-semibold">USDA Federal Program</th>
                <th className="py-2 text-right font-semibold">FY 2026 Obligated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0e7da]">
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
                <tr key={row.id} className="bg-[#faf6f0]">
                  <td className="py-2.5 pr-4 font-mono font-semibold text-[#5c371d]">
                    {row.aln}
                  </td>
                  <td className="py-2.5 pr-4 text-[#594436]">
                    {row.programName} (FY26 Deobligation / Prior-Year Adjustment)
                  </td>
                  <td className="py-2.5 text-right font-mono text-[#764827]">
                    {formatCompactUsd(row.obligatedAmountUsd)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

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
              placeholder="Search FSA disaster notices, NRCS rules, AMS specialty crop calls..."
              className="w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] py-2.5 pr-4 pl-10 text-sm text-[#1f140e] focus:border-[#9e5f2e] focus:outline-none"
            />
          </div>

          <select
            value={agencySlug}
            onChange={(e) => {
              setAgencySlug(e.target.value);
              setPage(1);
            }}
            aria-label="Filter Federal Register notices by USDA agency"
            className="rounded-xl border border-[#d4c1aa] bg-[#faf6f0] px-3 py-2.5 text-sm text-[#1f140e] focus:border-[#9e5f2e] focus:outline-none"
          >
            <option value="">All USDA Agencies ({agencies.length})</option>
            {agencies.map((ag) => (
              <option key={ag} value={ag}>
                {ag}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between text-xs text-[#645042]">
          <span>
            Showing <strong>{alerts.length}</strong> of <strong>{pagination.total}</strong>{" "}
            Federal Register USDA Policy Notices
          </span>
          {loading && <span className="font-medium text-[#764827]">Loading...</span>}
        </div>

        <div className="space-y-3">
          {alerts.map((a) => {
            const safeUrl = isSafeHttpUrl(a.htmlUrl) ? a.htmlUrl : null;
            return (
              <article
                key={a.id}
                className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="rounded bg-[#f3ece2] px-2 py-0.5 font-semibold text-[#5c371d]">
                    {a.agencySlug}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[#645042]">
                    <CalendarIcon size={12} />
                    <span>{formatIsoDate(a.publicationDate)}</span>
                  </span>
                </div>
                <h3 className="mt-2 text-sm font-semibold text-[#1f140e]">{a.title}</h3>
                {a.abstractText && (
                  <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-[#594436]">
                    {a.abstractText}
                  </p>
                )}
                {safeUrl && (
                  <div className="mt-3">
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#5c371d] hover:underline"
                    >
                      <span>Read on FederalRegister.gov</span>
                      <ExternalLinkIcon size={12} />
                    </a>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              disabled={!pagination.hasPrevPage}
              onClick={() => {
                setPage((p) => Math.max(1, p - 1));
                scrollToPageTop();
              }}
              className="inline-flex items-center gap-1 rounded-full border border-[#d4c1aa] bg-[#ffffff] px-4 py-2 text-xs font-semibold text-[#3f2d22] disabled:opacity-40"
            >
              <ChevronLeftIcon size={14} />
              <span>Previous</span>
            </button>
            <span className="font-mono text-xs text-[#594436]">
              Page {pagination.page} / {pagination.totalPages}
            </span>
            <button
              type="button"
              disabled={!pagination.hasNextPage}
              onClick={() => {
                setPage((p) => p + 1);
                scrollToPageTop();
              }}
              className="inline-flex items-center gap-1 rounded-full border border-[#d4c1aa] bg-[#ffffff] px-4 py-2 text-xs font-semibold text-[#3f2d22] disabled:opacity-40"
            >
              <span>Next</span>
              <ChevronRightIcon size={14} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
