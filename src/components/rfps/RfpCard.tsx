import Link from "next/link";
import {
  ArrowRightIcon,
  BuildingIcon,
  CalendarIcon,
  ExternalLinkIcon,
  MapPinIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import { formatIsoDate, isSafeHttpUrl } from "@/lib/formatting/display";
import { formatDeadlineCountdown } from "@/lib/rfps/normalize-rfp";
import type { RfpListItemDTO } from "@/lib/rfps/types";

interface RfpCardProps {
  item: RfpListItemDTO;
}

function formatLocationLabel(item: RfpListItemDTO): string | null {
  const city = item.popCity.trim();
  const stateLabel = item.stateName || item.popState;
  if (city && item.popState) {
    return `${city}, ${item.popState}`;
  }
  if (stateLabel) {
    return stateLabel;
  }
  return null;
}

export default function RfpCard({ item }: RfpCardProps) {
  const isClosed = item.status === "closed";
  const isUsaspending = item.source === "usaspending.gov";
  const deadlineStr = formatIsoDate(item.responseDeadline);
  const postedStr = formatIsoDate(item.postedDate);
  const countdown = formatDeadlineCountdown(item.responseDeadline, item.status);
  const locationLabel = formatLocationLabel(item);
  const hasSpecificSetAside =
    Boolean(item.setAside) &&
    item.setAside.toLowerCase() !== "no set aside used";
  const setAsideLabel = hasSpecificSetAside
    ? item.setAside
    : "Unrestricted / No Set-Aside";
  const safeSamUrl = isSafeHttpUrl(item.samUrl) ? item.samUrl : null;

  return (
    <article className="flex h-full min-w-0 flex-col rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 transition-colors hover:border-[#b3743c]">
      {/* Top Status & Source Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-md bg-[#2b1d14] px-2 py-0.5 text-[11px] font-semibold text-[#e7ba8c]">
            <ShieldCheckIcon size={11} className="shrink-0" />
            <span>{isUsaspending ? "USAspending" : "SAM.gov"}</span>
          </span>
          {item.noticeType && (
            <span className="max-w-[13rem] truncate rounded-md border border-[#e4d8c8] bg-[#faf6f0] px-2 py-0.5 text-[11px] font-medium text-[#3f2d22]">
              {item.noticeType}
            </span>
          )}
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            isClosed
              ? "border border-[#d4c1aa] bg-[#f3ece2] text-[#594436]"
              : "border border-emerald-300 bg-emerald-50 text-emerald-900"
          }`}
        >
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 rounded-full ${
              isClosed ? "bg-[#764827]" : "bg-emerald-600"
            }`}
          />
          <span>{isClosed ? "Closed" : "Open"}</span>
        </span>
      </div>

      {/* Industry Category + Title */}
      <div className="mt-3 min-w-0">
        <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
          {item.industryCategory || "Federal Procurement"}
        </p>
        <h3 className="mt-1 line-clamp-2 text-base font-semibold leading-snug text-[#1f140e]">
          <Link
            href={`/rfps/${item.slug}`}
            className="rounded hover:text-[#5c371d] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c371d]"
          >
            {item.title}
          </Link>
        </h3>

        {/* Agency & Location */}
        <div className="mt-2 space-y-1 text-xs text-[#594436]">
          {item.agency && (
            <div className="flex min-w-0 items-center gap-1.5 font-medium text-[#3f2d22]">
              <BuildingIcon size={12} className="shrink-0 text-[#764827]" />
              <span className="truncate">
                {item.agency}
                {item.subTier && item.subTier !== item.agency
                  ? ` · ${item.subTier}`
                  : ""}
              </span>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {item.solicitationNumber && (
              <span className="rounded bg-[#f3ece2] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#5c371d]">
                {isUsaspending ? "Award#" : "Sol#"} {item.solicitationNumber}
              </span>
            )}
            {locationLabel && (
              <span className="inline-flex min-w-0 items-center gap-1">
                <MapPinIcon size={12} className="shrink-0 text-[#764827]" />
                <span className="truncate">{locationLabel}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Deadline Countdown & Set-Aside Badges */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {deadlineStr && (
          <span
            className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold ${
              countdown?.tone === "urgent"
                ? "border-amber-300 bg-amber-50 text-amber-950"
                : countdown?.tone === "closed"
                  ? "border-[#d4c1aa] bg-[#f3ece2] text-[#594436]"
                  : "border-[#e4d8c8] bg-[#faf6f0] text-[#3f2d22]"
            }`}
          >
            <CalendarIcon size={12} className="shrink-0 text-[#764827]" />
            <span>
              {isUsaspending ? "PoP Ends" : "Due"} {deadlineStr}
              {countdown ? ` · ${countdown.label}` : ""}
            </span>
          </span>
        )}
        <span
          className={`max-w-full truncate rounded-md border px-2.5 py-1 text-[11px] font-medium ${
            hasSpecificSetAside
              ? "border-[#d6c5af] bg-[#f3ece2] text-[#5c371d]"
              : "border-[#e4d8c8] bg-[#ffffff] text-[#594436]"
          }`}
          title={setAsideLabel}
        >
          {setAsideLabel}
        </span>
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
              {postedStr ? `Posted ${postedStr}` : "Official Notice"}
            </span>
            {item.naicsCode && (
              <span className="font-mono font-medium text-[#3f2d22]">
                NAICS {item.naicsCode}
              </span>
            )}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            {safeSamUrl && (
              <a
                href={safeSamUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#d4c1aa] bg-[#ffffff] px-3 py-1.5 text-xs font-semibold text-[#3f2d22] transition-colors hover:border-[#b3743c] hover:bg-[#faf6f0]"
              >
                <span>{isUsaspending ? "USAspending" : "SAM.gov"}</span>
                <ExternalLinkIcon size={12} className="shrink-0" />
              </a>
            )}

            <Link
              href={`/rfps/${item.slug}`}
              className="ml-auto inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#5c371d] px-3.5 py-1.5 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#462915] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c371d]"
            >
              <span>{isUsaspending ? "View Signal" : "View RFP"}</span>
              <span className="sr-only"> — {item.title}</span>
              <ArrowRightIcon size={13} className="shrink-0" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
