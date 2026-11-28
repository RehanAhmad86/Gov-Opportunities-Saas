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
const SOURCE_KEY = "grants_gov_cat06";
const PAGE_ROWS = 500;

const CAT06_ALNS = new Set([
  "20.205",
  "20.500",
  "20.507",
  "20.509",
  "20.513",
  "20.514",
  "20.526",
  "20.933",
  "20.939",
  "66.039",
  "66.040",
  "66.045",
  "66.049",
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
  data?: { hitCount?: number; oppHits?: GrantsSearchHit[] };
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

function classifyCat06Subsection(alns: string[], title: string): string {
  const lower = title.toLowerCase();
  if (
    alns.includes("20.507") ||
    alns.includes("20.509") ||
    alns.includes("20.513") ||
    alns.includes("20.500") ||
    /transit|bus|mobility|paratransit/i.test(lower)
  ) {
    return "public_transportation_subsidies";
  }
  if (/charger|charging|evse|refuel/i.test(lower)) {
    return "home_charger_charging_infrastructure";
  }
  if (/school bus|fleet|heavy-duty|diesel|low-no/i.test(lower)) {
    return "clean_vehicle_fleet_incentives";
  }
  return "ev_tax_credits_state_rebates";
}

export async function syncGrantsGovCat06(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  let needsReviewCount = 0;
  const errors: QuarantineError[] = [];

  const matchedHits: GrantsSearchHit[] = [];
  const seenIds = new Set<string>();

  for (const kw of ["transit", "school bus", "electric vehicle"]) {
    const searchRes = await fetchJsonWithRetry<GrantsSearchRes>(
      "https://api.grants.gov/v1/api/search2",
      {
        method: "POST",
        body: JSON.stringify({
          rows: PAGE_ROWS,
          startRecordNum: 0,
          oppStatuses: "forecasted|posted",
          keyword: kw,
        }),
        timeoutMs: 25000,
        delayAfterMs: 300,
      }
    );

    const hits = searchRes.data?.oppHits ?? [];
    for (const h of hits) {
      if (!h.id || seenIds.has(h.id)) continue;
      const alnMatch = (h.cfdaList ?? []).some((c) => CAT06_ALNS.has(c.trim()));
      const kwMatch =
        /clean school bus|clean heavy|low or no|electric vehicle|ev charging|transit mobility|section 5310|zero emission bus/i.test(
          h.title ?? ""
        );
      if (alnMatch || kwMatch) {
        seenIds.add(h.id);
        matchedHits.push(h);
      }
    }
  }

  for (const hit of matchedHits.slice(0, 20)) {
    const detail = await fetchJsonWithRetry<GrantsDetailRes>(
      "https://api.grants.gov/v1/api/fetchOpportunity",
      {
        method: "POST",
        body: JSON.stringify({ opportunityId: Number(hit.id) || hit.id }),
        timeoutMs: 20000,
        delayAfterMs: 200,
      }
    );

    const d = detail.data;
    const rawTitle =
      sanitizeHtmlToText(d?.opportunityTitle ?? hit.title ?? "") ??
      `DOT Clean Transit Grant ${hit.number ?? hit.id}`;
    const title = smartTitleCase(rawTitle);
    const oppNum =
      scrubJunkString(d?.opportunityNumber ?? hit.number) ?? String(hit.id);
    const alns = (hit.cfdaList ?? []).map((x) => x.trim()).filter(Boolean);

    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId: oppNum,
      payload: {
        hit: {
          id: hit.id,
          number: hit.number,
          title: hit.title,
          oppStatus: hit.oppStatus,
          openDate: hit.openDate,
          closeDate: hit.closeDate,
          cfdaList: [...alns].sort(),
        },
        detailTitle: d?.opportunityTitle,
        synopsisDesc: d?.synopsis?.synopsisDesc ?? d?.forecast?.forecastDesc,
        awardCeiling: d?.synopsis?.awardCeiling ?? d?.forecast?.awardCeiling,
        awardFloor: d?.synopsis?.awardFloor ?? d?.forecast?.awardFloor,
      },
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const desc =
      sanitizeHtmlToText(
        d?.synopsis?.synopsisDesc ?? d?.forecast?.forecastDesc ?? ""
      ) ?? "";
    const department =
      sanitizeHtmlToText(
        d?.topAgencyDetails?.agencyName ??
          d?.agencyDetails?.agencyName ??
          hit.agency ??
          "U.S. Department of Transportation"
      ) ?? "U.S. Department of Transportation";

    const maxAmount = parseMoney(
      d?.synopsis?.awardCeiling ?? d?.forecast?.awardCeiling
    );
    const minAmount = parseMoney(
      d?.synopsis?.awardFloor ?? d?.forecast?.awardFloor
    );
    const closeDate = parseUsDate(
      d?.synopsis?.responseDate ??
        d?.forecast?.estApplicationResponseDate ??
        hit.closeDate
    );
    const openDate = parseUsDate(d?.synopsis?.postingDate ?? hit.openDate);
    const isForecast = hit.oppStatus?.toLowerCase() === "forecasted";
    const subsection = classifyCat06Subsection(alns, title);
    const grantsUrl = `https://www.grants.gov/search-results-detail/${encodeURIComponent(
      String(hit.id)
    )}`;

    const listing: CanonicalListingInput = {
      canonicalKey: `cat06:nofo:${oppNum.toLowerCase()}`,
      slug: `${toSlug(rawTitle).slice(0, 68)}-${toSlug(oppNum).slice(0, 18)}`,
      sourceKey: SOURCE_KEY,
      externalId: oppNum,
      fieldOwnership: "api_authoritative",
      primaryCategory: "06",
      subsection,
      tags: ["grants-gov", "ev-transportation", "nofo", ...alns.map((a) => `aln-${a}`)],
      entityType: "opportunity",
      sourceClassification: "government",
      title,
      summary: buildShortSummary(desc) ?? `${title} (${oppNum})`,
      description: desc || undefined,
      department,
      geography: {
        country: "US",
        scope: "nationwide",
        states: ["ALL"],
        level: "federal",
      },
      audienceTypes: ["nonprofit", "business"],
      assistanceType: "grant",
      benefitAmount: maxAmount
        ? {
            displayText: `Up to $${maxAmount.toLocaleString("en-US")}`,
            minAmount,
            maxAmount,
            kind: "fixed_or_cap",
          }
        : { displayText: "Federal transit / clean fleet award", kind: "variable" },
      dates: { openDate, closeDate, isOngoing: false },
      status: isForecast ? "upcoming" : "open",
      officialApplicationUrl: grantsUrl,
      officialSourceUrl: grantsUrl,
      categorySpecificData: {
        subsection,
        incentiveFormat: "fleet_grant_or_rebate",
        opportunityNumber: oppNum,
        aln: alns[0],
        assistanceListingNumber: alns[0],
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    };

    const upRes = await upsertCanonicalOpportunity(listing, dryRun);
    if (upRes.action === "quarantined") errors.push(...upRes.errors);
    else if (upRes.action === "inserted") insertedCount += 1;
    else updatedCount += 1;
    if (upRes.needsReview) needsReviewCount += 1;
  }

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status: "completed",
    fetchedCount: Math.min(20, matchedHits.length),
    unchangedSkipped,
    insertedCount,
    updatedCount,
    needsReviewCount,
    quarantinedCount: errors.length,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
