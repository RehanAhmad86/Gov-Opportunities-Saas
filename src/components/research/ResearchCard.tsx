import Link from "next/link";
import {
  ArrowRightIcon,
  BuildingIcon,
  CalendarIcon,
  ExternalLinkIcon,
  GraduationCapIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import { formatIsoDate, isSafeHttpUrl } from "@/lib/formatting/display";
import {
  formatResearchDeadlineCountdown,
  formatResearchRegionName,
} from "@/lib/research/format";
import type { ResearchOpportunityItemDTO } from "@/lib/research/types";

interface ResearchCardProps {
  item: ResearchOpportunityItemDTO;
}

export default function ResearchCard({ item }: ResearchCardProps) {
  const isForecasted = item.opportunityStatus === "forecasted";
  const deadlineStr = formatIsoDate(item.deadlineDate);
  const openDateStr = formatIsoDate(item.openDate);
  const countdown = formatResearchDeadlineCountdown(
    item.deadlineDate,
    item.opportunityStatus
  );
  const safeOfficialUrl = isSafeHttpUrl(item.officialUrl)
    ? item.officialUrl
    : null;
  const regionFull = formatResearchRegionName(item.region);

  return (
    <article className="flex h-full min-w-0 flex-col rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 transition-colors hover:border-[#b3743c]">
      {/* Top Status & Region/Track Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-md bg-[#2b1d14] px-2 py-0.5 text-[11px] font-semibold text-[#e7ba8c]">
            <ShieldCheckIcon size={11} className="shrink-0" />
            <span>{item.region}</span>
          </span>
          {item.sourceLabel && (
            <span className="max-w-[11rem] truncate rounded-md border border-[#e4d8c8] bg-[#faf6f0] px-2 py-0.5 text-[11px] font-medium text-[#3f2d22]">
              {item.sourceLabel}
            </span>
          )}
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            isForecasted
              ? "border border-amber-300 bg-amber-50 text-amber-950"
              : "border border-emerald-300 bg-emerald-50 text-emerald-900"
          }`}
        >
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 rounded-full ${
              isForecasted ? "bg-amber-600" : "bg-emerald-600"
            }`}
          />
          <span>{isForecasted ? "Forthcoming" : "Open"}</span>
        </span>
      </div>

      {/* Program Track + Title */}
      <div className="mt-3 min-w-0">
        <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
          {item.programTrack}
        </p>
        <h3 className="mt-1 line-clamp-2 text-base font-semibold leading-snug text-[#1f140e]">
          <Link
            href={`/research/${item.slug}`}
            className="rounded hover:text-[#5c371d] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c371d]"
          >
            {item.title}
          </Link>
        </h3>

        {/* Funder & Applicant Scope */}
        <div className="mt-2 space-y-1 text-xs text-[#594436]">
          {item.funder && (
            <div className="flex min-w-0 items-center gap-1.5 font-medium text-[#3f2d22]">
              <BuildingIcon size={12} className="shrink-0 text-[#764827]" />
              <span className="truncate">{item.funder}</span>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {item.opportunityNumber && (
              <span className="max-w-[13rem] truncate rounded bg-[#f3ece2] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#5c371d]">
                {item.opportunityNumber}
              </span>
            )}
            <span className="inline-flex min-w-0 items-center gap-1">
              <GraduationCapIcon size={12} className="shrink-0 text-[#764827]" />
              <span className="truncate">{item.applicantScope}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Deadline & Award Badges */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        <span
          className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold ${
            countdown.tone === "urgent"
              ? "border-amber-300 bg-amber-50 text-amber-950"
              : countdown.tone === "forthcoming"
                ? "border-amber-200 bg-amber-50/70 text-amber-900"
                : "border-[#e4d8c8] bg-[#faf6f0] text-[#3f2d22]"
          }`}
        >
          <CalendarIcon size={12} className="shrink-0 text-[#764827]" />
          <span>
            {deadlineStr
              ? `Due ${deadlineStr} · ${countdown.label}`
              : countdown.label}
          </span>
        </span>
        {item.awardDisplay && (
          <span
            className="max-w-full truncate rounded-md border border-[#d6c5af] bg-[#f3ece2] px-2.5 py-1 text-[11px] font-semibold text-[#5c371d]"
            title={item.awardDisplay}
          >
            {item.awardDisplay}
          </span>
        )}
      </div>

      {/* Clamped Overview */}
      {item.overview && (
        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-[#594436]">
          {item.overview}
        </p>
      )}

      {/* Pinned Footer */}
      <div className="mt-auto pt-4">
        <div className="border-t border-[#f0e7da] pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#594436]">
            <span>
              {openDateStr ? `Opened ${openDateStr}` : "Active Call"}
            </span>
            <span className="font-medium text-[#3f2d22]">{regionFull}</span>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            {safeOfficialUrl && (
              <a
                href={safeOfficialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#d4c1aa] bg-[#ffffff] px-3 py-1.5 text-xs font-semibold text-[#3f2d22] transition-colors hover:border-[#b3743c] hover:bg-[#faf6f0]"
              >
                <span>Official Call</span>
                <ExternalLinkIcon size={12} className="shrink-0" />
              </a>
            )}

            <Link
              href={`/research/${item.slug}`}
              className="ml-auto inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#5c371d] px-3.5 py-1.5 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#462915] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c371d]"
            >
              <span>View Funding</span>
              <span className="sr-only"> — {item.title}</span>
              <ArrowRightIcon size={13} className="shrink-0" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
