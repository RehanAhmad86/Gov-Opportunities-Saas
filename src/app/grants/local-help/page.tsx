import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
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
  buildLockedPreviewPagination,
  FREE_PREVIEW_LIMIT,
  hasPaidPlanAccess,
  redactServiceProvider,
  resolvePreviewWindow,
  sanitizeDiscoveryParamsForTier,
} from "@/lib/auth/content-access";
import {
  checkAndConsumeTrialSearch,
  GUEST_SEARCH_COOKIE_NAME,
} from "@/lib/auth/search-gate";
import { getCurrentUser } from "@/lib/auth/session";
import { LocalHelpQuerySchema } from "@/lib/validation/platform-query-params";
import { queryAllServiceProviders } from "@/services/platform/discovery-hub.service";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";
import { buildWebOrCollectionPageJsonLd } from "@/lib/seo/schema";

export async function generateMetadata(
  props: PageProps<"/grants/local-help">
): Promise<Metadata> {
  return buildPublicPageMetadata({
    pathname: "/grants/local-help",
    title: "Local Aid Offices, Legal Clinics & State Agencies",
    description:
      "Find verified US state agencies, public housing authorities, legal aid clinics, SBDCs, American Job Centers, and local 211 helplines near you.",
    searchParams: await props.searchParams,
    allowPurePagination: true,
  });
}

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
  const session = await getCurrentUser();
  const user = session?.user ?? null;
  const isPaid = hasPaidPlanAccess(user);
  const cookieStore = await cookies();
  const headerStore = await headers();

  const raw: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(sp)) {
    raw[k] = Array.isArray(v) ? v[0] : v;
  }
  const parsed = LocalHelpQuerySchema.safeParse(
    sanitizeDiscoveryParamsForTier(raw, user)
  );

  const baseFilters = parsed.success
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

  const win = resolvePreviewWindow({
    requestedPage: baseFilters.page,
    requestedLimit: baseFilters.limit,
    user,
    kind: "localHelp",
  });

  const effectiveFilters = isPaid
    ? { ...baseFilters, page: win.page, limit: win.limit }
    : {
        state: "",
        category: "",
        sourceClassification: "" as const,
        openOnly: false,
        q: baseFilters.q,
        page: 1,
        limit: FREE_PREVIEW_LIMIT,
      };

  const searchGate = await checkAndConsumeTrialSearch({
    query: effectiveFilters.q,
    user,
    guestCookieValue: cookieStore.get(GUEST_SEARCH_COOKIE_NAME)?.value,
    headerSource: headerStore,
  });

  const searchBlocked = Boolean(effectiveFilters.q && !searchGate.allowed);
  if (searchBlocked) {
    effectiveFilters.q = "";
  }

  const data = await queryAllServiceProviders(effectiveFilters);
  const visibleItems = data.items
    .slice(0, isPaid ? data.items.length : FREE_PREVIEW_LIMIT)
    .map((item) => redactServiceProvider(item, user));

  const pagination = buildLockedPreviewPagination({
    page: effectiveFilters.page,
    limit: effectiveFilters.limit,
    total: data.pagination.total,
    totalPages: data.pagination.totalPages,
    user,
  });

  return (
    <LocalHelpDirectory
      initialItems={visibleItems}
      initialPagination={pagination}
      initialFacets={data.facets}
      initialCategory={effectiveFilters.category}
      initialGuestLimited={!isPaid}
      initialIsGuest={!user}
      initialSearchTrial={searchGate.status}
      initialSearchBlocked={searchBlocked}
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
      <JsonLd
        data={buildWebOrCollectionPageJsonLd({
          pageType: "CollectionPage",
          pathname: "/grants/local-help",
          name: "Local Aid Offices, Legal Clinics & State Agencies",
          description:
            "Find verified US state agencies, public housing authorities, legal aid clinics, SBDCs, American Job Centers, and local 211 helplines near you.",
          breadcrumbs: [
            { name: "Home", pathname: "/" },
            { name: "Local Help Directory", pathname: "/grants/local-help" },
          ],
        })}
      />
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
              <span>Back to GrabGrant Home</span>
            </Link>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/grants/finder"
                className="font-medium text-[#e7ba8c] hover:underline"
              >
                Aid &amp; Grant Matcher →
              </Link>
              <Link
                href="/grants/alerts"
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
