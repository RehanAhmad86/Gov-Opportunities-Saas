import Link from "next/link";
import SaveToPipelineButton from "@/components/opportunities/SaveToPipelineButton";
import UnlockTriggerButton from "@/components/auth/UnlockTriggerButton";
import {
  ArrowRightIcon,
  CalendarIcon,
  ExternalLinkIcon,
  MapPinIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import StatusBadge from "@/components/opportunities/StatusBadge";
import {
  CAT01_ENTITY_LABELS,
  CAT01_LEVEL_LABELS,
  CAT01_SUBSECTION_LABELS,
  formatLabel,
} from "@/config/categories/cat01-meta";
import { CAT02_SUBSECTION_LABELS } from "@/config/categories/cat02-meta";
import { CAT03_SUBSECTION_LABELS } from "@/config/categories/cat03-meta";
import { CAT04_SUBSECTION_LABELS } from "@/config/categories/cat04-meta";
import { CAT05_SUBSECTION_LABELS } from "@/config/categories/cat05-meta";
import { CAT06_SUBSECTION_LABELS } from "@/config/categories/cat06-meta";
import { CAT07_SUBSECTION_LABELS } from "@/config/categories/cat07-meta";
import { CAT08_SUBSECTION_LABELS } from "@/config/categories/cat08-meta";
import { CAT09_SUBSECTION_LABELS } from "@/config/categories/cat09-meta";
import { CAT10_SUBSECTION_LABELS } from "@/config/categories/cat10-meta";
import { CAT11_SUBSECTION_LABELS } from "@/config/categories/cat11-meta";
import { CAT12_SUBSECTION_LABELS } from "@/config/categories/cat12-meta";
import { CAT13_SUBSECTION_LABELS } from "@/config/categories/cat13-meta";
import { CAT14_SUBSECTION_LABELS } from "@/config/categories/cat14-meta";
import { CAT15_SUBSECTION_LABELS } from "@/config/categories/cat15-meta";
import { CAT16_SUBSECTION_LABELS } from "@/config/categories/cat16-meta";
import { CAT17_SUBSECTION_LABELS } from "@/config/categories/cat17-meta";
import { getUsStateName } from "@/config/geography/us-states";
import {
  formatIsoDate,
  getSafeHostname,
  isSafeHttpUrl,
} from "@/lib/formatting/display";
import type { OpportunityListItemDTO } from "@/types/cat01-discovery";

interface OpportunityCardProps {
  item: OpportunityListItemDTO;
  isGuestUser?: boolean;
}

function formatGeographySummary(item: OpportunityListItemDTO): string | null {
  const { scope, states, counties, cities } = item.geography;
  if (scope === "nationwide" || states.includes("ALL")) {
    return "United States (Nationwide)";
  }
  if (cities && cities.length > 0 && states.length > 0) {
    return `${cities[0]}, ${states[0]}`;
  }
  if (counties && counties.length > 0 && states.length > 0) {
    return `${getUsStateName(states[0])} · ${counties.length} ${counties.length === 1 ? "county" : "counties"}`;
  }
  if (states.length === 1) {
    return getUsStateName(states[0]);
  }
  if (states.length > 1) {
    return `${states.slice(0, 3).join(", ")}${states.length > 3 ? ` +${states.length - 3}` : ""}`;
  }
  return null;
}

export default function OpportunityCard({ item }: OpportunityCardProps) {
  const geoSummary = formatGeographySummary(item);
  const closeDateStr = formatIsoDate(item.dates.closeDate);
  const primaryPortalUrl = isSafeHttpUrl(item.officialApplicationUrl)
    ? item.officialApplicationUrl
    : isSafeHttpUrl(item.officialSourceUrl)
      ? item.officialSourceUrl
      : null;
  const portalHost = getSafeHostname(primaryPortalUrl);

  const visibleTags = item.tags.slice(0, 2);
  const extraTagCount = Math.max(0, item.tags.length - 2);
  const subsectionLabel =
    item.primaryCategory === "02"
      ? formatLabel(CAT02_SUBSECTION_LABELS, item.subsection)
      : item.primaryCategory === "03"
        ? formatLabel(CAT03_SUBSECTION_LABELS, item.subsection)
        : item.primaryCategory === "04"
          ? formatLabel(CAT04_SUBSECTION_LABELS, item.subsection)
          : item.primaryCategory === "05"
            ? formatLabel(CAT05_SUBSECTION_LABELS, item.subsection)
            : item.primaryCategory === "06"
              ? formatLabel(CAT06_SUBSECTION_LABELS, item.subsection)
              : item.primaryCategory === "07"
                ? formatLabel(CAT07_SUBSECTION_LABELS, item.subsection)
                : item.primaryCategory === "08"
                  ? formatLabel(CAT08_SUBSECTION_LABELS, item.subsection)
                  : item.primaryCategory === "09"
                    ? formatLabel(CAT09_SUBSECTION_LABELS, item.subsection)
                    : item.primaryCategory === "10"
                      ? formatLabel(CAT10_SUBSECTION_LABELS, item.subsection)
                      : item.primaryCategory === "11"
                        ? formatLabel(CAT11_SUBSECTION_LABELS, item.subsection)
                        : item.primaryCategory === "12"
                          ? formatLabel(CAT12_SUBSECTION_LABELS, item.subsection)
                          : item.primaryCategory === "13"
                            ? formatLabel(CAT13_SUBSECTION_LABELS, item.subsection)
                            : item.primaryCategory === "14"
                              ? formatLabel(CAT14_SUBSECTION_LABELS, item.subsection)
                              : item.primaryCategory === "15"
                                ? formatLabel(CAT15_SUBSECTION_LABELS, item.subsection)
                                : item.primaryCategory === "16"
                                  ? formatLabel(CAT16_SUBSECTION_LABELS, item.subsection)
                                  : item.primaryCategory === "17"
                                    ? formatLabel(CAT17_SUBSECTION_LABELS, item.subsection)
                                    : formatLabel(CAT01_SUBSECTION_LABELS, item.subsection);
  const levelLabel = formatLabel(CAT01_LEVEL_LABELS, item.geography.level);
  const entityLabel = formatLabel(CAT01_ENTITY_LABELS, item.entityType);
  const firstFact = item.keyFacts[0];

  return (
    <article className="flex h-full min-w-0 flex-col rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 transition-colors hover:border-[#b3743c]">
      {/* Slot 1: Dedicated Top Meta Row (Zero Overlapping Badges) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="rounded-md bg-[#f3ece2] px-2 py-0.5 text-[11px] font-semibold text-[#5c371d]">
            {levelLabel}
          </span>
          <span className="rounded-md border border-[#e4d8c8] bg-[#faf6f0] px-2 py-0.5 text-[11px] font-medium text-[#3f2d22]">
            {entityLabel}
          </span>
        </div>
        <StatusBadge status={item.status} />
      </div>

      {/* Slot 2: Title + Department / Location */}
      <div className="mt-3 min-w-0">
        <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
          {subsectionLabel}
        </p>
        <h3 className="mt-1 line-clamp-2 text-base font-semibold leading-snug text-[#1f140e]">
          <Link
            href={`/grants/${item.slug}`}
            className="rounded hover:text-[#5c371d] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c371d]"
          >
            {item.title}
          </Link>
        </h3>
        <div className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#594436]">
          <span className="truncate font-medium text-[#3f2d22]">
            {item.department}
          </span>
          {geoSummary && (
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPinIcon size={12} className="shrink-0 text-[#764827]" />
              <span className="truncate">{geoSummary}</span>
            </span>
          )}
        </div>
      </div>

      {/* Slot 3: Structured Present-Only Highlights */}
      {(item.benefitAmount || item.isLoanNotGrant || closeDateStr || item.dates.isOngoing || firstFact) && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {item.benefitAmount?.displayText && (
            <span className="rounded-md border border-[#d6c5af] bg-[#f3ece2] px-2.5 py-1 text-xs font-semibold text-[#5c371d]">
              {item.benefitAmount.displayText}
            </span>
          )}
          {item.isLoanNotGrant && (
            <span className="rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-950">
              Loan — Must Be Repaid
            </span>
          )}
          {closeDateStr ? (
            <span className="inline-flex items-center gap-1 rounded-md border border-[#e4d8c8] bg-[#faf6f0] px-2.5 py-1 text-xs font-medium text-[#3f2d22]">
              <CalendarIcon size={12} className="shrink-0 text-[#764827]" />
              <span>Deadline {closeDateStr}</span>
            </span>
          ) : item.dates.isOngoing ? (
            <span className="inline-flex items-center gap-1 rounded-md border border-[#e4d8c8] bg-[#faf6f0] px-2.5 py-1 text-xs font-medium text-[#3f2d22]">
              <CalendarIcon size={12} className="shrink-0 text-[#764827]" />
              <span>Year-Round Enrollment</span>
            </span>
          ) : null}
          {firstFact && (
            <span className="rounded-md border border-[#e4d8c8] bg-[#ffffff] px-2 py-1 text-[11px] font-medium text-[#594436]">
              {firstFact.label}: {firstFact.value}
            </span>
          )}
        </div>
      )}

      {/* Slot 4: Optional Clamped Summary or Blurred Teaser */}
      {item.isLockedPreview ? (
        <div className="mt-3 rounded-xl border border-[#eee2d2] bg-[#faf6f0] p-3">
          <p
            aria-hidden="true"
            className="select-none text-xs leading-relaxed text-[#594436] blur-[4px] opacity-70 pointer-events-none"
          >
            Income rules, required verification documents, and step-by-step official portal submission details apply.
          </p>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#764827]">
              Requirements &amp; apply link locked
            </span>
          </div>
        </div>
      ) : (
        item.summary && (
          <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-[#594436]">
            {item.summary}
          </p>
        )
      )}

      {/* Slot 5: Pinned Bottom Footer */}
      <div className="mt-auto pt-4">
        <div className="border-t border-[#f0e7da] pt-3">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span
              className="inline-flex items-center gap-1 rounded-md border border-[#e4d8c8] bg-[#faf6f0] px-2 py-0.5 text-[11px] font-medium text-[#3f2d22]"
              title="Official government source"
            >
              <ShieldCheckIcon size={12} className="shrink-0 text-[#764827]" />
              <span>
                {item.sourceClassification === "government"
                  ? "Official Gov"
                  : item.sourceClassification === "nonprofit_community"
                    ? "Nonprofit"
                    : "Foundation"}
              </span>
            </span>
            {visibleTags.map((tag) => (
              <span
                key={tag}
                className="max-w-[8rem] truncate rounded bg-[#f3ece2] px-1.5 py-0.5 text-[11px] text-[#594436]"
              >
                {tag}
              </span>
            ))}
            {extraTagCount > 0 && (
              <span className="text-[11px] font-semibold text-[#764827]">
                +{extraTagCount}
              </span>
            )}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              {!item.isLockedPreview ? (
                <SaveToPipelineButton
                  opportunityId={item.id}
                  compact
                  locked={false}
                />
              ) : null}
              {item.isLockedPreview ? (
                <UnlockTriggerButton
                  label="Official Site Locked"
                  headline="Unlock full program details & official link"
                  compact
                />
              ) : (
                primaryPortalUrl &&
                portalHost && (
                  <a
                    href={primaryPortalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[36px] max-w-full items-center gap-1 rounded-full border border-[#d4c1aa] bg-[#ffffff] px-3 py-1.5 text-xs font-semibold text-[#3f2d22] transition-colors hover:border-[#b3743c] hover:bg-[#faf6f0]"
                    title={`Apply / verify directly at ${portalHost}`}
                  >
                    <span className="max-w-[8rem] truncate">{portalHost}</span>
                    <ExternalLinkIcon size={12} className="shrink-0" />
                  </a>
                )
              )}
            </div>

            <Link
              href={`/grants/${item.slug}`}
              aria-label={`View ${item.title} program details`}
              className="ml-auto inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#5c371d] px-3.5 py-1.5 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#462915] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c371d]"
            >
              <span>View Program</span>
              <span className="sr-only"> — {item.title}</span>
              <ArrowRightIcon size={13} className="shrink-0" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
