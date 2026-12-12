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
  MapPinIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import { formatIsoDate, isSafeHttpUrl } from "@/lib/formatting/display";
import { formatGlobalFundingCountdown } from "@/lib/global-funding/format";
import { buildPublicPageMetadata, truncateAtWord } from "@/lib/seo/metadata";
import { buildWebOrCollectionPageJsonLd } from "@/lib/seo/schema";
import {
  getCachedGlobalFundingMetadataBySlug,
  getGlobalFundingBySlug,
} from "@/services/global-funding/global-funding-query.service";

export async function generateMetadata(
  props: PageProps<"/global-funding/[slug]">
): Promise<Metadata> {
  const { slug } = await props.params;
  const meta = await getCachedGlobalFundingMetadataBySlug(slug);
  if (!meta) {
    notFound();
  }

  const description = truncateAtWord(
    meta.overview ||
      `${meta.fundingType} (${meta.referenceNumber || meta.country || meta.region}) issued by ${meta.institution || "institutional funder"}.`,
    158
  );

  return buildPublicPageMetadata({
    pathname: `/global-funding/${slug}`,
    title: meta.referenceNumber
      ? `${meta.title} (${meta.referenceNumber})`
      : meta.title,
    description,
    forceNoIndex: meta.fundingStatus === "closed",
  });
}

function GlobalFundingDetailSkeleton() {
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

async function GlobalFundingDetailContent({
  params,
}: {
  params: PageProps<"/global-funding/[slug]">["params"];
}) {
  await connection();
  const { slug } = await params;
  const item = await getGlobalFundingBySlug(slug);
  if (!item) {
    notFound();
  }

  const isPipeline = item.fundingStatus === "pipeline";
  const publishedStr = formatIsoDate(item.publishedDate);
  const deadlineStr = formatIsoDate(item.deadlineDate);
  const countdown = formatGlobalFundingCountdown(
    item.deadlineDate,
    item.fundingStatus
  );
  const safeOfficialUrl = isSafeHttpUrl(item.officialUrl)
    ? item.officialUrl
    : null;

  return (
    <>
      <JsonLd
        data={buildWebOrCollectionPageJsonLd({
          pageType: "WebPage",
          pathname: `/global-funding/${item.slug}`,
          name: item.title,
          description: truncateAtWord(
            item.overview ||
              `${item.fundingType} in ${item.country || item.region} published by ${item.institution}.`,
            158
          ),
          breadcrumbs: [
            { name: "Home", pathname: "/" },
            { name: "Global Development Funding", pathname: "/global-funding" },
            { name: item.title, pathname: `/global-funding/${item.slug}` },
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
              href="/global-funding"
              className="inline-flex items-center gap-1 font-semibold text-[#5c371d] hover:underline"
            >
              <ChevronLeftIcon size={14} />
              <span>All Global Development Funding</span>
            </Link>
            <span aria-hidden="true">/</span>
            <span>{item.region}</span>
            <span aria-hidden="true">/</span>
            <span className="truncate font-medium text-[#1f140e]">
              {item.sector}
            </span>
          </nav>

          {/* Badges Row */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                isPipeline
                  ? "border border-amber-300 bg-amber-50 text-amber-950"
                  : "border border-emerald-300 bg-emerald-50 text-emerald-900"
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${
                  isPipeline ? "bg-amber-600" : "bg-emerald-600"
                }`}
              />
              <span>{isPipeline ? "Pipeline Project" : "Open Notice"}</span>
            </span>

            <span className="inline-flex items-center gap-1 rounded-md bg-[#2b1d14] px-2.5 py-1 text-xs font-semibold text-[#e7ba8c]">
              <ShieldCheckIcon size={12} />
              <span>{item.sourceLabel}</span>
            </span>

            <span className="rounded-md border border-[#cbb8a0] bg-[#ffffff] px-2.5 py-1 text-xs font-semibold text-[#3f2d22]">
              {item.fundingType}
            </span>

            <span className="rounded-md border border-[#cbb8a0] bg-[#ffffff] px-2.5 py-1 text-xs font-medium text-[#594436]">
              {item.sector}
            </span>
          </div>

          <h1 className="mt-3 max-w-4xl break-words text-2xl font-semibold leading-tight tracking-tight text-[#1f140e] sm:text-3xl lg:text-4xl">
            {item.title}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#3f2d22]">
            {item.referenceNumber && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#d6c5af] bg-[#ffffff] px-2.5 py-1 font-mono text-xs font-semibold text-[#5c371d]">
                Ref # {item.referenceNumber}
              </span>
            )}
            {item.institution && (
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <BuildingIcon size={15} className="shrink-0 text-[#764827]" />
                <span>{item.institution}</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 text-[#594436]">
              <MapPinIcon size={15} className="shrink-0 text-[#764827]" />
              <span>
                {item.country ? `${item.country} · ${item.region}` : item.region}
              </span>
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
                  Official Institutional Record
                </p>
                <p className="mt-1 text-sm text-[#decbb7]">
                  Review procurement terms, project documents, recipient details,
                  and official submission rules directly on the issuing portal.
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
              Scope &amp; Program Summary
            </h2>
            {item.overview ? (
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#3f2d22] sm:text-base">
                {item.overview}
              </p>
            ) : (
              <p className="mt-3 text-sm text-[#594436]">
                No extended description was supplied. Open the official portal
                link above to read complete terms, eligibility, and bidding
                guidelines.
              </p>
            )}
            <p className="mt-4 border-t border-[#f0e7da] pt-3 text-xs text-[#594436]">
              Informational reference only: Grab Grant is an independent private
              platform and does not represent or administer awards on behalf of
              multilateral banks or foreign governments.
            </p>
          </section>

          {/* Classification Grid */}
          <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-[#1f140e]">
              Institution &amp; Classification Details
            </h2>
            <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[#f0e7da] bg-[#faf6f0] p-3.5">
                <dt className="text-xs font-medium text-[#594436]">
                  Issuing Institution
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#1f140e]">
                  {item.institution || "Not specified"}
                </dd>
              </div>
              <div className="rounded-xl border border-[#f0e7da] bg-[#faf6f0] p-3.5">
                <dt className="text-xs font-medium text-[#594436]">
                  Funding Track
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#5c371d]">
                  {item.fundingType}
                </dd>
              </div>
              <div className="rounded-xl border border-[#f0e7da] bg-[#faf6f0] p-3.5">
                <dt className="text-xs font-medium text-[#594436]">Sector</dt>
                <dd className="mt-1 text-sm font-semibold text-[#1f140e]">
                  {item.sector}
                </dd>
              </div>
              <div className="rounded-xl border border-[#f0e7da] bg-[#faf6f0] p-3.5">
                <dt className="text-xs font-medium text-[#594436]">
                  Country / Region
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#3f2d22]">
                  {item.country ? `${item.country} (${item.region})` : item.region}
                </dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Right Sidebar */}
        <aside className="space-y-5 lg:col-span-4">
          <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[#764827]">
              Key Dates &amp; Funding Value
            </h2>

            <div
              className={`mt-3 rounded-xl border px-3.5 py-2.5 text-sm font-semibold ${
                countdown.tone === "urgent"
                  ? "border-amber-300 bg-amber-50 text-amber-950"
                  : countdown.tone === "pipeline"
                    ? "border-amber-200 bg-amber-50/70 text-amber-900"
                    : "border-emerald-200 bg-emerald-50 text-emerald-950"
              }`}
            >
              {countdown.label}
            </div>

            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-xs text-[#594436]">
                  Submission / Closing Date
                </dt>
                <dd className="mt-0.5 flex items-center gap-1.5 font-semibold text-[#1f140e]">
                  <CalendarIcon size={14} className="shrink-0 text-[#764827]" />
                  <span>
                    {deadlineStr || "Rolling / Check official notice"}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#594436]">Published / Updated</dt>
                <dd className="mt-0.5 font-medium text-[#3f2d22]">
                  {publishedStr || "Active notice"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#594436]">
                  Commitment / Budget Indicator
                </dt>
                <dd className="mt-0.5 font-semibold text-[#5c371d]">
                  {item.amountDisplay}
                </dd>
              </div>
              {(item.contactName || item.contactEmail) && (
                <div>
                  <dt className="text-xs text-[#594436]">
                    Contracting / Program Contact
                  </dt>
                  <dd className="mt-0.5 space-y-1">
                    {item.contactName && (
                      <p className="text-xs font-medium text-[#1f140e]">
                        {item.contactName}
                      </p>
                    )}
                    {item.contactEmail && (
                      <a
                        href={`mailto:${item.contactEmail}`}
                        className="block break-all text-xs font-semibold text-[#5c371d] hover:underline"
                      >
                        {item.contactEmail}
                      </a>
                    )}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          <div className="rounded-2xl border border-[#e4d8c8] bg-[#faf6f0] p-5">
            <h2 className="text-sm font-semibold text-[#1f140e]">
              Check Readiness Before Bidding
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#594436]">
              Prepare your organizational registration, financial statements,
              and procurement compliance checklist before responding.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <Link
                href="/grants/readiness"
                className="inline-flex min-h-[38px] items-center justify-center rounded-full bg-[#5c371d] px-4 py-2 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#462915]"
              >
                Open Document Readiness Quiz
              </Link>
              <Link
                href="/global-funding"
                className="inline-flex min-h-[38px] items-center justify-center rounded-full border border-[#cbb8a0] bg-[#ffffff] px-4 py-2 text-xs font-semibold text-[#3f2d22] transition-colors hover:border-[#b3743c] hover:text-[#5c371d]"
              >
                Browse More Global Funding
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}

export default function GlobalFundingDetailPage(
  props: PageProps<"/global-funding/[slug]">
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
        <Suspense fallback={<GlobalFundingDetailSkeleton />}>
          <GlobalFundingDetailContent params={props.params} />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}
