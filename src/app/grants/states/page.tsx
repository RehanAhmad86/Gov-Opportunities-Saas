import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import { JsonLd } from "@/components/seo/JsonLd";
import UsStatesChoroplethMap from "@/components/states/UsStatesChoroplethMap";
import {
  ArrowRightIcon,
  CalculatorIcon,
  ChevronLeftIcon,
  MapPinIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";
import { buildWebOrCollectionPageJsonLd } from "@/lib/seo/schema";
import { getCachedAllStateHubSummaries } from "@/services/platform/state-hub.service";

export const metadata: Metadata = buildPublicPageMetadata({
  pathname: "/grants/states",
  title: "US Grants & Funding by State (50 States)",
  description:
    "Pick your US state or DC to browse state grants, federal funding programs, local assistance offices, and open federal RFPs with official links.",
});

async function StatesIndexBody() {
  const { totalNationwide, totalOpenRfps, states } =
    await getCachedAllStateHubSummaries();

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e4d8c8] bg-[#ffffff] px-5 py-4 text-xs text-[#3f2d22]">
        <div className="flex flex-wrap items-center gap-4">
          <span>
            <strong className="text-[#1f140e]">{states.length}</strong> US states &amp; DC hubs
          </span>
          <span className="text-[#cbb8a0]">|</span>
          <span>
            <strong className="text-[#1f140e]">{totalNationwide.toLocaleString("en-US")}</strong> nationwide federal programs also apply per state
          </span>
          <span className="text-[#cbb8a0]">|</span>
          <span>
            <strong className="text-[#1f140e]">{totalOpenRfps.toLocaleString("en-US")}</strong> open state-tagged federal RFPs
          </span>
        </div>
        <Link
          href="/grants/finder"
          className="inline-flex items-center gap-1.5 font-semibold text-[#8a572a] hover:underline"
        >
          <span>Filter all programs nationwide</span>
          <ArrowRightIcon size={13} />
        </Link>
      </div>

      <UsStatesChoroplethMap states={states} />

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {states.map((st) => (
          <Link
            key={st.code}
            href={st.href}
            className="group flex flex-col justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4 transition-all hover:border-[#b3743c] hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1f140e] group-hover:text-[#8a572a]">
                  <MapPinIcon size={14} className="shrink-0 text-[#b3743c]" />
                  <span>{st.name}</span>
                </span>
                <span className="rounded-md bg-[#faf6f0] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#5c371d]">
                  {st.code}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] text-[#594436]">
                <span className="rounded-full border border-[#efe4d4] bg-[#faf6f0] px-2 py-0.5">
                  {st.stateProgramCount} state programs
                </span>
                {st.openRfpCount > 0 ? (
                  <span className="rounded-full border border-[#efe4d4] bg-[#faf6f0] px-2 py-0.5">
                    {st.openRfpCount} open RFPs
                  </span>
                ) : null}
                {st.localOfficeCount > 0 ? (
                  <span className="rounded-full border border-[#efe4d4] bg-[#faf6f0] px-2 py-0.5">
                    {st.localOfficeCount} local offices
                  </span>
                ) : null}
              </div>
            </div>

            <div className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[#8a572a] group-hover:underline">
              <span>Explore {st.name} grants</span>
              <ArrowRightIcon size={12} />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function AllStatesGrantsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f3ede2] text-[#1f140e]">
      <JsonLd
        data={buildWebOrCollectionPageJsonLd({
          pageType: "CollectionPage",
          pathname: "/grants/states",
          name: "US Grants & Public Funding by State (All 50 States + DC)",
          description:
            "Browse US grants, state funding programs, federal benefits, local assistance offices, and open federal RFPs across all 50 US states and DC.",
          breadcrumbs: [
            { name: "Home", pathname: "/" },
            { name: "Browse by State", pathname: "/grants/states" },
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
              href="/"
              className="inline-flex items-center gap-1.5 font-medium transition-colors hover:text-[#fbf7f2]"
            >
              <ChevronLeftIcon size={14} />
              <span>Back to GrabGrant Home</span>
            </Link>
            <div className="flex items-center gap-3">
              <Link href="/grants/calculators" className="text-[#e7ba8c] hover:underline">
                Eligibility Calculators →
              </Link>
              <Link href="/rfps" className="text-[#e7ba8c] hover:underline">
                Federal RFPs →
              </Link>
            </div>
          </div>

          <div className="mt-4 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#563d2b] bg-[#241811] px-3 py-1 text-xs font-medium text-[#e7ba8c]">
              <ShieldCheckIcon size={13} />
              <span>All 50 US States &amp; District of Columbia</span>
            </div>
            <h1 className="mt-2.5 text-3xl font-semibold tracking-tight text-[#fbf7f2] sm:text-4xl">
              US Grants &amp; Funding Programs by State
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#decbb7] sm:text-base">
              Select your state to inspect state-administered grants, nationwide federal programs, nearby assistance offices, and open federal solicitations with direct official portals.
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <Link
                href="/grants/finder"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#b3743c] px-4 py-2 text-xs font-semibold text-[#ffffff] hover:bg-[#9c612e]"
              >
                <span>Open Aid &amp; Grant Matcher</span>
                <ArrowRightIcon size={13} />
              </Link>
              <Link
                href="/grants/calculators"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#6e4b31] bg-[#241811] px-4 py-2 text-xs font-semibold text-[#fbf7f2] hover:bg-[#362418]"
              >
                <CalculatorIcon size={14} />
                <span>2026 Eligibility Calculators</span>
              </Link>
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
          <StatesIndexBody />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}
