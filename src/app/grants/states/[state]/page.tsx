import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import OpportunityCard from "@/components/opportunities/OpportunityCard";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  ArrowRightIcon,
  BriefcaseIcon,
  BuildingIcon,
  CalculatorIcon,
  ChevronLeftIcon,
  ExternalLinkIcon,
  MapPinIcon,
  PhoneIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import {
  resolveUsStateFromSlug,
  US_STATE_HUB_ENTRIES,
} from "@/config/geography/us-states";
import { formatIsoDate, isSafeHttpUrl } from "@/lib/formatting/display";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";
import { buildWebOrCollectionPageJsonLd } from "@/lib/seo/schema";
import { getCachedStateHubData } from "@/services/platform/state-hub.service";

export function generateStaticParams() {
  return US_STATE_HUB_ENTRIES.map((s) => ({ state: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ state: string }>;
}): Promise<Metadata> {
  const { state } = await params;
  const resolved = resolveUsStateFromSlug(state);
  if (!resolved) {
    notFound();
  }

  return buildPublicPageMetadata({
    pathname: resolved.href,
    title: `Grants & Funding in ${resolved.name} (${resolved.code})`,
    description: `Explore state grants, federal aid, local offices, and open SAM.gov funding in ${resolved.name} (${resolved.code}). Check 2026 eligibility rules and direct .gov portals free.`,
  });
}

async function StateHubLiveContent({
  stateCode,
  stateName,
}: {
  stateCode: string;
  stateName: string;
}) {
  const data = await getCachedStateHubData(stateCode);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
      {/* Live Summary Strip */}
      <dl className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4">
          <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#8a572a]">
            {stateName}-Specific
          </dt>
          <dd className="mt-1 text-2xl font-bold text-[#1f140e]">
            {data.stateProgramCount.toLocaleString("en-US")}
          </dd>
          <p className="mt-0.5 text-[11px] text-[#594436]">State &amp; local programs</p>
        </div>
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4">
          <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#8a572a]">
            Nationwide Federal
          </dt>
          <dd className="mt-1 text-2xl font-bold text-[#1f140e]">
            {data.nationwideCount.toLocaleString("en-US")}
          </dd>
          <p className="mt-0.5 text-[11px] text-[#594436]">Available in {stateCode}</p>
        </div>
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4">
          <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#8a572a]">
            Open SAM.gov RFPs
          </dt>
          <dd className="mt-1 text-2xl font-bold text-[#1f140e]">
            {data.openRfpCount.toLocaleString("en-US")}
          </dd>
          <p className="mt-0.5 text-[11px] text-[#594436]">Active solicitations</p>
        </div>
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4">
          <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#8a572a]">
            Local Help Offices
          </dt>
          <dd className="mt-1 text-2xl font-bold text-[#1f140e]">
            {data.localOfficeCount.toLocaleString("en-US")}
          </dd>
          <p className="mt-0.5 text-[11px] text-[#594436]">Verified portals</p>
        </div>
      </dl>

      {/* Category Shortcuts */}
      {data.topCategories.length > 0 ? (
        <section aria-labelledby="state-categories-heading" className="space-y-3">
          <h2 id="state-categories-heading" className="text-lg font-semibold text-[#1f140e]">
            Top Funding Categories Available in {stateName}
          </h2>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {data.topCategories.map((cat) => (
              <Link
                key={cat.code}
                href={`${cat.href}?state=${stateCode}`}
                className="flex items-center justify-between rounded-xl border border-[#e4d8c8] bg-[#ffffff] px-4 py-3 text-xs font-medium text-[#1f140e] transition-colors hover:border-[#b3743c] hover:text-[#8a572a]"
              >
                <span className="truncate pr-2">{cat.name}</span>
                <span className="shrink-0 rounded-full bg-[#faf6f0] px-2 py-0.5 font-mono text-[11px] text-[#5c371d]">
                  {cat.count}
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* State-Specific Grants & Programs */}
      <section aria-labelledby="state-programs-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#8a572a]">
              Verified State &amp; Regional Programs
            </p>
            <h2 id="state-programs-heading" className="mt-1 text-xl font-semibold text-[#1f140e]">
              Grants &amp; Assistance Programs in {stateName}
            </h2>
          </div>
          <Link
            href={`/grants/finder?state=${stateCode}&stateOnly=1`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8a572a] hover:underline"
          >
            <span>See all {data.stateProgramCount} {stateCode}-specific programs</span>
            <ArrowRightIcon size={13} />
          </Link>
        </div>

        {data.stateItems.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {data.stateItems.map((item) => (
              <OpportunityCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6 text-sm text-[#594436]">
            No standalone {stateName}-only entries are queued right now—use the{" "}
            <Link href={`/grants/finder?state=${stateCode}`} className="font-semibold text-[#8a572a] underline">
              Aid &amp; Grant Matcher for {stateName}
            </Link>{" "}
            or browse the nationwide federal programs below that cover {stateName} residents and organizations.
          </div>
        )}
      </section>

      {/* Nationwide Federal Programs Applicable in This State */}
      {data.nationwideItems.length > 0 ? (
        <section aria-labelledby="federal-for-state-heading" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#8a572a]">
                Federal Coverage in {stateName}
              </p>
              <h2 id="federal-for-state-heading" className="mt-1 text-xl font-semibold text-[#1f140e]">
                Nationwide Grants &amp; Benefits Open in {stateCode}
              </h2>
            </div>
            <Link
              href={`/grants/finder?state=${stateCode}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8a572a] hover:underline"
            >
              <span>Search all {stateName} + federal matches</span>
              <ArrowRightIcon size={13} />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {data.nationwideItems.map((item) => (
              <OpportunityCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Open SAM.gov Federal RFPs in This State */}
      {data.openRfps.length > 0 ? (
        <section aria-labelledby="state-rfps-heading" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#8a572a]">
                SAM.gov Procurement &amp; Contracts
              </p>
              <h2 id="state-rfps-heading" className="mt-1 text-xl font-semibold text-[#1f140e]">
                Open Federal RFPs in {stateName}
              </h2>
            </div>
            <Link
              href={`/rfps?popState=${stateCode}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8a572a] hover:underline"
            >
              <span>View all {data.openRfpCount} {stateCode} solicitations</span>
              <ArrowRightIcon size={13} />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {data.openRfps.map((rfp) => (
              <Link
                key={rfp.slug}
                href={`/rfps/${rfp.slug}`}
                className="flex flex-col justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4 transition-colors hover:border-[#b3743c]"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-[#8a572a]">
                    <span className="inline-flex items-center gap-1">
                      <BriefcaseIcon size={12} />
                      <span>{rfp.noticeType || "Solicitation"}</span>
                    </span>
                    {rfp.responseDeadline ? (
                      <span>Due {formatIsoDate(rfp.responseDeadline)}</span>
                    ) : null}
                  </div>
                  <h3 className="mt-1.5 line-clamp-2 text-sm font-semibold text-[#1f140e]">
                    {rfp.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#594436]">
                    {rfp.agency}
                    {rfp.popCity ? ` · ${rfp.popCity}, ${stateCode}` : ""}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-[#f0e7da] pt-2.5 text-[11px] text-[#5c371d]">
                  <span className="font-mono">{rfp.solicitationNumber || "SAM.gov"}</span>
                  <span className="font-semibold text-[#8a572a]">Inspect RFP →</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* Local Assistance Offices */}
      {data.localOffices.length > 0 ? (
        <section aria-labelledby="state-offices-heading" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#8a572a]">
                In-Person &amp; Local Offices
              </p>
              <h2 id="state-offices-heading" className="mt-1 text-xl font-semibold text-[#1f140e]">
                Verified Assistance Offices in {stateName}
              </h2>
            </div>
            <Link
              href={`/grants/local-help?state=${stateCode}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8a572a] hover:underline"
            >
              <span>Browse all {data.localOfficeCount} offices in {stateCode}</span>
              <ArrowRightIcon size={13} />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
            {data.localOffices.map((office) => (
              <div
                key={office.id}
                className="flex flex-col justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4"
              >
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#8a572a]">
                    <BuildingIcon size={12} />
                    <span>{office.providerType}</span>
                  </div>
                  <h3 className="mt-1 text-sm font-semibold text-[#1f140e]">
                    {office.name}
                  </h3>
                  {(office.city || office.county) ? (
                    <p className="mt-1 text-xs text-[#594436]">
                      {[office.city, office.county, stateCode].filter(Boolean).join(", ")}
                    </p>
                  ) : null}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-[#f0e7da] pt-2.5 text-xs">
                  {office.phone ? (
                    <a
                      href={`tel:${office.phone.replace(/[^+\d]/g, "")}`}
                      className="inline-flex items-center gap-1 font-medium text-[#3f2d22] hover:text-[#8a572a]"
                    >
                      <PhoneIcon size={12} />
                      <span>{office.phone}</span>
                    </a>
                  ) : null}
                  {isSafeHttpUrl(office.officialUrl) ? (
                    <a
                      href={office.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#8a572a] hover:underline"
                    >
                      <span>Official Portal</span>
                      <ExternalLinkIcon size={12} />
                    </a>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Calculators + Adjacent Navigation */}
      <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <h2 className="text-base font-semibold text-[#1f140e]">
              Estimate {stateName} Program Eligibility in Seconds
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#594436] sm:text-sm">
              Check 2026–2027 Federal Poverty Level thresholds (adjusted automatically for{" "}
              {stateCode === "AK" || stateCode === "HI" ? stateName : "contiguous US states"}), IRS EITC rules, VA &amp; disability limits, and Pell Grant formulas before applying on official portals.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href={`/grants/calculators?state=${stateCode}`}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#b3743c] px-4 py-2 text-xs font-semibold text-[#ffffff] hover:bg-[#9c612e]"
            >
              <CalculatorIcon size={14} />
              <span>Run {stateCode} Calculators</span>
            </Link>
            <Link
              href="/grants/states"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#d6c5af] bg-[#faf6f0] px-4 py-2 text-xs font-semibold text-[#3f2d22] hover:border-[#b3743c]"
            >
              <span>Browse All 50 States</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export default async function StateDetailPage({
  params,
}: {
  params: Promise<{ state: string }>;
}) {
  const { state } = await params;
  const resolved = resolveUsStateFromSlug(state);
  if (!resolved) {
    notFound();
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f3ede2] text-[#1f140e]">
      <JsonLd
        data={buildWebOrCollectionPageJsonLd({
          pageType: "CollectionPage",
          pathname: resolved.href,
          name: `Grants & Funding in ${resolved.name} (${resolved.code})`,
          description: `State-administered grants, nationwide federal programs, local offices, and open SAM.gov RFPs available in ${resolved.name}.`,
          breadcrumbs: [
            { name: "Home", pathname: "/" },
            { name: "Browse by State", pathname: "/grants/states" },
            { name: resolved.name, pathname: resolved.href },
          ],
        })}
      />
      <Suspense fallback={<div className="h-[60px] w-full border-b border-[#4c3525] bg-[#231710]" />}>
        <SiteHeader />
      </Suspense>

      <section className="relative overflow-hidden bg-[#2b1d14] text-[#fbf7f2]">
        <div className="mx-auto max-w-7xl px-4 pb-8 pt-6 sm:px-6 sm:pb-10 sm:pt-8 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#decbb7]">
            <Link
              href="/grants/states"
              className="inline-flex items-center gap-1.5 font-medium transition-colors hover:text-[#fbf7f2]"
            >
              <ChevronLeftIcon size={14} />
              <span>All 50 US States &amp; DC</span>
            </Link>
            <div className="flex items-center gap-3">
              <Link href="/grants/finder" className="text-[#e7ba8c] hover:underline">
                Full Aid Matcher →
              </Link>
              <Link href={`/grants/local-help?state=${resolved.code}`} className="text-[#e7ba8c] hover:underline">
                {resolved.code} Local Help →
              </Link>
            </div>
          </div>

          <div className="mt-4 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#563d2b] bg-[#241811] px-3 py-1 text-xs font-medium text-[#e7ba8c]">
              <MapPinIcon size={13} />
              <span>{resolved.name} ({resolved.code}) · Official Public Sources</span>
            </div>
            <h1 className="mt-2.5 text-3xl font-semibold tracking-tight text-[#fbf7f2] sm:text-4xl">
              Grants &amp; Public Funding in {resolved.name}
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#decbb7] sm:text-base">
              Review state-specific grants, nationwide federal programs open in {resolved.name}, active SAM.gov contracts, and local assistance offices — free with direct official portals.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 text-[11px] text-[#decbb7]">
              <ShieldCheckIcon size={13} className="text-[#e7ba8c]" />
              <span>Independent private platform — always free to view public links, with zero middleman fees.</span>
            </div>
          </div>
        </div>
      </section>

      <main className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
              <div className="h-96 animate-pulse rounded-2xl bg-[#ffffff]" />
            </div>
          }
        >
          <StateHubLiveContent
            stateCode={resolved.code}
            stateName={resolved.name}
          />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}
