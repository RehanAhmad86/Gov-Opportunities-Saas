import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import OpportunityCard from "@/components/opportunities/OpportunityCard";
import {
  ArrowRightIcon,
  CalculatorIcon,
  CheckCircleIcon,
  ChevronLeftIcon,
  FileListIcon,
  MapPinIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import {
  getPlaybookBySlug,
  USE_CASE_PLAYBOOKS,
  type UseCasePlaybook,
} from "@/config/use-cases/use-case-playbooks";
import {
  FREE_PREVIEW_LIMIT,
  hasPaidPlanAccess,
  redactOpportunityListItem,
} from "@/lib/auth/content-access";
import { getCurrentUser } from "@/lib/auth/session";
import { queryCrossCategoryFinder } from "@/services/platform/discovery-hub.service";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";
import { buildWebOrCollectionPageJsonLd } from "@/lib/seo/schema";

export function generateStaticParams() {
  return USE_CASE_PLAYBOOKS.map((playbook) => ({ role: playbook.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ role: string }>;
}): Promise<Metadata> {
  const { role } = await params;
  const playbook = getPlaybookBySlug(role);
  if (!playbook) {
    notFound();
  }
  return buildPublicPageMetadata({
    pathname: `/grants/use-cases/${playbook.slug}`,
    title: `Grants & Aid for ${playbook.shortTitle}`,
    description: playbook.heroSummary,
  });
}

function PlaybookMatchesSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, idx) => (
        <div key={idx} className="h-64 animate-pulse rounded-2xl bg-[#ffffff]" />
      ))}
    </div>
  );
}

async function PlaybookLiveMatches({ playbook }: { playbook: UseCasePlaybook }) {
  await connection();
  const user = (await getCurrentUser())?.user ?? null;
  const isPaid = hasPaidPlanAccess(user);
  const data = await queryCrossCategoryFinder({
    audience: playbook.finderFilters.audience ?? "",
    goal: playbook.finderFilters.goal,
    page: 1,
    limit: isPaid ? 9 : FREE_PREVIEW_LIMIT,
  });

  const visibleItems = data.items
    .slice(0, isPaid ? 9 : FREE_PREVIEW_LIMIT)
    .map((item) => redactOpportunityListItem(item, user));

  const finderParams = new URLSearchParams();
  if (playbook.finderFilters.goal) {
    finderParams.set("goal", playbook.finderFilters.goal);
  }
  if (playbook.finderFilters.audience) {
    finderParams.set("audience", playbook.finderFilters.audience);
  }
  const fullFinderHref = `/grants/finder?${finderParams.toString()}`;

  return (
    <section aria-labelledby="playbook-live-matches-heading" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#8a572a]">
            Live Cross-Category Matches
          </p>
          <h2
            id="playbook-live-matches-heading"
            className="mt-1 text-2xl font-semibold text-[#241811]"
          >
            {data.pagination.total} Active Programs Matched
          </h2>
        </div>

        <Link
          href={fullFinderHref}
          className="inline-flex items-center gap-2 rounded-full bg-[#241811] px-4 py-2 text-xs font-semibold text-[#fbf7f2] transition-colors hover:bg-[#3c291d]"
        >
          <span>Filter All {data.pagination.total} in Aid Matcher</span>
          <ArrowRightIcon size={13} />
        </Link>
      </div>

      {visibleItems.length === 0 ? (
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-8 text-center text-sm text-[#5c4a3d]">
          No programs matched right now. Try browsing all categories in the Aid Matcher.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {visibleItems.map((item) => (
            <OpportunityCard key={item.id} item={item} isGuestUser={!user} />
          ))}
        </div>
      )}
    </section>
  );
}

export default async function UseCasePlaybookPage({
  params,
}: {
  params: Promise<{ role: string }>;
}) {
  const { role } = await params;
  const playbook = getPlaybookBySlug(role);

  if (!playbook) {
    notFound();
  }

  const fullFinderParams = new URLSearchParams();
  fullFinderParams.set("goal", playbook.finderFilters.goal);
  if (playbook.finderFilters.audience) {
    fullFinderParams.set("audience", playbook.finderFilters.audience);
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f3ede2]">
      <JsonLd
        data={buildWebOrCollectionPageJsonLd({
          pageType: "CollectionPage",
          pathname: `/grants/use-cases/${playbook.slug}`,
          name: `Grants & Aid for ${playbook.shortTitle}`,
          description: playbook.heroSummary,
          breadcrumbs: [
            { name: "Home", pathname: "/" },
            { name: "Use-Case Guides", pathname: "/grants/use-cases" },
            {
              name: playbook.shortTitle,
              pathname: `/grants/use-cases/${playbook.slug}`,
            },
          ],
        })}
      />
      <SiteHeader />

      {/* Dark Hero */}
      <section className="relative overflow-hidden bg-[#2b1d14] text-[#fbf7f2]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-[#b3743c] opacity-20 blur-3xl"
        />
        <div className="relative mx-auto max-w-7xl px-4 pb-9 pt-6 sm:px-6 sm:pb-11 sm:pt-8 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#decbb7]">
            <Link
              href="/grants/use-cases"
              className="inline-flex items-center gap-1.5 font-medium transition-colors hover:text-[#fbf7f2]"
            >
              <ChevronLeftIcon size={14} />
              <span>All Use-Case Playbooks</span>
            </Link>
            <Link
              href="/"
              className="font-medium text-[#e7ba8c] hover:underline"
            >
              Home →
            </Link>
          </div>

          <div className="mt-5 max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#e7ba8c]">
              {playbook.subtitle}
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#fbf7f2] sm:text-4xl">
              {playbook.title}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#decbb7] sm:text-base">
              {playbook.heroSummary}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href={playbook.calculatorHref}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#b3743c] px-5 py-2 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#9c612e] sm:text-sm"
              >
                <CalculatorIcon size={15} />
                <span>{playbook.calculatorLabel}</span>
              </Link>

              <Link
                href={`/grants/local-help?${encodeURIComponent(playbook.localHelpCategory) ? `category=${encodeURIComponent(playbook.localHelpCategory)}` : ""}`}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#6e4b31] bg-[#241811] px-5 py-2 text-xs font-semibold text-[#fbf7f2] transition-colors hover:bg-[#3c291d] sm:text-sm"
              >
                <MapPinIcon size={15} className="text-[#e7ba8c]" />
                <span>{playbook.localHelpLabel}</span>
              </Link>

              <Link
                href={`/grants/finder?${fullFinderParams.toString()}`}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#563d2b] px-4 py-2 text-xs font-semibold text-[#e7ba8c] transition-colors hover:bg-[#3c291d] sm:text-sm"
              >
                <span>Open Full Finder</span>
                <ArrowRightIcon size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {/* Document Readiness Checklist + Related Categories */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6 lg:col-span-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#8a572a]">
              <FileListIcon size={15} />
              <span>Intake Document Checklist</span>
            </div>
            <h2 className="mt-1 text-lg font-semibold text-[#241811]">
              Documents to Prepare Before Applying
            </h2>
            <ul className="mt-4 space-y-3">
              {playbook.checklist.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-[#5c4a3d]"
                >
                  <CheckCircleIcon
                    size={16}
                    className="mt-0.5 shrink-0 text-[#8a572a]"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#8a572a]">
                Core Domains in This Playbook
              </p>
              <h2 className="mt-1 text-lg font-semibold text-[#241811]">
                Related Category Hubs
              </h2>
              <div className="mt-4 space-y-2">
                {playbook.relatedCategories.map((cat) => (
                  <Link
                    key={cat.href}
                    href={cat.href}
                    className="flex items-center justify-between rounded-xl border border-[#e4d8c8] bg-[#faf7f2] px-3.5 py-2.5 text-sm font-medium text-[#241811] transition-colors hover:border-[#b3743c] hover:text-[#8a572a]"
                  >
                    <span>{cat.label}</span>
                    <ArrowRightIcon size={14} className="text-[#8a572a]" />
                  </Link>
                ))}
              </div>
            </div>

            <Link
              href="/grants/alerts"
              className="mt-5 inline-flex items-center justify-between rounded-xl bg-[#f7efe3] px-3.5 py-2.5 text-xs font-semibold text-[#8a572a] hover:bg-[#efe1ce]"
            >
              <span>Track Upcoming Deadlines &amp; Policy Alerts</span>
              <ArrowRightIcon size={13} />
            </Link>
          </div>
        </div>

        {/* Track B Federal Compliance Sequence (Shown for Businesses & Nonprofits) */}
        {playbook.complianceTrack ? (
          <section className="rounded-2xl border border-[#d4b08a] bg-[#fbf7f2] p-6 shadow-xs sm:p-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#b3743c]/40 bg-[#f7efe3] px-3 py-1 text-xs font-semibold text-[#8a572a]">
              <ShieldCheckIcon size={14} />
              <span>{playbook.complianceTrack.badge}</span>
            </div>
            <h2 className="mt-3 text-xl font-semibold text-[#241811] sm:text-2xl">
              {playbook.complianceTrack.heading}
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              {playbook.complianceTrack.steps.map((step) => (
                <div
                  key={step.title}
                  className="rounded-xl border border-[#e4d8c8] bg-[#ffffff] p-4"
                >
                  <span className="inline-block rounded-full bg-[#241811] px-2.5 py-0.5 text-[11px] font-semibold text-[#e7ba8c]">
                    {step.timing}
                  </span>
                  <h3 className="mt-2.5 text-sm font-semibold text-[#241811]">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#5c4a3d]">
                    {step.detail}
                  </p>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Live Matched Programs */}
        <Suspense fallback={<PlaybookMatchesSkeleton />}>
          <PlaybookLiveMatches playbook={playbook} />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}
