import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import GlobalFundingWorkspace from "@/components/global-funding/GlobalFundingWorkspace";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  BuildingIcon,
  ChevronLeftIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";
import { buildWebOrCollectionPageJsonLd } from "@/lib/seo/schema";
import {
  parseGlobalFundingQueryParams,
  queryGlobalFundingOpportunities,
} from "@/services/global-funding/global-funding-query.service";

export async function generateMetadata(
  props: PageProps<"/global-funding">
): Promise<Metadata> {
  return buildPublicPageMetadata({
    pathname: "/global-funding",
    title: "Global Development Grants & Institutional Tenders",
    description:
      "Browse open development bank grants, technical cooperation programs, open procurement bids, and international public sector tenders by region and sector free.",
    searchParams: await props.searchParams,
    allowPurePagination: true,
  });
}

function GlobalFundingSkeleton() {
  return (
    <div className="space-y-5">
      <div className="h-44 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff]" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-72 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff]"
          />
        ))}
      </div>
    </div>
  );
}

async function GlobalFundingLiveBody({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const sp = await searchParams;

  const raw: Record<string, string | undefined> = {};
  for (const [key, val] of Object.entries(sp)) {
    raw[key] = Array.isArray(val) ? val[0] : val;
  }

  const initialFilters = parseGlobalFundingQueryParams(raw);
  const data = await queryGlobalFundingOpportunities(initialFilters);

  return (
    <GlobalFundingWorkspace
      initialFilters={initialFilters}
      initialItems={data.items}
      initialPagination={data.pagination}
      initialFacetOptions={data.filters}
    />
  );
}

export default function GlobalFundingPage(
  props: PageProps<"/global-funding">
) {
  return (
    <div className="flex min-h-screen flex-col bg-[#f3ede2] text-[#1f140e]">
      <JsonLd
        data={buildWebOrCollectionPageJsonLd({
          pageType: "CollectionPage",
          pathname: "/global-funding",
          name: "Global Development Grants & Institutional Tenders",
          description:
            "Search open multilateral development grants, technical cooperation calls, open consulting procurement bids, and international public sector tenders.",
          breadcrumbs: [
            { name: "Home", pathname: "/" },
            { name: "Global Development Funding", pathname: "/global-funding" },
          ],
        })}
      />
      <Suspense
        fallback={
          <div className="h-[60px] w-full border-b border-[#4c3525] bg-[#231710]" />
        }
      >
        <SiteHeader />
      </Suspense>

      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-[#2b1d14] text-[#fbf7f2]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-[#b3743c] opacity-20 blur-3xl"
        />
        <div className="relative mx-auto max-w-7xl px-4 pb-8 pt-6 sm:px-6 sm:pb-10 sm:pt-8 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#decbb7]">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-medium transition-colors hover:text-[#fbf7f2]"
            >
              <ChevronLeftIcon size={14} />
              <span>Back to Grab Grant Home</span>
            </Link>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/research"
                className="font-medium text-[#e7ba8c] hover:underline"
              >
                Research &amp; PhD Funding →
              </Link>
              <Link
                href="/rfps"
                className="font-medium text-[#e7ba8c] hover:underline"
              >
                Federal RFPs →
              </Link>
            </div>
          </div>

          <div className="mt-5 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#563d2b] bg-[#241811] px-3 py-1 text-xs font-medium text-[#e7ba8c]">
              <BuildingIcon size={13} />
              <span>International Institutions &amp; Development Banks</span>
            </div>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#fbf7f2] sm:text-4xl">
              Global Development Grants &amp; Tenders
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#decbb7] sm:text-base">
              Browse active multilateral trust-fund grants, technical cooperation
              initiatives, open international consulting calls, and public sector
              tenders worldwide with direct links to official institutional
              notices.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#4c3525] bg-[#241811] px-3.5 py-2 text-xs text-[#decbb7]">
              <ShieldCheckIcon size={14} className="shrink-0 text-[#d1975e]" />
              <span>
                Active opportunities only · Expired bid deadlines are
                automatically cleared and every listing links straight to the
                issuing institution.
              </span>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
        <Suspense fallback={<GlobalFundingSkeleton />}>
          <GlobalFundingLiveBody searchParams={props.searchParams} />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}
