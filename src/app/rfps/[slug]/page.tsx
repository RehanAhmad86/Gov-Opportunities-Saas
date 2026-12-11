import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import {
  BriefcaseIcon,
  BuildingIcon,
  CalendarIcon,
  ChevronLeftIcon,
  ExternalLinkIcon,
  MapPinIcon,
  PhoneIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import { formatIsoDate, isSafeHttpUrl } from "@/lib/formatting/display";
import { formatDeadlineCountdown } from "@/lib/rfps/normalize-rfp";
import { buildPublicPageMetadata, truncateAtWord } from "@/lib/seo/metadata";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildWebOrCollectionPageJsonLd } from "@/lib/seo/schema";
import {
  getCachedRfpMetadataBySlug,
  getRfpBySlug,
} from "@/services/rfps/rfp-query.service";

export async function generateMetadata(
  props: PageProps<"/rfps/[slug]">
): Promise<Metadata> {
  const { slug } = await props.params;
  const meta = await getCachedRfpMetadataBySlug(slug);
  if (!meta) {
    notFound();
  }

  const locationText = meta.stateName || meta.popState || "US Federal";
  const description = truncateAtWord(
    meta.overview ||
      `${meta.noticeType || "Federal RFP"} (${meta.solicitationNumber || "SAM.gov"}) issued by ${meta.agency || "US Federal Agency"} in ${locationText}.`,
    158
  );

  return buildPublicPageMetadata({
    pathname: `/rfps/${slug}`,
    title: meta.solicitationNumber
      ? `${meta.title} (${meta.solicitationNumber})`
      : meta.title,
    description,
    forceNoIndex: meta.status === "closed",
  });
}

function RfpDetailSkeleton() {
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

async function RfpDetailContent({
  params,
}: {
  params: PageProps<"/rfps/[slug]">["params"];
}) {
  await connection();
  const { slug } = await params;
  const item = await getRfpBySlug(slug);
  if (!item) {
    notFound();
  }

  const isClosed = item.status === "closed";
  const isUsaspending = item.source === "usaspending.gov";
  const postedStr = formatIsoDate(item.postedDate);
  const deadlineStr = formatIsoDate(item.responseDeadline);
  const countdown = formatDeadlineCountdown(item.responseDeadline, item.status);
  const safeSamUrl = isSafeHttpUrl(item.samUrl) ? item.samUrl : null;
  const hasSpecificSetAside =
    Boolean(item.setAside) &&
    item.setAside.toLowerCase() !== "no set aside used";
  const setAsideDisplay = hasSpecificSetAside
    ? item.setAside
    : "No Set-Aside / Unrestricted";

  const placeParts = [
    item.popCity,
    item.stateName && item.popState
      ? `${item.stateName} (${item.popState})`
      : item.stateName || item.popState,
    item.popZip,
  ].filter(Boolean);
  const placeDisplay =
    placeParts.length > 0 ? placeParts.join(", ") : "Not specified in notice";

  const sanitizedTelHref = item.primaryContact.phone
    ? `tel:${item.primaryContact.phone.replace(/[^+\d]/g, "")}`
    : null;
  const hasMailto =
    Boolean(item.primaryContact.email) && item.primaryContact.email.includes("@");

  const jsonLd = buildWebOrCollectionPageJsonLd({
    pageType: "WebPage",
    pathname: `/rfps/${slug}`,
    name: item.solicitationNumber
      ? `${item.title} (${item.solicitationNumber})`
      : item.title,
    description:
      item.overview ||
      `${item.noticeType || "Federal RFP"} issued by ${item.agency || "US Federal Agency"}.`,
    breadcrumbs: [
      { name: "Home", pathname: "/" },
      { name: "Federal RFPs", pathname: "/rfps" },
      { name: item.title, pathname: `/rfps/${slug}` },
    ],
    dateModified: item.updatedAt ? String(item.updatedAt) : null,
  });

  return (
    <article>
      <JsonLd data={jsonLd} />
      {/* Top Breadcrumb + Hero Summary */}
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
              href="/rfps"
              className="inline-flex items-center gap-1 font-semibold text-[#5c371d] hover:underline"
            >
              <ChevronLeftIcon size={13} />
              <span>Back to Federal RFPs</span>
            </Link>
          </nav>

          {/* Badges Row */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                isClosed
                  ? "border border-[#d4c1aa] bg-[#ffffff] text-[#594436]"
                  : "border border-emerald-300 bg-emerald-50 text-emerald-900"
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${
                  isClosed ? "bg-[#764827]" : "bg-emerald-600"
                }`}
              />
              <span>{isClosed ? "Closed Notice" : "Open Solicitation"}</span>
            </span>

            <span className="inline-flex items-center gap-1 rounded-md bg-[#2b1d14] px-2.5 py-1 text-xs font-semibold text-[#e7ba8c]">
              <ShieldCheckIcon size={12} />
              <span>{item.source || "sam.gov"}</span>
            </span>

            {item.noticeType && (
              <span className="rounded-md border border-[#cbb8a0] bg-[#ffffff] px-2.5 py-1 text-xs font-semibold text-[#3f2d22]">
                {item.noticeType}
              </span>
            )}

            {item.industryCategory && (
              <span className="rounded-md border border-[#cbb8a0] bg-[#ffffff] px-2.5 py-1 text-xs font-medium text-[#594436]">
                {item.industryCategory}
              </span>
            )}
          </div>

          <h1 className="mt-3 max-w-4xl break-words text-2xl font-semibold leading-tight tracking-tight text-[#1f140e] sm:text-3xl lg:text-4xl">
            {item.title}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#3f2d22]">
            {item.solicitationNumber && (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#ffffff] px-2.5 py-1 font-mono text-xs font-semibold text-[#5c371d] border border-[#d6c5af]">
                {isUsaspending ? "Award #" : "Solicitation #"} {item.solicitationNumber}
              </span>
            )}
            {item.agency && (
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <BuildingIcon size={15} className="shrink-0 text-[#764827]" />
                <span>{item.agency}</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 text-[#594436]">
              <MapPinIcon size={15} className="shrink-0 text-[#764827]" />
              <span>{placeDisplay}</span>
            </span>
          </div>
        </div>
      </section>

      {/* Main 8/4 Two-Column Body */}
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-7 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left Column (Main Content) */}
        <div className="min-w-0 space-y-6 lg:col-span-8">
          {/* Prominent Official Source Action Banner */}
          {safeSamUrl && (
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#cbb8a0] bg-[#2b1d14] p-5 text-[#fbf7f2]">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#e7ba8c]">
                  {isUsaspending
                    ? "Official USAspending Award Record"
                    : "Official Procurement Record"}
                </p>
                <p className="mt-1 text-sm text-[#decbb7]">
                  {isUsaspending
                    ? "Inspect obligation history, incumbent recipient profile, and federal award transactions directly on USAspending.gov."
                    : "Review full Statement of Work (SOW), attachments, and official amendments directly on SAM.gov."}
                </p>
              </div>
              <a
                href={safeSamUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-full bg-[#b3743c] px-5 py-2.5 text-sm font-semibold text-[#ffffff] transition-colors hover:bg-[#9c612e]"
              >
                <span>
                  {isUsaspending
                    ? "View Official USAspending Award"
                    : "View Official SAM.gov Notice"}
                </span>
                <ExternalLinkIcon size={15} />
              </a>
            </section>
          )}

          {/* Overview */}
          <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-[#1f140e]">
              {isUsaspending
                ? "Expiring Contract & Re-compete Signal"
                : "Solicitation Overview"}
            </h2>
            {item.overview ? (
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#3f2d22] sm:text-base">
                {item.overview}
              </p>
            ) : (
              <p className="mt-3 text-sm text-[#594436]">
                {isUsaspending
                  ? "No additional award narrative was supplied in the USAspending extract. Open the official USAspending.gov award link for transaction details."
                  : "No summary description was included in the SAM.gov CSV extract. Please open the official SAM.gov notice link to view attached solicitation files."}
              </p>
            )}
            <p className="mt-4 border-t border-[#f0e7da] pt-3 text-xs text-[#594436]">
              Informational reference only: GrabGrant is an independent private
              platform and is not affiliated with SAM.gov, USAspending.gov, or any
              U.S. government contracting agency.
            </p>
          </section>

          {/* Agency Hierarchy */}
          <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-[#1f140e]">
              Agency &amp; Contracting Hierarchy
            </h2>
            <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[#f0e7da] bg-[#faf6f0] p-3.5">
                <dt className="text-xs font-medium text-[#594436]">
                  Department / Independent Agency
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#1f140e]">
                  {item.agency || "Not specified"}
                </dd>
              </div>
              <div className="rounded-xl border border-[#f0e7da] bg-[#faf6f0] p-3.5">
                <dt className="text-xs font-medium text-[#594436]">Sub-Tier</dt>
                <dd className="mt-1 text-sm font-semibold text-[#1f140e]">
                  {item.subTier || "Not specified"}
                </dd>
              </div>
              <div className="rounded-xl border border-[#f0e7da] bg-[#faf6f0] p-3.5">
                <dt className="text-xs font-medium text-[#594436]">
                  Contracting Office
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#1f140e]">
                  {item.office || "Not specified"}
                </dd>
              </div>
              <div className="rounded-xl border border-[#f0e7da] bg-[#faf6f0] p-3.5">
                <dt className="text-xs font-medium text-[#594436]">
                  {isUsaspending ? "Award Record Key" : "SAM Notice ID"}
                </dt>
                <dd className="mt-1 break-all font-mono text-xs font-semibold text-[#3f2d22]">
                  {item.noticeId}
                </dd>
              </div>
            </dl>
          </section>

          {/* NAICS & Set-Aside Classification */}
          <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-[#1f140e]">
              Industry Classification &amp; Set-Aside Details
            </h2>
            <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[#f0e7da] bg-[#faf6f0] p-3.5">
                <dt className="text-xs font-medium text-[#594436]">NAICS Code</dt>
                <dd className="mt-1 font-mono text-sm font-semibold text-[#1f140e]">
                  {item.naicsCode || "Not specified"}
                </dd>
              </div>
              <div className="rounded-xl border border-[#f0e7da] bg-[#faf6f0] p-3.5">
                <dt className="text-xs font-medium text-[#594436]">
                  Industry Category
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#5c371d]">
                  {item.industryCategory || "General Procurement"}
                </dd>
              </div>
              <div className="rounded-xl border border-[#f0e7da] bg-[#faf6f0] p-3.5">
                <dt className="text-xs font-medium text-[#594436]">Set-Aside</dt>
                <dd className="mt-1 text-sm font-semibold text-[#1f140e]">
                  {setAsideDisplay}
                </dd>
              </div>
              <div className="rounded-xl border border-[#f0e7da] bg-[#faf6f0] p-3.5">
                <dt className="text-xs font-medium text-[#594436]">
                  Set-Aside Code
                </dt>
                <dd className="mt-1 font-mono text-sm font-semibold text-[#3f2d22]">
                  {item.setAsideCode || "NONE"}
                </dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Right Sidebar (Dates, Location, Contracting Contact) */}
        <aside className="space-y-5 lg:col-span-4">
          {/* Dates & Deadline Countdown */}
          <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[#764827]">
              Key Dates &amp; Deadline
            </h2>

            {countdown && (
              <div
                className={`mt-3 rounded-xl border px-3.5 py-2.5 text-sm font-semibold ${
                  countdown.tone === "urgent"
                    ? "border-amber-300 bg-amber-50 text-amber-950"
                    : countdown.tone === "closed"
                      ? "border-[#d4c1aa] bg-[#f3ece2] text-[#594436]"
                      : "border-emerald-200 bg-emerald-50 text-emerald-950"
                }`}
              >
                {countdown.label}
              </div>
            )}

            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-xs text-[#594436]">
                  {isUsaspending
                    ? "Period of Performance End Date"
                    : "Response Deadline"}
                </dt>
                <dd className="mt-0.5 flex items-center gap-1.5 font-semibold text-[#1f140e]">
                  <CalendarIcon size={14} className="shrink-0 text-[#764827]" />
                  <span>
                    {deadlineStr ||
                      (isUsaspending
                        ? "Check official USAspending award"
                        : "Check official SAM.gov notice")}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#594436]">
                  {isUsaspending ? "Initial Award Date" : "Posted Date"}
                </dt>
                <dd className="mt-0.5 font-medium text-[#3f2d22]">
                  {postedStr || "Not specified"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#594436]">Notice Type</dt>
                <dd className="mt-0.5 inline-flex items-center gap-1.5 font-medium text-[#3f2d22]">
                  <BriefcaseIcon size={13} className="shrink-0 text-[#764827]" />
                  <span>{item.noticeType || "Contract Notice"}</span>
                </dd>
              </div>
            </dl>

            {safeSamUrl && (
              <a
                href={safeSamUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full bg-[#5c371d] px-4 py-2.5 text-sm font-semibold text-[#ffffff] transition-colors hover:bg-[#462915]"
              >
                <span>
                  {isUsaspending
                    ? "View Official USAspending Award"
                    : "View Official SAM.gov Notice"}
                </span>
                <ExternalLinkIcon size={14} />
              </a>
            )}
          </div>

          {/* Place of Performance */}
          <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[#764827]">
              Place of Performance
            </h2>
            <dl className="mt-3 space-y-2.5 text-sm">
              <div>
                <dt className="text-xs text-[#594436]">City</dt>
                <dd className="mt-0.5 font-medium text-[#1f140e]">
                  {item.popCity || "Not specified"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#594436]">State / Territory</dt>
                <dd className="mt-0.5 font-medium text-[#1f140e]">
                  {item.stateName
                    ? item.popState && item.stateName !== item.popState
                      ? `${item.stateName} (${item.popState})`
                      : item.stateName
                    : item.popState || "Not specified"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#594436]">ZIP / Postal Code</dt>
                <dd className="mt-0.5 font-mono text-xs font-medium text-[#3f2d22]">
                  {item.popZip || "Not specified"}
                </dd>
              </div>
            </dl>
          </div>

          {/* Primary Contracting Officer Contact */}
          <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[#764827]">
              Primary Contracting Officer Contact
            </h2>
            <dl className="mt-3 space-y-3 text-sm">
              <div>
                <dt className="text-xs text-[#594436]">Contact Name</dt>
                <dd className="mt-0.5 break-words font-medium text-[#1f140e]">
                  {item.primaryContact.name ||
                    (isUsaspending
                      ? "See USAspending / agency contracting office"
                      : "Listed on official SAM.gov notice")}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#594436]">Email</dt>
                <dd className="mt-0.5 break-all">
                  {hasMailto ? (
                    <a
                      href={`mailto:${item.primaryContact.email}`}
                      className="font-medium text-[#5c371d] underline hover:text-[#462915]"
                    >
                      {item.primaryContact.email}
                    </a>
                  ) : (
                    <span className="text-xs text-[#594436]">Not listed</span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#594436]">Phone</dt>
                <dd className="mt-0.5">
                  {sanitizedTelHref && item.primaryContact.phone ? (
                    <a
                      href={sanitizedTelHref}
                      className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#5c371d] underline hover:text-[#462915]"
                    >
                      <PhoneIcon size={13} className="shrink-0" />
                      <span>{item.primaryContact.phone}</span>
                    </a>
                  ) : (
                    <span className="text-xs text-[#594436]">Not listed</span>
                  )}
                </dd>
              </div>
            </dl>
          </div>

          {/* SAM.gov Registration Readiness Shortcut */}
          <div className="rounded-2xl border border-[#d6c5af] bg-[#f3ece2] p-5">
            <p className="text-sm font-semibold text-[#1f140e]">
              Preparing to bid on SAM.gov?
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#594436]">
              Federal contract awards require an active SAM.gov Entity
              Registration (UEI) and CAGE code before submission.
            </p>
            <Link
              href="/dashboard/readiness"
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#5c371d] underline hover:text-[#462915]"
            >
              <span>Open SAM.gov UEI Readiness Checklist →</span>
            </Link>
          </div>
        </aside>
      </div>
    </article>
  );
}

export default function RfpDetailPage(props: PageProps<"/rfps/[slug]">) {
  return (
    <div className="flex min-h-screen flex-col bg-[#faf6f0] text-[#1f140e]">
      <Suspense fallback={<div className="h-[60px] w-full border-b border-[#4c3525] bg-[#231710]" />}>
        <SiteHeader />
      </Suspense>
      <main className="flex-1">
        <Suspense fallback={<RfpDetailSkeleton />}>
          <RfpDetailContent params={props.params} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
