import type { Metadata } from "next";
import Link from "next/link";
import { cookies, headers } from "next/headers";
import { connection } from "next/server";
import { Suspense } from "react";
import CalculatorsWorkspace, {
  type CalculatorToolId,
} from "@/components/calculators/CalculatorsWorkspace";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import { CalculatorIcon, ChevronLeftIcon, ShieldCheckIcon } from "@/components/ui/Icons";
import {
  getCalculatorRunStatus,
  GUEST_CALC_COOKIE_NAME,
} from "@/lib/auth/calculator-gate";
import { getCurrentUser } from "@/lib/auth/session";
import {
  evaluate2026Eitc,
  evaluate2026Pell,
} from "@/services/calculators/calculators.service";
import { calculateCat01Fpl } from "@/services/cat01/support-data.service";
import { STATE_UI_RULES_MAP } from "@/config/geography/state-ui-rules";
import type { BlsStateUiSnapshot } from "@/services/cat12/employment-query.service";
import { evaluateSeniorQuickCheck } from "@/services/cat15/senior-query.service";
import { evaluateCat16GidsAndScreener } from "@/services/cat16/disability-veterans-query.service";
import { lookupCat17DisasterAndRecalls } from "@/services/cat17/community-query.service";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";
import { buildWebOrCollectionPageJsonLd } from "@/lib/seo/schema";

export async function generateMetadata(
  props: PageProps<"/grants/calculators">
): Promise<Metadata> {
  return buildPublicPageMetadata({
    pathname: "/grants/calculators",
    title: "US Benefit & Grant Eligibility Calculators",
    description:
      "Run 2026 FPL, IRS EITC, Pell Grant, Senior Medicare IRMAA, Disability ABLE/SGA, VA GIDS, utility rebate, and OpenFEMA eligibility screeners.",
    searchParams: await props.searchParams,
    allowPurePagination: false,
  });
}

const VALID_TOOLS = new Set<CalculatorToolId>([
  "fpl",
  "eitc",
  "senior",
  "disability",
  "education",
  "energy",
  "disaster",
]);

function CalculatorsSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-8 sm:px-6 lg:px-8">
      <div className="h-14 animate-pulse rounded-2xl bg-[#e4d8c8]" />
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-7">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-2xl bg-[#ffffff]" />
        ))}
      </div>
      <div className="h-96 animate-pulse rounded-2xl bg-[#ffffff]" />
    </div>
  );
}

async function CalculatorsLiveBody({
  searchParams,
}: {
  searchParams: PageProps<"/grants/calculators">["searchParams"];
}) {
  await connection();
  const sp = await searchParams;
  const rawTool = Array.isArray(sp.tool) ? sp.tool[0] : sp.tool;
  const initialTool: CalculatorToolId =
    rawTool && VALID_TOOLS.has(rawTool as CalculatorToolId)
      ? (rawTool as CalculatorToolId)
      : "fpl";

  const [cookieStore, headerStore, session] = await Promise.all([
    cookies(),
    headers(),
    getCurrentUser(),
  ]);
  const initialCalcRunStatus = await getCalculatorRunStatus({
    user: session?.user ?? null,
    guestCookieValue: cookieStore.get(GUEST_CALC_COOKIE_NAME)?.value,
    headerSource: headerStore,
  });

  const [
    initialFpl,
    initialSenior,
    initialDisability,
    initialPell,
    initialDisaster,
  ] = await Promise.all([
    calculateCat01Fpl({ state: "CA", householdSize: 3, annualIncomeUsd: 38000 }),
    evaluateSeniorQuickCheck({
      state: "CA",
      taxYear: 2026,
      age: 66,
      householdSize: 1,
      annualMagiUsd: 24000,
      filingStatus: "single",
      housingStatus: "homeowner",
    }),
    evaluateCat16GidsAndScreener({
      state: "TX",
      schoolQuery: "university",
      track: "veteran",
      vaRatingPct: 50,
      disabilityOnsetAge: 35,
      monthlyEarningsUsd: 1200,
      isBlind: false,
      fetchLiveGids: false,
    }),
    evaluate2026Pell({
      state: "CA",
      householdSize: 3,
      familyAgiUsd: 38000,
      isSingleParent: false,
      enrollmentIntensity: "full_time",
    }),
    lookupCat17DisasterAndRecalls({
      state: "FL",
      fetchLiveExternal: false,
    }),
  ]);

  const initialEitc = evaluate2026Eitc({
    filingStatus: "single",
    qualifyingChildren: 1,
    earnedIncomeUsd: 22000,
    investmentIncomeUsd: 0,
  });

  const flRule = STATE_UI_RULES_MAP.get("FL")!;
  const initialBls: BlsStateUiSnapshot = {
    nationalRatePct: 4.1,
    nationalPeriod: "Baseline",
    stateRule: flRule,
    stateRatePct: flRule.baselineUnemploymentPct,
    statePeriod: "Baseline",
    blsLive: false,
  };

  return (
    <CalculatorsWorkspace
      initialTool={initialTool}
      initialFpl={initialFpl}
      initialEitc={initialEitc}
      initialSenior={initialSenior}
      initialDisability={initialDisability}
      initialPell={initialPell}
      initialDisaster={initialDisaster}
      initialBls={initialBls}
      initialCalcRunStatus={initialCalcRunStatus}
    />
  );
}

export default function CalculatorsPage(props: PageProps<"/grants/calculators">) {
  return (
    <div className="flex min-h-screen flex-col bg-[#faf6f0] text-[#1f140e]">
      <JsonLd
        data={buildWebOrCollectionPageJsonLd({
          pageType: "WebPage",
          pathname: "/grants/calculators",
          name: "US Benefit & Grant Eligibility Calculators",
          description:
            "Run 2026 FPL, IRS EITC, Pell Grant, Senior Medicare IRMAA, Disability ABLE/SGA, VA GIDS, utility rebate, and OpenFEMA eligibility screeners.",
          breadcrumbs: [
            { name: "Home", pathname: "/" },
            { name: "Eligibility Calculators", pathname: "/grants/calculators" },
          ],
        })}
      />
      <SiteHeader />
      <main className="flex-1">
        <div className="border-b border-[#4c3525] bg-gradient-to-br from-[#231710] via-[#2b1d14] to-[#3a2518] text-[#fbf7f2]">
          <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#5c3e2a] bg-[#2f2016] px-3 py-1 text-xs font-medium text-[#decbb7] transition-colors hover:bg-[#3c291d] hover:text-[#fbf7f2]"
              >
                <ChevronLeftIcon size={14} />
                <span>Home Overview</span>
              </Link>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-950/60 px-3 py-1 text-[11px] font-semibold text-emerald-200">
                <ShieldCheckIcon size={13} />
                <span>2026–2027 Verified Statutory Rules · 7 Live Tools</span>
              </span>
            </div>

            <div className="mt-4 max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#5c3e2a] bg-[#332217] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#e7ba8c]">
                <CalculatorIcon size={13} />
                <span>Verified Federal, State &amp; Live API Screeners</span>
              </div>
              <h1 className="mt-2.5 text-2xl font-semibold tracking-tight text-[#fbf7f2] sm:text-4xl">
                Public Aid, Tax Credit &amp; Eligibility Calculators
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-[#decbb7] sm:text-sm md:text-base">
                Run verified 2026–2027 calculators across HHS FPL, IRS EITC, Medicare
                Part B &amp; IRMAA, OBBBA Senior Bonus, SSA SGA &amp; ABLE (&lt;46),
                Dept. of Education Pell Grants, NREL EV/Utility rates, and OpenFEMA
                disasters.
              </p>
            </div>
          </div>
        </div>

        <Suspense fallback={<CalculatorsSkeleton />}>
          <CalculatorsLiveBody searchParams={props.searchParams} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
