import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AccessGateHydrator } from "@/components/auth/AccessGateContext";
import UnlockTriggerButton from "@/components/auth/UnlockTriggerButton";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import DocumentChecklist from "@/components/opportunities/DocumentChecklist";
import LockedDetailBlurCard from "@/components/opportunities/LockedDetailBlurCard";
import SaveToPipelineButton from "@/components/opportunities/SaveToPipelineButton";
import PdfDownloadButton from "@/components/exports/PdfDownloadButton";
import StatusBadge from "@/components/opportunities/StatusBadge";
import {
  AlertCircleIcon,
  BuildingIcon,
  CalendarIcon,
  CheckCircleIcon,
  ChevronLeftIcon,
  ExternalLinkIcon,
  MapPinIcon,
  PhoneIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import {
  CAT01_ASSISTANCE_LABELS,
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
import { getRegisteredCategoryByCode } from "@/config/categories/category-registry";
import { getUsStateName } from "@/config/geography/us-states";
import {
  formatCompactUsd,
  formatIsoDate,
  getSafeHostname,
  isSafeHttpUrl,
} from "@/lib/formatting/display";
import { redactOpportunityDetail } from "@/lib/auth/content-access";
import { getCurrentUser } from "@/lib/auth/session";
import { isOpportunityIndexable } from "@/lib/seo/indexability";
import { buildOpportunityDetailMetadata } from "@/lib/seo/metadata";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildOpportunityDetailJsonLd } from "@/lib/seo/schema";
import {
  getCachedPublicOpportunityDetailBySlug,
  getCachedRelatedIndexableOpportunities,
  getPublicOpportunityMetadataBySlug,
} from "@/services/cat01/opportunity-query.service";

export async function generateMetadata(
  props: PageProps<"/grants/[slug]">
): Promise<Metadata> {
  const { slug } = await props.params;
  const item = await getPublicOpportunityMetadataBySlug(slug);
  if (!item) {
    notFound();
  }
  const { indexable } = isOpportunityIndexable(item);
  return buildOpportunityDetailMetadata({
    slug,
    item,
    forceNoIndex: !indexable,
  });
}

function OpportunityDetailSkeleton() {
  return (
    <>
      <div className="h-44 animate-pulse border-b border-[#e4d8c8] bg-[#f3ece2]" />
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-7 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="space-y-6 lg:col-span-8">
          <div className="h-40 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff]" />
          <div className="h-56 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff]" />
        </div>
        <div className="space-y-5 lg:col-span-4">
          <div className="h-48 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff]" />
          <div className="h-44 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff]" />
        </div>
      </div>
    </>
  );
}

async function OpportunityDetailContent({
  params,
}: {
  params: PageProps<"/grants/[slug]">["params"];
}) {
  await connection();
  const { slug } = await params;
  const rawItem = await getCachedPublicOpportunityDetailBySlug(slug);
  if (!rawItem) {
    notFound();
  }
  const [session, relatedPrograms] = await Promise.all([
    getCurrentUser(),
    getCachedRelatedIndexableOpportunities({
      excludeSlug: rawItem.slug,
      primaryCategory: rawItem.primaryCategory,
      department: rawItem.department,
      states: rawItem.geography.states,
      limit: 6,
    }),
  ]);
  const user = session?.user ?? null;
  const item = redactOpportunityDetail(rawItem, user);

  const primaryUrl = isSafeHttpUrl(item.officialApplicationUrl)
    ? item.officialApplicationUrl
    : isSafeHttpUrl(item.officialSourceUrl)
      ? item.officialSourceUrl
      : null;
  const primaryHost = getSafeHostname(primaryUrl);
  const sourceUrl = isSafeHttpUrl(item.officialSourceUrl)
    ? item.officialSourceUrl
    : null;
  const sourceHost = getSafeHostname(sourceUrl);

  const openDateStr = formatIsoDate(item.dates.openDate);
  const closeDateStr = formatIsoDate(item.dates.closeDate);
  const verifiedStr = formatIsoDate(item.lastVerifiedAt);

  const statesLabel = item.geography.states.includes("ALL")
    ? "All 50 US States & DC (Nationwide)"
    : item.geography.states.map(getUsStateName).join(", ");

  const catMeta = getRegisteredCategoryByCode(item.primaryCategory);
  const categoryHref = catMeta?.href ?? "/grants/finder";
  const categoryTitle = catMeta?.title ?? "US Grant Programs";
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

  const areaServedForSchema = item.geography.states.includes("ALL")
    ? "US"
    : item.geography.states.map(getUsStateName);
  const schemaDescription =
    item.summary ??
    item.eligibility?.summary ??
    `${item.title} administered by ${item.department}.`;

  return (
    <article>
      <JsonLd
        data={buildOpportunityDetailJsonLd({
          slug: item.slug,
          title: item.title,
          description: schemaDescription,
          department: item.department,
          isGovernment: item.sourceClassification === "government",
          isLoanNotGrant: item.isLoanNotGrant,
          areaServed: areaServedForSchema,
          officialUrl: !item.isLockedPreview ? (sourceUrl ?? primaryUrl) : undefined,
          categoryName: categoryTitle,
          categoryPath: categoryHref,
          dateModified: item.updatedAt ?? item.lastVerifiedAt,
        })}
      />
      {/* Top Breadcrumb + Hero Header */}
      <section className="border-b border-[#e4d8c8] bg-[#f3ece2] px-4 py-7 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-xs text-[#594436]"
          >
            <Link href="/" className="hover:text-[#1f140e] hover:underline">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link
              href={categoryHref}
              className="inline-flex items-center gap-1 font-medium text-[#5c371d] hover:underline"
            >
              <ChevronLeftIcon size={13} />
              <span>{categoryTitle}</span>
            </Link>
          </nav>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-[#5c371d] px-2.5 py-1 text-xs font-semibold text-[#ffffff]">
              {formatLabel(CAT01_LEVEL_LABELS, item.geography.level)}
            </span>
            <span className="rounded-md border border-[#cbb8a0] bg-[#ffffff] px-2.5 py-1 text-xs font-semibold text-[#3f2d22]">
              {formatLabel(CAT01_ENTITY_LABELS, item.entityType)}
            </span>
            <span className="rounded-md border border-[#cbb8a0] bg-[#ffffff] px-2.5 py-1 text-xs font-medium text-[#594436]">
              {subsectionLabel}
            </span>
            <StatusBadge status={item.status} />
          </div>

          <h1 className="mt-3 max-w-4xl break-words text-2xl font-semibold leading-tight tracking-tight text-[#1f140e] sm:text-3xl lg:text-4xl">
            {item.title}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-[#3f2d22]">
            <span className="font-semibold">{item.department}</span>
            <span className="inline-flex items-center gap-1.5 text-[#594436]">
              <MapPinIcon size={15} className="shrink-0 text-[#764827]" />
              <span>{statesLabel}</span>
            </span>
          </div>
        </div>
      </section>

      {/* Main 65% / 35% Two-Column Layout */}
      <AccessGateHydrator isPaid={!item.isLockedPreview} isGuest={!user} />
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-7 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left Main Content (8 cols ~ 65%) */}
        <div className="min-w-0 space-y-6 lg:col-span-8">
          {/* Policy / Cutoff Notices */}
          {item.notices.length > 0 && (
            <div className="space-y-3">
              {item.notices.map((notice, idx) => (
                <div
                  key={`${idx}-${notice.title}`}
                  className={`rounded-2xl border p-4 ${
                    notice.severity === "cutoff" || notice.severity === "warning"
                      ? "border-amber-300 bg-amber-50 text-amber-950"
                      : "border-[#cbb8a0] bg-[#ffffff] text-[#1f140e]"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircleIcon
                      size={17}
                      className="mt-0.5 shrink-0 text-[#764827]"
                    />
                    <div className="min-w-0">
                      <h2 className="text-sm font-semibold">{notice.title}</h2>
                      <p className="mt-1 text-xs leading-relaxed sm:text-sm">
                        {notice.body}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Overview & Official Description */}
          {(item.summary || item.description) && (
            <section
              id="overview"
              className="scroll-mt-24 rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6"
            >
              <h2 className="text-lg font-semibold text-[#1f140e]">
                Program Overview
              </h2>
              {item.summary && (
                <p className="mt-2.5 text-sm leading-relaxed text-[#1f140e] sm:text-base">
                  {item.summary}
                </p>
              )}
              {item.description && item.description !== item.summary && (
                <p className="mt-3 border-t border-[#f0e7da] pt-3 text-sm leading-relaxed text-[#594436]">
                  {item.description}
                </p>
              )}
            </section>
          )}

          {/* Key Facts */}
          {item.keyFacts.length > 0 && (
            <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-[#1f140e]">
                Verified Key Facts
              </h2>
              <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {item.keyFacts.map((kf, idx) => (
                  <div
                    key={`${idx}-${kf.label}`}
                    className="min-w-0 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-3.5"
                  >
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
                      {kf.label}
                    </dt>
                    <dd className="mt-1 break-words text-sm font-semibold text-[#1f140e]">
                      {kf.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {/* Designated Counties / Cities */}
          {item.geography.counties && item.geography.counties.length > 0 && (
            <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-[#1f140e]">
                Designated Counties &amp; Areas ({item.geography.counties.length})
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {item.geography.counties.map((county) => (
                  <span
                    key={county}
                    className="rounded-lg border border-[#e4d8c8] bg-[#faf6f0] px-3 py-1 text-xs font-medium text-[#3f2d22]"
                  >
                    {county}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Eligibility */}
          {item.eligibility &&
            (item.eligibility.summary ||
              item.eligibility.incomeRequirements ||
              item.eligibility.criteria.length > 0) && (
              <section
                id="eligibility"
                className="scroll-mt-24 rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6"
              >
                <h2 className="text-lg font-semibold text-[#1f140e]">
                  Eligibility &amp; Income Rules
                </h2>
                {item.eligibility.summary && (
                  <p className="mt-2.5 text-sm leading-relaxed text-[#3f2d22]">
                    {item.eligibility.summary}
                  </p>
                )}
                {item.eligibility.incomeRequirements && (
                  <div className="mt-3 rounded-xl border border-[#d4c1aa] bg-[#f3ece2] p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
                      Income Guidelines
                    </p>
                    <p className="mt-1 text-sm font-medium text-[#1f140e]">
                      {item.eligibility.incomeRequirements}
                    </p>
                  </div>
                )}
                {item.eligibility.criteria.length > 0 && (
                  <ul className="mt-4 space-y-2">
                    {item.eligibility.criteria.map((rule, idx) => (
                      <li
                        key={`${idx}-${rule.slice(0, 20)}`}
                        className="flex items-start gap-2.5 text-sm leading-relaxed text-[#3f2d22]"
                      >
                        <CheckCircleIcon
                          size={16}
                          className="mt-0.5 shrink-0 text-[#5c371d]"
                        />
                        <span className="min-w-0 break-words">{rule}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

          {item.isLockedPreview && (
            <>
              <LockedDetailBlurCard
                title="Detailed Eligibility Rules &amp; Income Guidelines"
                teaserLabel={
                  item.lockedCounts?.rulesCount
                    ? `${item.lockedCounts.rulesCount} detailed eligibility and income criteria hidden`
                    : "Full income limits and rule criteria hidden"
                }
                previewRows={[
                  "Household gross and net income threshold ceilings based on federal poverty percentage",
                  "Residency, citizenship/qualified status, and priority group qualification rules",
                  "Work requirements, renewal timelines, and categorical exemptions",
                ]}
              />
              <LockedDetailBlurCard
                title="Required Documents Checklist"
                teaserLabel={
                  item.lockedCounts?.docsCount
                    ? `${item.lockedCounts.docsCount} required documents hidden`
                    : "Interactive required documents checklist hidden"
                }
                previewRows={[
                  "Photo ID and proof of household members / dependents",
                  "30-day pay stubs, benefit award letter, or tax return summary",
                  "Current lease, mortgage statement, or utility bill verification",
                ]}
              />
              <LockedDetailBlurCard
                title="How to Apply (Official Steps)"
                teaserLabel={
                  item.lockedCounts?.stepsCount
                    ? `${item.lockedCounts.stepsCount} step-by-step official intake instructions hidden`
                    : "Step-by-step official application procedure hidden"
                }
                previewRows={[
                  "Step 1: Verify state portal account and household ZIP code",
                  "Step 2: Upload verification documents and submit signed intake form",
                  "Step 3: Complete caseworker interview or online confirmation check",
                ]}
              />
            </>
          )}

          {/* Interactive Documents Checklist */}
          {!item.isLockedPreview && (
            <DocumentChecklist slug={item.slug} documents={item.requiredDocuments} />
          )}

          {/* Step-by-Step Procedure */}
          {item.applicationProcedure.length > 0 && (
            <section
              id="steps"
              className="scroll-mt-24 rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6"
            >
              <h2 className="text-lg font-semibold text-[#1f140e]">
                How to Apply (Official Steps)
              </h2>
              <ol className="mt-4 space-y-3">
                {item.applicationProcedure.map((step, idx) => (
                  <li
                    key={`${idx}-${step.slice(0, 20)}`}
                    className="flex items-start gap-3 rounded-xl border border-[#f0e7da] bg-[#faf6f0] p-3.5"
                  >
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#5c371d] font-mono text-xs font-bold text-[#ffffff]">
                      {idx + 1}
                    </span>
                    <span className="min-w-0 flex-1 break-words text-sm leading-relaxed text-[#1f140e]">
                      {step}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* Structured Reference Tables */}
          {item.structuredTables.length > 0 && (
            <section className="space-y-4">
              {item.structuredTables.map((tbl, idx) => (
                <div
                  key={`${idx}-${tbl.title}`}
                  className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6"
                >
                  <h2 className="text-lg font-semibold text-[#1f140e]">
                    {tbl.title}
                  </h2>
                  {tbl.caption && (
                    <p className="mt-1 text-xs leading-relaxed text-[#594436]">
                      {tbl.caption}
                    </p>
                  )}
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[460px] border-collapse text-left text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-[#e4d8c8] bg-[#f3ece2] text-xs font-semibold text-[#5c371d]">
                          {tbl.columns.map((col) => (
                            <th key={col} className="px-3 py-2.5">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f0e7da]">
                        {tbl.rows.map((row, rIdx) => (
                          <tr key={rIdx}>
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className="px-3 py-2 font-mono text-[#1f140e]"
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </section>
          )}

          {/* Related Local Service Offices */}
          {item.linkedProviders.length > 0 && (
            <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BuildingIcon size={18} className="text-[#5c371d]" />
                  <h2 className="text-lg font-semibold text-[#1f140e]">
                    Related Local Service Offices ({item.linkedProviders.length})
                  </h2>
                </div>
                <Link
                  href={`${categoryHref}?tab=providers`}
                  className="text-xs font-semibold text-[#5c371d] hover:underline"
                >
                  Browse Full Office Directory
                </Link>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {item.linkedProviders.slice(0, 8).map((p) => (
                  <div
                    key={p.id}
                    className="min-w-0 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-3.5"
                  >
                    <p className="text-[11px] font-semibold text-[#764827]">
                      {p.providerType} · {p.geography.state}
                    </p>
                    <p className="mt-1 break-words text-sm font-semibold text-[#1f140e]">
                      {p.name}
                    </p>
                    {p.geography.address && (
                      <p className="mt-1 text-xs text-[#594436]">
                        {p.geography.address}
                        {p.geography.city ? `, ${p.geography.city}` : ""}
                        {p.geography.zip ? ` ${p.geography.zip}` : ""}
                      </p>
                    )}
                    {p.phone && (
                      <a
                        href={`tel:${p.phone.replace(/[^0-9+]/g, "")}`}
                        className="mt-2 inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#5c371d] hover:underline"
                      >
                        <PhoneIcon size={12} />
                        <span>{p.phone}</span>
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* FY26 USAspending Context */}
          {item.alnFunding.length > 0 && (
            <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-[#1f140e]">
                USAspending Federal Funding History
              </h2>
              <div className="mt-3 space-y-2.5">
                {item.alnFunding.map((f) => (
                  <div
                    key={f.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-3.5"
                  >
                    <div>
                      <p className="font-mono text-xs font-bold text-[#764827]">
                        ALN {f.aln} · FY{f.fiscalYear}
                      </p>
                      <p className="text-sm font-medium text-[#1f140e]">
                        {f.programName}
                      </p>
                    </div>
                    <span className="font-mono text-base font-bold text-[#5c371d]">
                      {formatCompactUsd(f.obligatedAmountUsd)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Related US Programs */}
          {relatedPrograms.length > 0 && (
            <section
              aria-labelledby="related-us-programs-heading"
              className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2
                  id="related-us-programs-heading"
                  className="text-lg font-semibold text-[#1f140e]"
                >
                  Related US Programs
                </h2>
                <Link
                  href={categoryHref}
                  className="text-xs font-semibold text-[#5c371d] hover:underline"
                >
                  Browse {categoryTitle}
                </Link>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {relatedPrograms.map((rel) => (
                  <Link
                    key={rel.slug}
                    href={`/grants/${rel.slug}`}
                    className="group rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-3.5 transition-colors hover:border-[#b3743c] hover:bg-[#ffffff]"
                  >
                    <p className="text-sm font-semibold text-[#1f140e] group-hover:text-[#5c371d] group-hover:underline">
                      {rel.title}
                    </p>
                    <p className="mt-1 text-xs text-[#594436]">
                      {rel.department}
                      {rel.displayAmount ? ` · ${rel.displayAmount}` : ""}
                      {rel.isLoanNotGrant ? " · Loan" : ""}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right Sticky Action Rail (4 cols ~ 35%) */}
        <aside className="min-w-0 space-y-5 lg:sticky lg:top-20 lg:z-20 lg:col-span-4">
          <div className="rounded-2xl border border-[#cbb8a0] bg-[#ffffff] p-5 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#764827]">
              <ShieldCheckIcon size={15} />
              <span>Direct Official Portal</span>
            </div>

            {item.isLockedPreview ? (
              <div className="mt-3 space-y-3">
                <div
                  aria-hidden="true"
                  className="select-none rounded-xl border border-[#e4d8c8] bg-[#faf6f0] px-3.5 py-2.5 text-center font-mono text-xs text-[#594436] blur-[4px] pointer-events-none"
                >
                  https://official-portal.gov/apply/verified
                </div>
                <UnlockTriggerButton
                  variant="dark"
                  fullWidth
                  label={
                    user
                      ? "Unlock Official Application Site"
                      : "Sign Up to Reveal Apply Link"
                  }
                  headline={`Unlock official application portal for ${item.title}`}
                />
              </div>
            ) : (
              <>
                {primaryUrl && primaryHost && (
                  <a
                    href={primaryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#5c371d] px-5 py-3 text-sm font-semibold text-[#ffffff] transition-colors hover:bg-[#462915] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c371d]"
                  >
                    <span className="truncate">Apply on {primaryHost}</span>
                    <ExternalLinkIcon size={15} className="shrink-0" />
                  </a>
                )}

                {sourceUrl && sourceHost && sourceUrl !== primaryUrl && (
                  <a
                    href={sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2.5 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full border border-[#d4c1aa] bg-[#faf6f0] px-4 py-2 text-xs font-semibold text-[#3f2d22] transition-colors hover:border-[#5c371d]"
                  >
                    <span className="truncate">Official Reference ({sourceHost})</span>
                    <ExternalLinkIcon size={13} className="shrink-0" />
                  </a>
                )}
              </>
            )}

            {!item.isLockedPreview && (
              <div className="mt-2.5 space-y-2">
                <SaveToPipelineButton
                  opportunityId={item.id}
                  compact={false}
                  locked={false}
                />
                <PdfDownloadButton
                  endpointUrl={`/api/exports/pdf/opportunity/${encodeURIComponent(item.slug)}`}
                  label="Download Readiness Packet (PDF)"
                  variant="outline"
                  fullWidth
                />
              </div>
            )}

            <p className="mt-3 text-xs leading-relaxed text-[#594436]">
              GrabGrant never charges application fees or collects sensitive SSN/bank
              information. Always complete applications directly on the official{" "}
              <span className="font-semibold text-[#1f140e]">.gov</span> or verified
              state portal above.
            </p>
          </div>

          <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[#764827]">
              Dates &amp; Benefit Format
            </h2>
            <dl className="mt-3 space-y-3 text-sm">
              <div>
                <dt className="text-xs text-[#594436]">Assistance Type</dt>
                <dd className="mt-0.5 font-semibold text-[#1f140e]">
                  {formatLabel(CAT01_ASSISTANCE_LABELS, item.assistanceType)}
                </dd>
              </div>

              {item.benefitAmount?.displayText && (
                <div>
                  <dt className="text-xs text-[#594436]">Benefit Value</dt>
                  <dd className="mt-0.5 font-semibold text-[#5c371d]">
                    {item.benefitAmount.displayText}
                  </dd>
                </div>
              )}

              <div>
                <dt className="text-xs text-[#594436]">Enrollment Window</dt>
                <dd className="mt-0.5 flex items-center gap-1.5 font-medium text-[#1f140e]">
                  <CalendarIcon size={14} className="shrink-0 text-[#764827]" />
                  <span>
                    {closeDateStr
                      ? `Deadline ${closeDateStr}`
                      : item.dates.isOngoing
                        ? "Ongoing / Year-Round"
                        : "Check Official Portal"}
                  </span>
                </dd>
              </div>

              {openDateStr && (
                <div>
                  <dt className="text-xs text-[#594436]">Opened / Declared</dt>
                  <dd className="mt-0.5 font-mono text-xs text-[#3f2d22]">
                    {openDateStr}
                  </dd>
                </div>
              )}

              {item.dates.renewalPeriod && (
                <div>
                  <dt className="text-xs text-[#594436]">Renewal Cycle</dt>
                  <dd className="mt-0.5 text-xs font-medium text-[#3f2d22]">
                    {item.dates.renewalPeriod}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[#764827]">
              Data Provenance
            </h2>
            <dl className="mt-3 space-y-2 text-xs">
              <div>
                <dt className="text-[#594436]">Canonical Key</dt>
                <dd className="mt-0.5 break-all font-mono font-medium text-[#1f140e]">
                  {item.canonicalKey}
                </dd>
              </div>
              <div>
                <dt className="text-[#594436]">Ingestion Source</dt>
                <dd className="mt-0.5 font-mono text-[#3f2d22]">
                  {item.sourceKey}
                </dd>
              </div>
              {verifiedStr && (
                <div>
                  <dt className="text-[#594436]">Last Verified</dt>
                  <dd className="mt-0.5 font-mono text-[#3f2d22]">
                    {verifiedStr}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </aside>
      </div>
    </article>
  );
}

export default function OpportunityDetailPage(
  props: PageProps<"/grants/[slug]">
) {
  return (
    <div className="flex min-h-screen flex-col bg-[#faf6f0] text-[#1f140e]">
      <SiteHeader />
      <main className="flex-1">
        <Suspense fallback={<OpportunityDetailSkeleton />}>
          <OpportunityDetailContent params={props.params} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
