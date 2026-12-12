import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import ResearchWorkspace from "@/components/research/ResearchWorkspace";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  ChevronLeftIcon,
  GraduationCapIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";
import { buildWebOrCollectionPageJsonLd } from "@/lib/seo/schema";
import {
  parseResearchQueryParams,
  queryResearchOpportunities,
} from "@/services/research/research-query.service";

export async function generateMetadata(
  props: PageProps<"/research">
): Promise<Metadata> {
  return buildPublicPageMetadata({
    pathname: "/research",
    title: "Active Research, University & PhD Funding",
    description:
      "Browse strictly active university research grants, PhD fellowships, postdoc awards, and R&D innovation calls across US, EU, and UK funders free.",
    searchParams: await props.searchParams,
    allowPurePagination: true,
  });
}

function ResearchSkeleton() {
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

async function ResearchLiveBody({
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

  const initialFilters = parseResearchQueryParams(raw);
  const data = await queryResearchOpportunities(initialFilters);

  return (
    <ResearchWorkspace
      initialFilters={initialFilters}
      initialItems={data.items}
      initialPagination={data.pagination}
      initialFacetOptions={data.filters}
    />
  );
}

export default function ResearchPage(props: PageProps<"/research">) {
  return (
    <div className="flex min-h-screen flex-col bg-[#f3ede2] text-[#1f140e]">
      <JsonLd
        data={buildWebOrCollectionPageJsonLd({
          pageType: "CollectionPage",
          pathname: "/research",
          name: "Active Research, University & PhD Funding",
          description:
            "Search open and forthcoming academic research grants, PhD fellowships, postdoctoral awards, and innovation R&D calls by track, region, and deadline.",
          breadcrumbs: [
            { name: "Home", pathname: "/" },
            { name: "Research & PhD Funding", pathname: "/research" },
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
                href="/grants/categories/education-and-scholarships"
                className="font-medium text-[#e7ba8c] hover:underline"
              >
                Education &amp; Scholarships →
              </Link>
              <Link
                href="/grants/finder"
                className="font-medium text-[#e7ba8c] hover:underline"
              >
                Aid &amp; Grant Matcher →
              </Link>
            </div>
          </div>

          <div className="mt-5 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#563d2b] bg-[#241811] px-3 py-1 text-xs font-medium text-[#e7ba8c]">
              <GraduationCapIcon size={13} />
              <span>Active Academic &amp; R&amp;D Funding</span>
            </div>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#fbf7f2] sm:text-4xl">
              Research, University &amp; PhD Funding
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#decbb7] sm:text-base">
              Browse currently open and forthcoming university research grants,
              PhD and postdoctoral fellowships, biomedical R&amp;D awards, and
              international collaboration calls with direct links to official
              solicitation portals.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#4c3525] bg-[#241811] px-3.5 py-2 text-xs text-[#decbb7]">
              <ShieldCheckIcon size={14} className="shrink-0 text-[#d1975e]" />
              <span>
                Active calls only · Expired deadlines are automatically cleared
                and every listing links directly to its official call notice.
              </span>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
        <Suspense fallback={<ResearchSkeleton />}>
          <ResearchLiveBody searchParams={props.searchParams} />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}
