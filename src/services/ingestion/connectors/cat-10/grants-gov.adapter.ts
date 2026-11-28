import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import {
  buildShortSummary,
  sanitizeHtmlToText,
  scrubJunkString,
  smartTitleCase,
  toSlug,
} from "@/lib/validation/sanitize-html";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import type {
  CanonicalListingInput,
  QuarantineError,
  SyncSourceResult,
} from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "grants_gov_cat10";
const PAGE_ROWS = 150;

const CAT10_ALNS = new Set([
  "21.020",
  "59.037",
  "11.611",
  "11.307",
  "10.351",
  "59.061",
  "10.352",
  "11.300",
  "21.031",
  "59.058",
  "10.868",
]);

interface GrantsSearchHit {
  id: string;
  number?: string;
  title?: string;
  agency?: string;
  openDate?: string;
  closeDate?: string;
  oppStatus?: string;
  cfdaList?: string[];
}

interface GrantsSearchRes {
  data?: { oppHits?: GrantsSearchHit[] };
}

interface GrantsDetailRes {
  data?: {
    id?: number | string;
    opportunityNumber?: string;
    opportunityTitle?: string;
    topAgencyDetails?: { agencyName?: string };
    agencyDetails?: { agencyName?: string };
    synopsis?: {
      synopsisDesc?: string;
      awardCeiling?: string | number;
      awardFloor?: string | number;
      responseDate?: string;
      postingDate?: string;
    };
    forecast?: {
      forecastDesc?: string;
      awardCeiling?: string | number;
      awardFloor?: string | number;
      estApplicationResponseDate?: string;
    };
  };
}

function parseUsDate(raw?: string): Date | null {
  if (!raw || !raw.trim()) return null;
  const d = new Date(raw.trim());
  return Number.isNaN(d.getTime()) ? null : d;
}

function parseMoney(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) return raw;
  if (typeof raw === "string") {
    const cleaned = scrubJunkString(raw)?.replace(/[$,]/g, "");
    if (!cleaned) return null;
    const n = Number(cleaned);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return null;
}

function isCat10Hit(hit: GrantsSearchHit): boolean {
  const cfdaHit = (hit.cfdaList ?? []).some((c) => CAT10_ALNS.has(c.trim()));
  if (cfdaHit) return true;

  const title = (hit.title ?? "").toLowerCase();
  return /\b(sbir|sttr|small business innovation|commercialization readiness|rural business development|value-added producer|state trade expansion)\b/i.test(
    title
  );
}

export async function syncGrantsGovCat10(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const queries: Array<{ eligibilities?: string; keyword: string }> = [
    { eligibilities: "25", keyword: "SBIR" },
    { eligibilities: "25", keyword: "STTR" },
    { eligibilities: "25", keyword: "Small Business Innovation Research" },
    { keyword: "Rural Business Development" },
  ];
  const uniqueHits = new Map<string, GrantsSearchHit>();

  for (const qObj of queries) {
    const res = await fetchJsonWithRetry<GrantsSearchRes>(
      "https://api.grants.gov/v1/api/search2",
      {
        method: "POST",
        body: JSON.stringify({
          ...(qObj.eligibilities ? { eligibilities: qObj.eligibilities } : {}),
          keyword: qObj.keyword,
          oppStatuses: "forecasted|posted",
          rows: PAGE_ROWS,
        }),
        timeoutMs: 20000,
        delayAfterMs: 250,
      }
    );

    for (const hit of res.data?.oppHits ?? []) {
      if (hit.id && !uniqueHits.has(hit.id) && isCat10Hit(hit)) {
        uniqueHits.set(hit.id, hit);
      }
    }
  }

  const hits = Array.from(uniqueHits.values()).slice(0, 30);

  for (const hit of hits) {
    const externalId = `grantsgov-cat10-${hit.id}`;
    const detail = await fetchJsonWithRetry<GrantsDetailRes>(
      "https://api.grants.gov/v1/api/fetchOpportunity",
      {
        method: "POST",
        body: JSON.stringify({ opportunityId: Number(hit.id) || hit.id }),
        timeoutMs: 15000,
        delayAfterMs: 200,
      }
    ).catch(() => null);

    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId,
      payload: { hit, detail: detail?.data ?? null },
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const d = detail?.data;
    const rawTitle = d?.opportunityTitle ?? hit.title ?? "Small Business Grant Solicitation";
    const title = smartTitleCase(sanitizeHtmlToText(rawTitle) ?? rawTitle);
    const agencyName =
      d?.topAgencyDetails?.agencyName ??
      d?.agencyDetails?.agencyName ??
      hit.agency ??
      "U.S. Small Business Administration";

    const syn = d?.synopsis;
    const fc = d?.forecast;
    const rawDesc =
      scrubJunkString(syn?.synopsisDesc) ??
      scrubJunkString(fc?.forecastDesc) ??
      `${title} federal small business grant / R&D solicitation.`;

    const ceiling = parseMoney(syn?.awardCeiling ?? fc?.awardCeiling);
    const floor = parseMoney(syn?.awardFloor ?? fc?.awardFloor);
    const closeDate =
      parseUsDate(syn?.responseDate) ??
      parseUsDate(fc?.estApplicationResponseDate) ??
      parseUsDate(hit.closeDate);
    const openDate = parseUsDate(syn?.postingDate) ?? parseUsDate(hit.openDate);

    const matchedAln = (hit.cfdaList ?? []).find((c) => CAT10_ALNS.has(c.trim()));
    const titleLower = title.toLowerCase();
    const isSbir = titleLower.includes("sbir") || titleLower.includes("sttr");
    const subsection = isSbir
      ? "sbir_sttr_innovation"
      : titleLower.includes("rural") || titleLower.includes("value-added")
        ? "rural_business_grants"
        : "small_business_startup_grants";

    const url = `https://www.grants.gov/search-results-detail/${hit.id}`;
    const isForecast = hit.oppStatus?.toLowerCase() === "forecasted";

    const candidate: CanonicalListingInput = {
      canonicalKey: `cat10:grantsgov:${hit.id}`,
      slug: `${toSlug(title).slice(0, 80)}-${hit.id}`,
      sourceKey: SOURCE_KEY,
      externalId,
      fieldOwnership: "api_authoritative",
      primaryCategory: "10",
      subsection,
      tags: [
        "grants-gov",
        "business-grant",
        ...(isSbir ? ["sbir-sttr"] : []),
        ...(matchedAln ? [`aln-${matchedAln}`] : []),
      ],
      entityType: "opportunity",
      sourceClassification: "government",
      title,
      summary: buildShortSummary(sanitizeHtmlToText(rawDesc), 230) || title,
      description: buildShortSummary(sanitizeHtmlToText(rawDesc), 3500) || undefined,
      department: sanitizeHtmlToText(agencyName) ?? agencyName,
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
      audienceTypes: ["business"],
      assistanceType: "grant",
      isLoanNotGrant: false,
      benefitAmount: ceiling
        ? {
            displayText: `Up to $${ceiling.toLocaleString("en-US")} (Grant — No Repayment)`,
            minAmount: floor ?? undefined,
            maxAmount: ceiling,
            kind: "fixed_or_cap",
          }
        : undefined,
      eligibility: {
        summary: isSbir
          ? "For-profit U.S. small businesses (≤ 500 employees, majority U.S. citizen/permanent resident ownership); active free SAM.gov UEI & Grants.gov Workspace required."
          : "Eligible U.S. small businesses, startups, or partner entities per NOFO; free SAM.gov UEI required before submission.",
      },
      dates: { openDate, closeDate, isOngoing: !closeDate },
      status: isForecast ? "upcoming" : "open",
      officialApplicationUrl: url,
      officialSourceUrl: url,
      keyFacts: [
        ...(hit.number ? [{ label: "Solicitation", value: hit.number, tone: "highlight" as const }] : []),
        { label: "Instrument", value: "GRANT — No Repayment", tone: "highlight" },
        { label: "SAM.gov UEI", value: "Required (100% Free)", tone: "neutral" },
      ],
      categorySpecificData: {
        subsection,
        aln: matchedAln,
        grantsGovId: hit.id,
        opportunityNumber: hit.number,
        fundingInstrument: "grant",
        eligibleBusinessTypes: isSbir
          ? ["rd_deep_tech_sbir", "startup_pre_revenue", "small_business_sba_size"]
          : ["small_business_sba_size"],
        capitalTerms: { repaymentRequired: false, requiresMatchOrCostShare: false },
        compliancePrerequisites: {
          requiresSamUei: true,
          requiresGrantsGovAccount: true,
        },
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    };

    const resUpsert = await upsertCanonicalOpportunity(candidate, dryRun);
    if (resUpsert.action === "quarantined") errors.push(...resUpsert.errors);
    else if (resUpsert.action === "inserted") insertedCount += 1;
    else updatedCount += 1;
  }

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status: errors.length > 0 && insertedCount + updatedCount === 0 ? "failed" : "completed",
    fetchedCount: hits.length,
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors: errors.slice(0, 20),
    durationMs: Date.now() - startedAt,
  };
}
