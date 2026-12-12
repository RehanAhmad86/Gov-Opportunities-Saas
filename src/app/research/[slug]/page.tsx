import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  BuildingIcon,
  CalendarIcon,
  ChevronLeftIcon,
  ExternalLinkIcon,
  GraduationCapIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import { formatIsoDate, isSafeHttpUrl } from "@/lib/formatting/display";
import {
  formatResearchDeadlineCountdown,
  formatResearchRegionName,
} from "@/lib/research/format";
import { buildPublicPageMetadata, truncateAtWord } from "@/lib/seo/metadata";
import { buildWebOrCollectionPageJsonLd } from "@/lib/seo/schema";
import {
  getCachedResearchMetadataBySlug,
  getResearchBySlug,
} from "@/services/research/research-query.service";

export async function generateMetadata(
  props: PageProps<"/research/[slug]">
): Promise<Metadata> {
  const { slug } = await props.params;
  const meta = await getCachedResearchMetadataBySlug(slug);
  if (!meta) {
    notFound();
  }

  const regionName = formatResearchRegionName(meta.region);
  const description = truncateAtWord(
    meta.overview ||
      `${meta.programTrack} (${meta.opportunityNumber || regionName}) offered by ${meta.funder || "research funder"}.`,
    158
  );

  return buildPublicPageMetadata({
    pathname: `/research/${slug}`,
    title: meta.opportunityNumber
      ? `${meta.title} (${meta.opportunityNumber})`
      : meta.title,
    description,
    forceNoIndex: meta.opportunityStatus === "closed",
  });
}

function ResearchDetailSkeleton() {
  return (
    <>
      <div className="h-44 animate-pulse border-b border-[#e4d8c8] bg-[#f3ece2]" />
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-7 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="space-y-6 lg:col-span-8">
          <div className="h-48 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff]" />
          <div className="h-44 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff]" />
        </div>
        <div className="space-y-5 lg:col-span-4">
          <div className="h-56 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff]" />
          <div className="h-44 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff]" />
        </div>
      </div>
    </>
  );
}

async function ResearchDetailContent({
  params,
}: {
  params: PageProps<"/research/[slug]">["params"];
}) {
  await connection();
  const { slug } = await params;
  const item = await getResearchBySlug(slug);
  if (!item) {
    notFound();
  }

  const isForecasted = item.opportunityStatus === "forecasted";
  const openStr = formatIsoDate(item.openDate);
  const deadlineStr = formatIsoDate(item.deadlineDate);
  const countdown = formatResearchDeadlineCountdown(
    item.deadlineDate,
    item.opportunityStatus
  );
  const safeOfficialUrl = isSafeHttpUrl(item.officialUrl)
    ? item.officialUrl
    : null;
  const regionFull = formatResearchRegionName(item.region);

  return (
    <>
      <JsonLd
        data={buildWebOrCollectionPageJsonLd({
          pageType: "WebPage",
          pathname: `/research/${item.slug}`,
          name: item.title,
          description: truncateAtWord(
            item.overview ||
              `${item.programTrack} funding call administered by ${item.funder || "research funder"}.`,
            158
          ),
          breadcrumbs: [
            { name: "Home", pathname: "/" },
            { name: "Research & PhD Funding", pathname: "/research" },
            { name: item.title, pathname: `/research/${item.slug}` },
          ],
        })}
      />

      {/* Breadcrumb & Hero Header */}
      <section className="border-b border-[#e4d8c8] bg-[#faf6f0] py-7 sm:py-9">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-xs text-[#594436]"
          >
            <Link
              href="/research"
              className="inline-flex items-center gap-1 font-semibold text-[#5c371d] hover:underline"
            >
              <ChevronLeftIcon size={14} />
              <span>All Active Research Funding</span>
            </Link>
            <span aria-hidden="true">/</span>
            <span>{regionFull}</span>
            <span aria-hidden="true">/</span>
            <span className="truncate font-medium text-[#1f140e]">
              {item.programTrack}
            </span>
          </nav>

          {/* Badges Row */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                isForecasted
                  ? "border border-amber-300 bg-amber-50 text-amber-950"
                  : "border border-emerald-300 bg-emerald-50 text-emerald-900"
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${
                  isForecasted ? "bg-amber-600" : "bg-emerald-600"
                }`}
              />
              <span>{isForecasted ? "Forthcoming Call" : "Open Call"}</span>
            </span>

            <span className="inline-flex items-center gap-1 rounded-md bg-[#2b1d14] px-2.5 py-1 text-xs font-semibold text-[#e7ba8c]">
              <ShieldCheckIcon size={12} />
              <span>{item.sourceLabel || regionFull}</span>
            </span>

            <span className="rounded-md border border-[#cbb8a0] bg-[#ffffff] px-2.5 py-1 text-xs font-semibold text-[#3f2d22]">
              {item.programTrack}
            </span>

            <span className="rounded-md border border-[#cbb8a0] bg-[#ffffff] px-2.5 py-1 text-xs font-medium text-[#594436]">
              {item.applicantScope}
            </span>
          </div>

          <h1 className="mt-3 max-w-4xl break-words text-2xl font-semibold leading-tight tracking-tight text-[#1f140e] sm:text-3xl lg:text-4xl">
            {item.title}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#3f2d22]">
            {item.opportunityNumber && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#d6c5af] bg-[#ffffff] px-2.5 py-1 font-mono text-xs font-semibold text-[#5c371d]">
                Call # {item.opportunityNumber}
              </span>
            )}
            {item.funder && (
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <BuildingIcon size={15} className="shrink-0 text-[#764827]" />
                <span>{item.funder}</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 text-[#594436]">
              <GraduationCapIcon size={15} className="shrink-0 text-[#764827]" />
              <span>{regionFull}</span>
            </span>
          </div>
        </div>
      </section>

      {/* Main 8/4 Two-Column Body */}
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-7 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left Column */}
        <div className="min-w-0 space-y-6 lg:col-span-8">
          {safeOfficialUrl && (
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#cbb8a0] bg-[#2b1d14] p-5 text-[#fbf7f2]">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#e7ba8c]">
                  Official Research Funding Portal
                </p>
                <p className="mt-1 text-sm text-[#decbb7]">
                  Review full eligibility terms, sponsor guidelines, budget caps,
                  and official submission instructions directly on the portal.
                </p>
              </div>
              <a
                href={safeOfficialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-full bg-[#b3743c] px-5 py-2.5 text-sm font-semibold text-[#ffffff] transition-colors hover:bg-[#9c612e]"
              >
                <span>View Official Opportunity</span>
                <ExternalLinkIcon size={15} />
              </a>
            </section>
          )}

          {/* Overview */}
          <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-[#1f140e]">
              Call Synopsis &amp; Scope
            </h2>
            {item.overview ? (
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#3f2d22] sm:text-base">
                {item.overview}
              </p>
            ) : (
              <p className="mt-3 text-sm text-[#594436]">
                No extended synopsis was provided in this call summary. Open the
                official opportunity link above for complete program rules and
                review criteria.
              </p>
            )}
            <p className="mt-4 border-t border-[#f0e7da] pt-3 text-xs text-[#594436]">
              Informational reference only: Grab Grant is an independent private
              platform and does not sponsor, endorse, or administer research
              funding awards.
            </p>
          </section>

          {/* Sponsor & Eligibility Summary */}
          <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-[#1f140e]">
              Sponsor &amp; Program Classification
            </h2>
            <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[#f0e7da] bg-[#faf6f0] p-3.5">
                <dt className="text-xs font-medium text-[#594436]">
                  Sponsoring Organization
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#1f140e]">
                  {item.funder || "Not specified"}
                </dd>
              </div>
              <div className="rounded-xl border border-[#f0e7da] bg-[#faf6f0] p-3.5">
                <dt className="text-xs font-medium text-[#594436]">
                  Program Track
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#5c371d]">
                  {item.programTrack}
                </dd>
              </div>
              <div className="rounded-xl border border-[#f0e7da] bg-[#faf6f0] p-3.5">
                <dt className="text-xs font-medium text-[#594436]">
                  Primary Applicant Scope
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#1f140e]">
                  {item.applicantScope}
                </dd>
              </div>
              <div className="rounded-xl border border-[#f0e7da] bg-[#faf6f0] p-3.5">
                <dt className="text-xs font-medium text-[#594436]">
                  Region &amp; Call Identifier
                </dt>
                <dd className="mt-1 break-all font-mono text-xs font-semibold text-[#3f2d22]">
                  {regionFull} · {item.opportunityNumber || item.externalKey}
                </dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Right Sidebar */}
        <aside className="space-y-5 lg:col-span-4">
          <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[#764827]">
              Key Dates &amp; Award Details
            </h2>

            <div
              className={`mt-3 rounded-xl border px-3.5 py-2.5 text-sm font-semibold ${
                countdown.tone === "urgent"
                  ? "border-amber-300 bg-amber-50 text-amber-950"
                  : countdown.tone === "forthcoming"
                    ? "border-amber-200 bg-amber-50/70 text-amber-900"
                    : "border-emerald-200 bg-emerald-50 text-emerald-950"
              }`}
            >
              {countdown.label}
            </div>

            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-xs text-[#594436]">Submission Deadline</dt>
                <dd className="mt-0.5 flex items-center gap-1.5 font-semibold text-[#1f140e]">
                  <CalendarIcon size={14} className="shrink-0 text-[#764827]" />
                  <span>{deadlineStr || "Rolling / See official call"}</span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#594436]">Opening Date</dt>
                <dd className="mt-0.5 font-medium text-[#3f2d22]">
                  {openStr || "Currently open"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#594436]">Funding / Award Range</dt>
                <dd className="mt-0.5 font-semibold text-[#5c371d]">
                  {item.awardDisplay || "See official call guidelines"}
                </dd>
              </div>
              {item.contactEmail && (
                <div>
                  <dt className="text-xs text-[#594436]">Program Contact</dt>
                  <dd className="mt-0.5 break-all">
                    <a
                      href={`mailto:${item.contactEmail}`}
                      className="text-xs font-semibold text-[#5c371d] hover:underline"
                    >
                      {item.contactEmail}
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          </div>

          <div className="rounded-2xl border border-[#e4d8c8] bg-[#faf6f0] p-5">
            <h2 className="text-sm font-semibold text-[#1f140e]">
              Prepare Your Application Packet
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#594436]">
              Verify institutional SAM UEI, EIN, budget templates, and biosketch
              readiness before submitting.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <Link
                href="/grants/readiness"
                className="inline-flex min-h-[38px] items-center justify-center rounded-full bg-[#5c371d] px-4 py-2 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#462915]"
              >
                Open Document Readiness Quiz
              </Link>
              <Link
                href="/research"
                className="inline-flex min-h-[38px] items-center justify-center rounded-full border border-[#cbb8a0] bg-[#ffffff] px-4 py-2 text-xs font-semibold text-[#3f2d22] transition-colors hover:border-[#b3743c] hover:text-[#5c371d]"
              >
                Browse More Research Funding
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}

export default function ResearchDetailPage(
  props: PageProps<"/research/[slug]">
) {
  return (
    <div className="flex min-h-screen flex-col bg-[#f3ede2] text-[#1f140e]">
      <Suspense
        fallback={
          <div className="h-[60px] w-full border-b border-[#4c3525] bg-[#231710]" />
        }
      >
        <SiteHeader />
      </Suspense>

      <main className="flex-1">
        <Suspense fallback={<ResearchDetailSkeleton />}>
          <ResearchDetailContent params={props.params} />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}
