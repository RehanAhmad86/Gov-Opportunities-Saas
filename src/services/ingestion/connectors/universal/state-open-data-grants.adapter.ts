import { connectToDatabase } from "@/lib/db/mongodb";
import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import {
  buildShortSummary,
  sanitizeHtmlToText,
  smartTitleCase,
  toSlug,
} from "@/lib/validation/sanitize-html";
import { classifyOpportunity } from "@/services/ingestion/lib/classify-opportunity";
import {
  acquireSourceLock,
  finalizeSourceRun,
} from "@/services/ingestion/lib/ingestion-lock";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import type { QuarantineError } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "state_open_data_ny_md_or";
const CATEGORY_KEY = "state_open_data";

const MD_RESOURCE_LIB_URL =
  "https://grants.maryland.gov/Pages/resource-library.aspx";
const MD_GRANTS_SODA_URL =
  "https://opendata.maryland.gov/resource/absk-avps.json?$where=" +
  encodeURIComponent("fiscalyear >= '2024' AND category = 'Grant'") +
  "&$select=" +
  encodeURIComponent(
    "grantor,count(*) as cnt,max(amount) as max_amt,avg(amount) as avg_amt,max(fiscalyear) as latest_fy"
  ) +
  "&$group=grantor&$order=" +
  encodeURIComponent("cnt DESC") +
  "&$limit=25";

const NY_SFS_PORTAL_URL =
  "https://grantsmanagement.ny.gov/search-funding-sfs";
const NY_CDBG_SODA_URL =
  "https://data.ny.gov/resource/n9bu-8eic.json?$where=" +
  encodeURIComponent("current_status = 'Open'") +
  "&$select=" +
  encodeURIComponent(
    "project_type,count(*) as cnt,max(contract_amount) as max_amt"
  ) +
  "&$group=project_type&$order=" +
  encodeURIComponent("cnt DESC") +
  "&$limit=15";

const NY_CONSERVATION_SODA_URL =
  "https://data.ny.gov/resource/pvur-3dya.json?$where=" +
  encodeURIComponent("year_awarded >= '2023'") +
  "&$select=" +
  encodeURIComponent(
    "grant_category,count(*) as cnt,max(grant_award) as max_amt,max(year_awarded) as latest_yr"
  ) +
  "&$group=grant_category&$order=" +
  encodeURIComponent("cnt DESC") +
  "&$limit=10";

const NY_ARTS_SODA_URL =
  "https://data.ny.gov/resource/5q72-7g66.json?$where=" +
  encodeURIComponent("grant_year >= '2024'") +
  "&$select=" +
  encodeURIComponent(
    "program,count(*) as cnt,max(grant_amount) as max_amt,max(grant_year) as latest_yr"
  ) +
  "&$group=program&$order=" +
  encodeURIComponent("cnt DESC") +
  "&$limit=12";

const OR_OHCS_LIVE_URL =
  "https://data.oregon.gov/resource/8e87-r9yi.json?$limit=20";
const OR_SEISMIC_SODA_URL =
  "https://data.oregon.gov/resource/9kga-zsdx.json?$select=" +
  encodeURIComponent(
    "award_type,count(*) as cnt,max(amount) as max_amt,max(award_year) as latest_yr"
  ) +
  "&$group=award_type&$limit=5";
const OR_CDBG_SODA_URL =
  "https://data.oregon.gov/resource/jkds-44n6.json?$select=" +
  encodeURIComponent(
    "award_type,count(*) as cnt,max(amount) as max_amt,max(award_year) as latest_yr"
  ) +
  "&$group=award_type&$limit=5";
const OR_RED_SODA_URL =
  "https://data.oregon.gov/resource/9i4y-dwwt.json?$select=" +
  encodeURIComponent(
    "program,count(*) as cnt,max(final_tax_credit_or_grant) as max_amt,max(final_year) as latest_yr"
  ) +
  "&$group=program&$limit=5";
const OR_SRF_SODA_URL =
  "https://data.oregon.gov/resource/busy-zq9g.json?$select=" +
  encodeURIComponent(
    "award_type,count(*) as cnt,max(award_amount) as max_amt,max(award_year) as latest_yr"
  ) +
  "&$group=award_type&$limit=5";
const OR_LSTA_SODA_URL =
  "https://data.oregon.gov/resource/228f-mtf5.json?$select=" +
  encodeURIComponent(
    "library_type,count(*) as cnt,max(amount) as max_amt,max(grant_period) as latest_period"
  ) +
  "&$group=library_type&$limit=6";

export interface StateOpenDataSyncResult {
  dryRun: boolean;
  skippedAlreadyRunning: boolean;
  programsDiscovered: number;
  byStateDiscovered: { NY: number; MD: number; OR: number };
  insertedCount: number;
  updatedCount: number;
  unchangedSkipped: number;
  quarantinedCount: number;
  categoryBreakdown: Record<string, number>;
  errors: QuarantineError[];
  durationMs: number;
}

interface NormalizedStateProgram {
  externalId: string;
  canonicalKey: string;
  slug: string;
  state: "NY" | "MD" | "OR";
  stateName: string;
  title: string;
  summary: string | undefined;
  description: string;
  department: string;
  eligibilitySummary: string;
  maxAmount: number | null;
  displayAmount: string;
  officialSourceUrl: string;
  officialApplicationUrl?: string;
  closeDate: Date | null;
  status: "open" | "ongoing";
  tags: string[];
  awardCountHint?: number;
  latestCycleHint?: string;
  isNonprofitEligible?: boolean;
  isBusinessEligible?: boolean;
  isIndividualEligible?: boolean;
  isStudentEligible?: boolean;
  isTribalOrLocalGovEligible?: boolean;
}

function safeHttpsUrl(raw: string | undefined, fallback: string): string {
  const candidate = (raw ?? "").trim();
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    // use fallback
  }
  return fallback;
}

function toPositiveRound(raw: unknown): number | null {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n);
}

function buildStateSlug(state: string, title: string, suffix: string): string {
  const clean = `${state.toLowerCase()}-state-grant-${toSlug(title)}-${toSlug(suffix)}`
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (clean.length <= 115) return clean;
  return clean.slice(0, 115).replace(/-+$/g, "");
}

async function fetchMdAgencyUrlMap(): Promise<Array<{ label: string; url: string }>> {
  try {
    const res = await fetch(MD_RESOURCE_LIB_URL, {
      headers: { "User-Agent": "GrabGrantBot/1.0 (+https://grabgrant.com)" },
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) return [];
    const html = await res.text();
    const out: Array<{ label: string; url: string }> = [];
    for (const m of html.matchAll(
      /<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi
    )) {
      const href = m[1].replace(/&#58;/g, ":").trim();
      const label = sanitizeHtmlToText(m[2])?.trim() ?? "";
      if (
        /^https?:\/\//i.test(href) &&
        label.length >= 3 &&
        !/forms\.gle|facebook|twitter|youtube|instagram/i.test(href)
      ) {
        out.push({ label: label.toLowerCase(), url: href });
      }
    }
    return out;
  } catch {
    return [];
  }
}

function matchMdAgencyUrl(
  grantor: string,
  links: Array<{ label: string; url: string }>
): string {
  const g = grantor.toLowerCase();
  const keywordUrlPairs: Array<[RegExp, RegExp]> = [
    [/commerce/, /commerce\.maryland\.gov\/fund/],
    [/housing|community development|dhcd/, /dhcd\.maryland\.gov/],
    [/human services|family investment|dhs/, /dhs\.maryland\.gov/],
    [/aging|mdoa/, /aging\.maryland\.gov/],
    [/agriculture|conservation grants|mda/, /mda\.maryland\.gov/],
    [/environment|mde/, /mde\.maryland\.gov/],
    [/natural resources|dnr/, /dnr\.maryland\.gov/],
    [/labor|apprenticeship|workforce/, /labor\.maryland\.gov/],
    [/health|minority health|behavioral|dda/, /health\.maryland\.gov/],
    [/emergency management|mdem|resilient/, /resilientmaryland\.com|mdem/],
    [/crime prevention|gocpp/, /gocpp\.maryland\.gov/],
    [/arts council|msac/, /msac\.org/],
    [/disabilit|mdod/, /mdod\.maryland\.gov/],
    [/general services|capital grants/, /dgs\.maryland\.gov/],
  ];

  for (const [grantorRx, urlRx] of keywordUrlPairs) {
    if (grantorRx.test(g)) {
      const hit = links.find((l) => urlRx.test(l.url.toLowerCase()));
      if (hit) return hit.url;
    }
  }
  return MD_RESOURCE_LIB_URL;
}

function cleanMdGrantorName(raw: string): {
  title: string;
  department: string;
} {
  const parts = raw
    .split("/")
    .map((p) => p.replace(/^\([A-Z0-9]+\)\s*/i, "").trim())
    .filter(Boolean);
  const dept = smartTitleCase(parts[0] ?? "Maryland State Agency");
  const sub = parts[1] ? smartTitleCase(parts[1]) : "";
  const title =
    sub && sub.toLowerCase() !== dept.toLowerCase()
      ? `Maryland ${sub} Grants (${dept.replace(/^Maryland\s+/i, "")})`
      : `Maryland ${dept.replace(/^Maryland\s+/i, "")} State Grants`;
  return {
    title: title.slice(0, 200),
    department: dept.slice(0, 170),
  };
}

async function gatherMarylandPrograms(): Promise<{
  programs: NormalizedStateProgram[];
  errors: QuarantineError[];
}> {
  const programs: NormalizedStateProgram[] = [];
  const errors: QuarantineError[] = [];

  try {
    const [mdRows, mdLinks] = await Promise.all([
      fetchJsonWithRetry<
        Array<{
          grantor?: string;
          cnt?: string;
          max_amt?: string;
          avg_amt?: string;
          latest_fy?: string;
        }>
      >(MD_GRANTS_SODA_URL, { timeoutMs: 15_000, retries: 2 }),
      fetchMdAgencyUrlMap(),
    ]);

    for (const row of mdRows) {
      const grantor = (row.grantor ?? "").trim();
      const cnt = Number(row.cnt ?? 0);
      if (
        !grantor ||
        cnt < 2 ||
        /^(miscellaneous|various|statewide|not specified)/i.test(grantor)
      ) {
        continue;
      }

      const maxAmt = toPositiveRound(row.max_amt);
      const avgAmt = toPositiveRound(row.avg_amt);
      const latestFy = (row.latest_fy ?? "2025").trim();
      const { title, department } = cleanMdGrantorName(grantor);
      const agencyUrl = safeHttpsUrl(
        matchMdAgencyUrl(grantor, mdLinks),
        MD_RESOURCE_LIB_URL
      );
      const suffix = grantor.replace(/[^a-zA-Z0-9]+/g, "").slice(-10) || String(programs.length);
      const externalId = `md-soda-${toSlug(grantor).slice(0, 60)}-${suffix.toLowerCase()}`;

      const displayAmount = maxAmt
        ? `Up to $${maxAmt.toLocaleString("en-US")} (FY${latestFy} State Awards)`
        : "Maryland State Grant Program";

      programs.push({
        externalId,
        canonicalKey: `state:md:${externalId}`.slice(0, 140),
        slug: buildStateSlug("MD", title, suffix),
        state: "MD",
        stateName: "Maryland",
        title,
        summary: buildShortSummary(
          `Active Maryland state grant track administered by ${department}. ${cnt.toLocaleString(
            "en-US"
          )} grants funded through FY${latestFy}${
            avgAmt ? ` (avg $${avgAmt.toLocaleString("en-US")})` : ""
          }.`,
          245
        ),
        description:
          `${title} tracks active state grant disbursements published on the Maryland Open Data Portal (absk-avps). ` +
          `Administered by ${department}, this division issued ${cnt.toLocaleString(
            "en-US"
          )} grant awards through FY${latestFy}` +
          `${maxAmt ? ` up to $${maxAmt.toLocaleString("en-US")}` : ""}` +
          `${avgAmt ? ` (mean award $${avgAmt.toLocaleString("en-US")})` : ""}. ` +
          `Check the official Maryland agency grant page for current solicitation dates and application forms.`,
        department,
        eligibilitySummary:
          "Maryland nonprofits, local governments, community organizations, or eligible residents/businesses depending on specific Maryland agency solicitation guidelines.",
        maxAmount: maxAmt,
        displayAmount: displayAmount.slice(0, 100),
        officialSourceUrl: agencyUrl,
        officialApplicationUrl:
          agencyUrl !== MD_RESOURCE_LIB_URL ? agencyUrl : undefined,
        closeDate: null,
        status: "ongoing",
        tags: ["maryland-grants", "state-open-data", "md-ggo", `fy-${latestFy}`],
        awardCountHint: cnt,
        latestCycleHint: `FY${latestFy}`,
        isNonprofitEligible: true,
        isTribalOrLocalGovEligible: true,
        isBusinessEligible: /commerce|energy|environment|agriculture|labor/i.test(
          grantor
        ),
      });
    }
  } catch (err) {
    errors.push({
      externalId: "maryland-soda",
      fieldPath: "opendata.maryland.gov",
      reason: err instanceof Error ? err.message : String(err),
    });
  }

  return { programs, errors };
}

async function gatherNewYorkPrograms(): Promise<{
  programs: NormalizedStateProgram[];
  errors: QuarantineError[];
}> {
  const programs: NormalizedStateProgram[] = [];
  const errors: QuarantineError[] = [];

  const [cdbgRes, consRes, artsRes] = await Promise.allSettled([
    fetchJsonWithRetry<
      Array<{ project_type?: string; cnt?: string; max_amt?: string }>
    >(NY_CDBG_SODA_URL, { timeoutMs: 14_000, retries: 2 }),
    fetchJsonWithRetry<
      Array<{
        grant_category?: string;
        cnt?: string;
        max_amt?: string;
        latest_yr?: string;
      }>
    >(NY_CONSERVATION_SODA_URL, { timeoutMs: 14_000, retries: 2 }),
    fetchJsonWithRetry<
      Array<{
        program?: string;
        cnt?: string;
        max_amt?: string;
        latest_yr?: string;
      }>
    >(NY_ARTS_SODA_URL, { timeoutMs: 14_000, retries: 2 }),
  ]);

  if (cdbgRes.status === "fulfilled") {
    for (const row of cdbgRes.value) {
      const pType = (row.project_type ?? "").trim();
      const cnt = Number(row.cnt ?? 0);
      if (!pType || cnt < 1) continue;
      const maxAmt = toPositiveRound(row.max_amt);
      const title = `New York CDBG — ${smartTitleCase(pType)} Grants`;
      const externalId = `ny-cdbg-${toSlug(pType).slice(0, 60)}`;
      programs.push({
        externalId,
        canonicalKey: `state:ny:${externalId}`.slice(0, 140),
        slug: buildStateSlug("NY", title, "cdbg"),
        state: "NY",
        stateName: "New York",
        title,
        summary: buildShortSummary(
          `Active New York State Community Development Block Grant (${pType}) funding stream via NY Homes & Community Renewal (${cnt} open contracts tracked).`,
          245
        ),
        description:
          `${title} is an active Community Development Block Grant track administered by New York State Homes and Community Renewal (HCR) and tracked on Open NY (data.ny.gov). ` +
          `Currently tracks ${cnt} active open projects${
            maxAmt ? ` up to $${maxAmt.toLocaleString("en-US")}` : ""
          }. Apply through the NY Consolidated Funding Application (CFA) / Statewide Financial System (SFS).`,
        department: "New York State Homes & Community Renewal (HCR)",
        eligibilitySummary:
          "Eligible non-entitlement New York towns, villages, cities, counties, and community partner sub-recipients serving low- to moderate-income residents.",
        maxAmount: maxAmt,
        displayAmount: maxAmt
          ? `Up to $${maxAmt.toLocaleString("en-US")} (NY CDBG)`
          : "NY State CDBG Grant",
        officialSourceUrl:
          "https://hcr.ny.gov/community-development-block-grant",
        officialApplicationUrl: NY_SFS_PORTAL_URL,
        closeDate: null,
        status: "ongoing",
        tags: ["new-york-grants", "ny-cdbg", "ny-sfs", "state-open-data"],
        awardCountHint: cnt,
        latestCycleHint: "Active Open Track",
        isNonprofitEligible: true,
        isTribalOrLocalGovEligible: true,
      });
    }
  } else {
    errors.push({
      externalId: "ny-cdbg",
      fieldPath: "data.ny.gov/n9bu-8eic",
      reason: String(cdbgRes.reason),
    });
  }

  if (consRes.status === "fulfilled") {
    for (const row of consRes.value) {
      const cat = (row.grant_category ?? "").trim();
      const cnt = Number(row.cnt ?? 0);
      if (!cat || cnt < 2) continue;
      const maxAmt = toPositiveRound(row.max_amt);
      const yr = (row.latest_yr ?? "2025").trim();
      const title = `NY Conservation Partnership Program — ${smartTitleCase(cat)}`;
      const externalId = `ny-cons-${toSlug(cat).slice(0, 60)}`;
      programs.push({
        externalId,
        canonicalKey: `state:ny:${externalId}`.slice(0, 140),
        slug: buildStateSlug("NY", title, "dec"),
        state: "NY",
        stateName: "New York",
        title,
        summary: buildShortSummary(
          `New York DEC & Land Trust Alliance Conservation Partnership grant (${cat}); ${cnt} recent awards through ${yr}${
            maxAmt ? ` up to $${maxAmt.toLocaleString("en-US")}` : ""
          }.`,
          245
        ),
        description:
          `${title} provides matching state Environmental Protection Fund grants to accredited and qualifying New York nonprofit land trusts (` +
          `tracked via Open NY pvur-3dya). ${cnt} recent grants through ${yr}${
            maxAmt ? ` up to $${maxAmt.toLocaleString("en-US")}` : ""
          }.`,
        department: "New York Dept. of Environmental Conservation (NYSDEC)",
        eligibilitySummary:
          "501(c)(3) land trusts and conservation nonprofits operating in New York State.",
        maxAmount: maxAmt,
        displayAmount: maxAmt
          ? `Up to $${maxAmt.toLocaleString("en-US")} (NY EPF)`
          : "NY Conservation Grant",
        officialSourceUrl:
          "https://dec.ny.gov/nature/land-conservation/conservation-partnership-program",
        officialApplicationUrl: NY_SFS_PORTAL_URL,
        closeDate: null,
        status: "ongoing",
        tags: ["new-york-grants", "nysdec", "conservation", "state-open-data"],
        awardCountHint: cnt,
        latestCycleHint: yr,
        isNonprofitEligible: true,
      });
    }
  } else {
    errors.push({
      externalId: "ny-conservation",
      fieldPath: "data.ny.gov/pvur-3dya",
      reason: String(consRes.reason),
    });
  }

  if (artsRes.status === "fulfilled") {
    for (const row of artsRes.value) {
      const prog = (row.program ?? "").trim();
      const cnt = Number(row.cnt ?? 0);
      if (!prog || cnt < 10) continue;
      const maxAmt = toPositiveRound(row.max_amt);
      const yr = (row.latest_yr ?? "2025").trim();
      const title = `NYSCA Arts Support — ${smartTitleCase(prog)} Grants`;
      const externalId = `ny-nysca-${toSlug(prog).slice(0, 60)}`;
      programs.push({
        externalId,
        canonicalKey: `state:ny:${externalId}`.slice(0, 140),
        slug: buildStateSlug("NY", title, "nysca"),
        state: "NY",
        stateName: "New York",
        title,
        summary: buildShortSummary(
          `New York State Council on the Arts (${prog}) annual grant funding; ${cnt.toLocaleString(
            "en-US"
          )} recent grants through ${yr} up to $${(maxAmt ?? 49500).toLocaleString("en-US")}.`,
          245
        ),
        description:
          `${title} represents an active discipline track funded by the New York State Council on the Arts (NYSCA) via Open NY (5q72-7g66). ` +
          `Supports New York nonprofit arts organizations, community presenters, and creative projects with ${cnt.toLocaleString(
            "en-US"
          )} awards through ${yr}.`,
        department: "New York State Council on the Arts (NYSCA)",
        eligibilitySummary:
          "New York State 501(c)(3) nonprofit arts/cultural organizations and prequalified SFS entities.",
        maxAmount: maxAmt,
        displayAmount: maxAmt
          ? `Up to $${maxAmt.toLocaleString("en-US")} (NYSCA)`
          : "NYSCA Arts Grant",
        officialSourceUrl: "https://www.arts.ny.gov/funding-opportunities",
        officialApplicationUrl: NY_SFS_PORTAL_URL,
        closeDate: null,
        status: "ongoing",
        tags: ["new-york-grants", "nysca", "arts-nonprofit", "state-open-data"],
        awardCountHint: cnt,
        latestCycleHint: yr,
        isNonprofitEligible: true,
      });
    }
  } else {
    errors.push({
      externalId: "ny-arts",
      fieldPath: "data.ny.gov/5q72-7g66",
      reason: String(artsRes.reason),
    });
  }

  return { programs, errors };
}

async function gatherOregonPrograms(): Promise<{
  programs: NormalizedStateProgram[];
  errors: QuarantineError[];
}> {
  const programs: NormalizedStateProgram[] = [];
  const errors: QuarantineError[] = [];

  const [ohcsRes, seismicRes, cdbgRes, redRes, srfRes, lstaRes] =
    await Promise.allSettled([
      fetchJsonWithRetry<
        Array<{
          description?: string;
          oregonbuys_link?: string | { url?: string };
          deadline?: string;
          point_of_contact?: string;
        }>
      >(OR_OHCS_LIVE_URL, { timeoutMs: 12_000, retries: 1 }),
      fetchJsonWithRetry<
        Array<{ cnt?: string; max_amt?: string; latest_yr?: string }>
      >(OR_SEISMIC_SODA_URL, { timeoutMs: 12_000, retries: 1 }),
      fetchJsonWithRetry<
        Array<{ cnt?: string; max_amt?: string; latest_yr?: string }>
      >(OR_CDBG_SODA_URL, { timeoutMs: 12_000, retries: 1 }),
      fetchJsonWithRetry<
        Array<{
          program?: string;
          cnt?: string;
          max_amt?: string;
          latest_yr?: string;
        }>
      >(OR_RED_SODA_URL, { timeoutMs: 12_000, retries: 1 }),
      fetchJsonWithRetry<
        Array<{
          award_type?: string;
          cnt?: string;
          max_amt?: string;
          latest_yr?: string;
        }>
      >(OR_SRF_SODA_URL, { timeoutMs: 12_000, retries: 1 }),
      fetchJsonWithRetry<
        Array<{
          library_type?: string;
          cnt?: string;
          max_amt?: string;
          latest_period?: string;
        }>
      >(OR_LSTA_SODA_URL, { timeoutMs: 12_000, retries: 1 }),
    ]);

  // 1. Live OHCS Housing Grant Opportunities (dynamically activates whenever OHCS lists open rounds)
  if (ohcsRes.status === "fulfilled") {
    for (const [idx, row] of ohcsRes.value.entries()) {
      const desc = (row.description ?? "").trim();
      if (!desc || /no opportunities at this time/i.test(desc)) continue;
      const linkUrl =
        typeof row.oregonbuys_link === "string"
          ? row.oregonbuys_link
          : row.oregonbuys_link?.url;
      const parsedClose = row.deadline ? new Date(row.deadline) : null;
      const validClose =
        parsedClose && !Number.isNaN(parsedClose.getTime()) ? parsedClose : null;
      const externalId = `or-ohcs-${toSlug(desc).slice(0, 48)}-${idx}`;

      programs.push({
        externalId,
        canonicalKey: `state:or:${externalId}`.slice(0, 140),
        slug: buildStateSlug("OR", desc.slice(0, 70), String(idx)),
        state: "OR",
        stateName: "Oregon",
        title: `Oregon OHCS Housing Grant — ${desc.slice(0, 140)}`,
        summary: buildShortSummary(
          `Live housing grant solicitation posted by Oregon Housing and Community Services (OHCS): ${desc}.`,
          245
        ),
        description: `${desc}${
          row.point_of_contact ? `\n\nContact: ${row.point_of_contact}` : ""
        }`,
        department: "Oregon Housing and Community Services (OHCS)",
        eligibilitySummary:
          "Oregon housing nonprofits, local housing authorities, tribes, and developers per OHCS notice.",
        maxAmount: null,
        displayAmount: "Oregon Housing Grant Solicitation",
        officialSourceUrl:
          "https://www.oregon.gov/ohcs/development/Pages/funding-opportunities.aspx",
        officialApplicationUrl: safeHttpsUrl(
          linkUrl,
          "https://oregonbuys.gov/"
        ),
        closeDate: validClose,
        status: validClose && validClose > new Date() ? "open" : "ongoing",
        tags: ["oregon-grants", "ohcs", "housing-grant", "state-open-data"],
        isNonprofitEligible: true,
        isTribalOrLocalGovEligible: true,
      });
    }
  }

  // 2. Oregon Seismic Rehabilitation Grant Program (9kga-zsdx)
  if (seismicRes.status === "fulfilled" && seismicRes.value.length > 0) {
    const totalCnt = seismicRes.value.reduce(
      (sum, r) => sum + Number(r.cnt ?? 0),
      0
    );
    const maxAmt = seismicRes.value.reduce<number | null>((mx, r) => {
      const v = toPositiveRound(r.max_amt);
      return v && (!mx || v > mx) ? v : mx;
    }, null);
    const title = "Oregon Seismic Rehabilitation Grant Program (Schools & Emergency Facilities)";
    programs.push({
      externalId: "or-seismic-srgp",
      canonicalKey: "state:or:or-seismic-srgp",
      slug: buildStateSlug("OR", title, "srgp"),
      state: "OR",
      stateName: "Oregon",
      title,
      summary: buildShortSummary(
        `Business Oregon competitive grant program (${totalCnt} awards tracked through FY2026) funding seismic upgrades for Oregon public schools and emergency facilities.`,
        245
      ),
      description:
        `${title} is administered by Business Oregon (9kga-zsdx) and funds seismic retrofits for public K-12 schools, fire stations, police facilities, and county emergency centers up to $${(
          maxAmt ?? 2500000
        ).toLocaleString("en-US")}.`,
      department: "Business Oregon (Infrastructure Finance Authority)",
      eligibilitySummary:
        "Oregon public school districts, education service districts, community colleges, and emergency services districts.",
      maxAmount: maxAmt,
      displayAmount: maxAmt
        ? `Up to $${maxAmt.toLocaleString("en-US")} (Oregon SRGP)`
        : "Up to $2.5M State Grant",
      officialSourceUrl:
        "https://www.oregon.gov/biz/programs/srpgp/Pages/default.aspx",
      closeDate: null,
      status: "ongoing",
      tags: ["oregon-grants", "seismic", "disaster-mitigation", "state-open-data"],
      awardCountHint: totalCnt,
      latestCycleHint: "FY2026",
      isTribalOrLocalGovEligible: true,
    });
  }

  // 3. Oregon Community Development Block Grant Program (jkds-44n6)
  if (cdbgRes.status === "fulfilled" && cdbgRes.value.length > 0) {
    const row = cdbgRes.value[0];
    const cnt = Number(row.cnt ?? 0);
    const maxAmt = toPositiveRound(row.max_amt);
    const title = "Oregon Community Development Block Grant (CDBG) Program";
    programs.push({
      externalId: "or-business-cdbg",
      canonicalKey: "state:or:or-business-cdbg",
      slug: buildStateSlug("OR", title, "cdbg"),
      state: "OR",
      stateName: "Oregon",
      title,
      summary: buildShortSummary(
        `Business Oregon CDBG awards (${cnt} grants tracked through FY2026) up to $${(
          maxAmt ?? 3210000
        ).toLocaleString("en-US")} for rural water, public facilities, and housing rehab.`,
        245
      ),
      description:
        `${title} distributes HUD non-entitlement federal block grant funds through Business Oregon (jkds-44n6) for Oregon cities and counties.`,
      department: "Business Oregon (CDBG)",
      eligibilitySummary:
        "Non-entitlement rural Oregon cities and counties (with nonprofit community partners).",
      maxAmount: maxAmt,
      displayAmount: maxAmt
        ? `Up to $${maxAmt.toLocaleString("en-US")} (Oregon CDBG)`
        : "Oregon CDBG Grant",
      officialSourceUrl:
        "https://www.oregon.gov/biz/programs/CDBG/Pages/default.aspx",
      closeDate: null,
      status: "ongoing",
      tags: ["oregon-grants", "cdbg", "infrastructure", "state-open-data"],
      awardCountHint: cnt,
      latestCycleHint: "FY2026",
      isNonprofitEligible: true,
      isTribalOrLocalGovEligible: true,
    });
  }

  // 4. Oregon Renewable Energy Development (RED) Grants (9i4y-dwwt)
  if (redRes.status === "fulfilled" && redRes.value.length > 0) {
    const row = redRes.value[0];
    const cnt = Number(row.cnt ?? 0);
    const maxAmt = toPositiveRound(row.max_amt);
    const title = "Oregon Renewable Energy Development (RED) Grants";
    programs.push({
      externalId: "or-energy-red-grants",
      canonicalKey: "state:or:or-energy-red-grants",
      slug: buildStateSlug("OR", title, "odoered"),
      state: "OR",
      stateName: "Oregon",
      title,
      summary: buildShortSummary(
        `Oregon Department of Energy competitive grants up to $${(
          maxAmt ?? 250000
        ).toLocaleString("en-US")} for solar, biomass, wind, and renewable energy systems (${cnt} projects).`,
        245
      ),
      description:
        `${title} is managed by the Oregon Department of Energy (9i4y-dwwt) supporting commercial, agricultural, and community renewable electricity and bioenergy projects.`,
      department: "Oregon Department of Energy (ODOE)",
      eligibilitySummary:
        "Oregon businesses, nonprofits, tribes, agricultural producers, schools, and local governments.",
      maxAmount: maxAmt,
      displayAmount: maxAmt
        ? `Up to $${maxAmt.toLocaleString("en-US")} (Oregon RED)`
        : "Up to $250,000 Grant",
      officialSourceUrl:
        "https://www.oregon.gov/energy/Incentives/Pages/RED-Grants.aspx",
      closeDate: null,
      status: "ongoing",
      tags: ["oregon-grants", "clean-energy", "solar", "state-open-data"],
      awardCountHint: cnt,
      latestCycleHint: row.latest_yr ?? "2024",
      isBusinessEligible: true,
      isNonprofitEligible: true,
      isTribalOrLocalGovEligible: true,
    });
  }

  // 5. Oregon Strategic Reserve Fund (SRF) (busy-zq9g)
  if (srfRes.status === "fulfilled" && srfRes.value.length > 0) {
    const totalCnt = srfRes.value.reduce((s, r) => s + Number(r.cnt ?? 0), 0);
    const maxAmt = srfRes.value.reduce<number | null>((mx, r) => {
      const v = toPositiveRound(r.max_amt);
      return v && (!mx || v > mx) ? v : mx;
    }, null);
    const title = "Oregon Strategic Reserve Fund (Business Retention & Job Growth Grants)";
    programs.push({
      externalId: "or-business-srf",
      canonicalKey: "state:or:or-business-srf",
      slug: buildStateSlug("OR", title, "srf"),
      state: "OR",
      stateName: "Oregon",
      title,
      summary: buildShortSummary(
        `Governor-approved Business Oregon economic development grants (${totalCnt} awards) supporting traded-sector business expansion and workforce job creation.`,
        245
      ),
      description:
        `${title} provides targeted state incentives via Business Oregon (busy-zq9g) for businesses creating or retaining high-wage jobs in Oregon.`,
      department: "Business Oregon (SRF)",
      eligibilitySummary:
        "Traded-sector Oregon businesses and economic development projects creating or retaining jobs.",
      maxAmount: maxAmt,
      displayAmount: maxAmt
        ? `Up to $${maxAmt.toLocaleString("en-US")} (Oregon SRF)`
        : "Oregon Business Grant",
      officialSourceUrl:
        "https://www.oregon.gov/biz/programs/SRF/Pages/default.aspx",
      closeDate: null,
      status: "ongoing",
      tags: ["oregon-grants", "small-business", "economic-development", "state-open-data"],
      awardCountHint: totalCnt,
      isBusinessEligible: true,
    });
  }

  // 6. Oregon LSTA Competitive Library Grants (228f-mtf5)
  if (lstaRes.status === "fulfilled" && lstaRes.value.length > 0) {
    const totalCnt = lstaRes.value.reduce((s, r) => s + Number(r.cnt ?? 0), 0);
    const maxAmt = lstaRes.value.reduce<number | null>((mx, r) => {
      const v = toPositiveRound(r.max_amt);
      return v && (!mx || v > mx) ? v : mx;
    }, null);
    const title = "Oregon State Library LSTA Competitive Grants";
    programs.push({
      externalId: "or-library-lsta",
      canonicalKey: "state:or:or-library-lsta",
      slug: buildStateSlug("OR", title, "lsta"),
      state: "OR",
      stateName: "Oregon",
      title,
      summary: buildShortSummary(
        `Annual Oregon State Library competitive LSTA grant rounds (${totalCnt} grants) up to $${(
          maxAmt ?? 100000
        ).toLocaleString("en-US")} for public, school, academic, and tribal libraries.`,
        245
      ),
      description:
        `${title} (228f-mtf5) funds Oregon public, academic, K-12 school, and tribal libraries for literacy, digital equity, and community education initiatives.`,
      department: "State Library of Oregon",
      eligibilitySummary:
        "Oregon public, tribal, academic, and school libraries.",
      maxAmount: maxAmt,
      displayAmount: maxAmt
        ? `Up to $${maxAmt.toLocaleString("en-US")} (Oregon LSTA)`
        : "Oregon Library Grant",
      officialSourceUrl:
        "https://www.oregon.gov/library/libraries/Pages/LSTA.aspx",
      closeDate: null,
      status: "ongoing",
      tags: ["oregon-grants", "lsta", "library", "education", "state-open-data"],
      awardCountHint: totalCnt,
      isNonprofitEligible: true,
      isStudentEligible: true,
      isTribalOrLocalGovEligible: true,
    });
  }

  return { programs, errors };
}

/**
 * Syncs open & ongoing state grant programs across New York (data.ny.gov),
 * Maryland (opendata.maryland.gov + grants.maryland.gov), and Oregon (data.oregon.gov)
 * using Socrata SoQL aggregation to prevent historical-ledger bloat on MongoDB Atlas M0.
 */
export async function syncOpenDataStatePortals(options?: {
  dryRun?: boolean;
}): Promise<StateOpenDataSyncResult> {
  const startedAt = Date.now();
  const dryRun = Boolean(options?.dryRun);
  await connectToDatabase();

  const lock = await acquireSourceLock({
    sourceKey: SOURCE_KEY,
    category: CATEGORY_KEY,
    dryRun,
  });

  if (!lock.acquired) {
    return {
      dryRun,
      skippedAlreadyRunning: true,
      programsDiscovered: 0,
      byStateDiscovered: { NY: 0, MD: 0, OR: 0 },
      insertedCount: 0,
      updatedCount: 0,
      unchangedSkipped: 0,
      quarantinedCount: 0,
      categoryBreakdown: {},
      errors: [],
      durationMs: Date.now() - startedAt,
    };
  }

  let insertedCount = 0;
  let updatedCount = 0;
  let unchangedSkipped = 0;
  const categoryBreakdown: Record<string, number> = {};
  const errors: QuarantineError[] = [];

  try {
    const [md, ny, or] = await Promise.all([
      gatherMarylandPrograms(),
      gatherNewYorkPrograms(),
      gatherOregonPrograms(),
    ]);

    errors.push(...md.errors, ...ny.errors, ...or.errors);

    const allPrograms = [...md.programs, ...ny.programs, ...or.programs];
    const byStateDiscovered = {
      NY: ny.programs.length,
      MD: md.programs.length,
      OR: or.programs.length,
    };

    for (const p of allPrograms) {
      const stage = await checkAndStageRawPayload({
        sourceKey: SOURCE_KEY,
        externalId: p.externalId,
        payload: {
          title: p.title,
          maxAmount: p.maxAmount,
          awardCountHint: p.awardCountHint ?? null,
          latestCycleHint: p.latestCycleHint ?? null,
          officialSourceUrl: p.officialSourceUrl,
        },
        mapperVersion: MAPPER_VERSION,
        dryRun,
        compactPayload: true,
      });

      const classification = classifyOpportunity({
        title: p.title,
        description: `${p.summary ?? ""} ${p.department}`,
        agencyName: p.department,
        isNonprofitEligible: p.isNonprofitEligible,
        isBusinessEligible: p.isBusinessEligible,
        isIndividualEligible: p.isIndividualEligible,
        isStudentEligible: p.isStudentEligible,
        isTribalOrLocalGovEligible: p.isTribalOrLocalGovEligible,
      });

      categoryBreakdown[classification.primaryCategory] =
        (categoryBreakdown[classification.primaryCategory] ?? 0) + 1;

      if (!stage.shouldProcess) {
        unchangedSkipped += 1;
        continue;
      }

      const outcome = await upsertCanonicalOpportunity(
        {
          canonicalKey: p.canonicalKey,
          slug: p.slug,
          sourceKey: SOURCE_KEY,
          externalId: p.externalId,
          fieldOwnership: "api_authoritative",
          primaryCategory: classification.primaryCategory,
          crossListedCategories: classification.crossListedCategories,
          subsection: classification.subsection,
          tags: p.tags,
          entityType: "programme",
          sourceClassification: "government",
          title: p.title,
          summary: p.summary,
          description: p.description,
          department: p.department,
          geography: {
            country: "US",
            scope: "state",
            states: [p.state],
            level: "state",
          },
          audienceTypes: classification.audienceTypes,
          assistanceType: classification.assistanceType,
          isLoanNotGrant: classification.isLoanNotGrant,
          benefitAmount: {
            displayText: p.displayAmount,
            minAmount: null,
            maxAmount: p.maxAmount,
            kind: p.maxAmount ? "fixed_or_cap" : "variable",
          },
          eligibility: {
            summary: p.eligibilitySummary,
          },
          dates: {
            openDate: null,
            closeDate: p.closeDate,
            isOngoing: p.status === "ongoing" || !p.closeDate,
            renewalPeriod: p.latestCycleHint
              ? `Recurring State Cycle (verified through ${p.latestCycleHint})`
              : "Recurring State Grant Cycle",
          },
          status: p.status,
          officialApplicationUrl: p.officialApplicationUrl,
          officialSourceUrl: p.officialSourceUrl,
          keyFacts: [
            { label: "State Jurisdiction", value: `${p.stateName} (${p.state})`, tone: "neutral" },
            { label: "Administering Agency", value: p.department.slice(0, 150), tone: "neutral" },
            ...(p.maxAmount
              ? [
                  {
                    label: "Observed State Cap",
                    value: `$${p.maxAmount.toLocaleString("en-US")}`,
                    tone: "highlight" as const,
                  },
                ]
              : []),
            ...(p.awardCountHint
              ? [
                  {
                    label: "Recent State Awards",
                    value: `${p.awardCountHint.toLocaleString("en-US")} (${p.latestCycleHint ?? "Active"})`,
                    tone: "neutral" as const,
                  },
                ]
              : []),
          ],
          mapperVersion: MAPPER_VERSION,
          lastVerifiedAt: new Date(),
        },
        dryRun
      );

      if (outcome.action === "quarantined") {
        errors.push(...outcome.errors);
      } else if (outcome.action === "inserted") {
        insertedCount += 1;
      } else {
        updatedCount += 1;
      }
    }

    const result: StateOpenDataSyncResult = {
      dryRun,
      skippedAlreadyRunning: false,
      programsDiscovered: allPrograms.length,
      byStateDiscovered,
      insertedCount,
      updatedCount,
      unchangedSkipped,
      quarantinedCount: errors.length,
      categoryBreakdown,
      errors: errors.slice(0, 20),
      durationMs: Date.now() - startedAt,
    };

    if (!dryRun) {
      await finalizeSourceRun({
        runId: lock.runId,
        result: {
          sourceKey: SOURCE_KEY,
          dryRun: false,
          status:
            errors.length > 0 && allPrograms.length === 0
              ? "failed"
              : "completed",
          fetchedCount: allPrograms.length,
          unchangedSkipped,
          insertedCount,
          updatedCount,
          needsReviewCount: 0,
          quarantinedCount: errors.length,
          errors: errors.slice(0, 20),
          durationMs: result.durationMs,
        },
      });
    }

    return result;
  } catch (err) {
    if (!dryRun) {
      await finalizeSourceRun({
        runId: lock.runId,
        result: {
          sourceKey: SOURCE_KEY,
          dryRun: false,
          status: "failed",
          fetchedCount: 0,
          unchangedSkipped,
          insertedCount,
          updatedCount,
          needsReviewCount: 0,
          quarantinedCount: 1,
          errors: [
            {
              externalId: "fatal",
              fieldPath: "syncOpenDataStatePortals",
              reason: err instanceof Error ? err.message : String(err),
            },
          ],
          durationMs: Date.now() - startedAt,
        },
      });
    }
    throw err;
  }
}
