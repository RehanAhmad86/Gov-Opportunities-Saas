import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import LocalHelpDirectory from "@/components/platform/LocalHelpDirectory";
import {
  ChevronLeftIcon,
  MapPinIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import {
  buildGuestAwarePagination,
  resolveDiscoveryWindow,
} from "@/lib/auth/guest-limits";
import { getCurrentUser } from "@/lib/auth/session";
import { LocalHelpQuerySchema } from "@/lib/validation/platform-query-params";
import { queryAllServiceProviders } from "@/services/platform/discovery-hub.service";

export const metadata: Metadata = {
  title: "Local Help Directory — State Offices, Legal Aid, 211 & VSOs — FindGovAid",
  description:
    "Search verified state agencies, county housing authorities, Legal Services legal aid offices, SBDCs, American Job Centers, Area Agencies on Aging, and 211 / Feeding America networks.",
};

function LocalHelpSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-8 sm:px-6 lg:px-8">
      <div className="h-36 animate-pulse rounded-2xl bg-[#ffffff]" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="h-48 animate-pulse rounded-2xl bg-[#ffffff]" />
        ))}
      </div>
    </div>
  );
}

async function LocalHelpLiveBody({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const sp = await searchParams;
  const parsed = LocalHelpQuerySchema.safeParse({
    state: Array.isArray(sp.state) ? sp.state[0] : sp.state,
    category: Array.isArray(sp.category) ? sp.category[0] : sp.category,
    sourceClassification: Array.isArray(sp.sourceClassification)
      ? sp.sourceClassification[0]
      : sp.sourceClassification,
    openOnly: Array.isArray(sp.openOnly) ? sp.openOnly[0] : sp.openOnly,
    q: Array.isArray(sp.q) ? sp.q[0] : sp.q,
    page: Array.isArray(sp.page) ? sp.page[0] : sp.page,
    limit: Array.isArray(sp.limit) ? sp.limit[0] : sp.limit,
  });

  const filters = parsed.success
    ? parsed.data
    : {
        state: "",
        category: "",
        sourceClassification: "" as const,
        openOnly: false,
        q: "",
        page: 1,
        limit: 18,
      };

  const session = await getCurrentUser();
  const { isGuest, effectiveLimit, effectivePage } = resolveDiscoveryWindow(
    session?.user ?? null,
    "localHelp",
    filters.page,
    filters.limit
  );

  const data = await queryAllServiceProviders({
    ...filters,
    page: effectivePage,
    limit: effectiveLimit,
  });
  const gated = buildGuestAwarePagination(
    data.pagination,
    isGuest,
    data.items.length
  );

  return (
    <LocalHelpDirectory
      initialItems={data.items}
      initialPagination={gated.pagination}
      initialFacets={data.facets}
      initialCategory={filters.category}
      initialGuestLimited={gated.guestLimited}
    />
  );
}

export default function LocalHelpPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[#f3ede2]">
      <SiteHeader />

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
              <span>Back to FindGovAid Home</span>
            </Link>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/finder"
                className="font-medium text-[#e7ba8c] hover:underline"
              >
                Aid &amp; Grant Matcher →
              </Link>
              <Link
                href="/alerts"
                className="font-medium text-[#e7ba8c] hover:underline"
              >
                Deadlines &amp; Policy Alerts →
              </Link>
            </div>
          </div>

          <div className="mt-5 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#563d2b] bg-[#241811] px-3 py-1 text-xs font-medium text-[#e7ba8c]">
              <MapPinIcon size={13} />
              <span>Verified Intake Offices &amp; Free Advocacy</span>
            </div>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#fbf7f2] sm:text-4xl">
              Local Help Directory
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#decbb7] sm:text-base">
              Locate verified state benefits agencies, county Housing Authorities, Legal
              Services Corporation legal aid, American Job Centers, SBDCs, Area Agencies on
              Aging, accredited VSOs, and 211 / Feeding America emergency hubs.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#4c3525] bg-[#241811] px-3.5 py-2 text-xs text-[#decbb7]">
              <ShieldCheckIcon size={14} className="shrink-0 text-[#d1975e]" />
              <span>Filter between official Government Agencies and vetted Nonprofit Hubs.</span>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
        <Suspense fallback={<LocalHelpSkeleton />}>
          <LocalHelpLiveBody searchParams={searchParams} />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}
