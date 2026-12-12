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
const SOURCE_KEY = "grants_gov_cat02";
const PAGE_ROWS = 500;

const CAT02_ALNS = new Set([
  "14.871",
  "14.850",
  "14.239",
  "14.231",
  "14.267",
  "14.241",
  "14.169",
  "14.870",
  "10.410",
  "10.415",
  "10.417",
  "10.427",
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

function classifyCat02Subsection(alns: string[]): string {
  if (alns.includes("14.871") || alns.includes("14.870")) return "housing_choice_vouchers";
  if (alns.includes("14.850")) return "public_housing";
  if (alns.includes("10.410") || alns.includes("10.417")) return "first_time_homebuyer";
  if (alns.includes("14.169")) return "mortgage_foreclosure_assistance";
  if (alns.includes("14.267") || alns.includes("14.231")) return "homelessness_shelter_support";
  if (alns.includes("10.415")) return "affordable_housing";
  return "rental_assistance";
}

export async function syncGrantsGovCat02(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  let needsReviewCount = 0;
  const errors: QuarantineError[] = [];

  const matchedHits = new Map<string, GrantsSearchHit>();
  for (let start = 0; ; start += PAGE_ROWS) {
    const res = await fetchJsonWithRetry<GrantsSearchRes>(
      "https://api.grants.gov/v1/api/search2",
      {
        method: "POST",
        body: JSON.stringify({
          rows: PAGE_ROWS,
          startRecordNum: start,
          oppStatuses: "posted|forecasted",
          agencies: "HUD|USDA",
        }),
        timeoutMs: 20000,
        delayAfterMs: 250,
      }
    );

    const hits = res.data?.oppHits ?? [];
    for (const hit of hits) {
      const cfdas = (hit.cfdaList ?? []).map((c) => c.trim());
      if (cfdas.some((c) => CAT02_ALNS.has(c))) {
        matchedHits.set(String(hit.id), hit);
      }
    }

    const hitCount = res.data?.hitCount ?? 0;
    if (hits.length === 0 || start + hits.length >= hitCount || start >= 5000) {
      break;
    }
  }

  for (const [oppId, hit] of matchedHits) {
    const detail = await fetchJsonWithRetry<GrantsDetailRes>(
      "https://api.grants.gov/v1/api/fetchOpportunity",
      {
        method: "POST",
        body: JSON.stringify({ opportunityId: Number(oppId) }),
        timeoutMs: 15000,
        delayAfterMs: 200,
      }
    );

    const payload = {
      hit,
      opportunityNumber: detail.data?.opportunityNumber ?? hit.number ?? oppId,
      opportunityTitle: detail.data?.opportunityTitle ?? hit.title ?? "",
      synopsisDesc:
        detail.data?.synopsis?.synopsisDesc ??
        detail.data?.forecast?.forecastDesc ??
        "",
      awardFloor:
        detail.data?.synopsis?.awardFloor ??
        detail.data?.forecast?.awardFloor ??
        null,
      awardCeiling:
        detail.data?.synopsis?.awardCeiling ??
        detail.data?.forecast?.awardCeiling ??
        null,
      responseDate:
        detail.data?.synopsis?.responseDate ??
        detail.data?.forecast?.estApplicationResponseDate ??
        null,
      postingDate: detail.data?.synopsis?.postingDate ?? null,
      agencyName:
        detail.data?.topAgencyDetails?.agencyName ??
        detail.data?.agencyDetails?.agencyName ??
        hit.agency ??
        "",
    };
    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId: oppId,
      payload,
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const oppNumber = detail.data?.opportunityNumber ?? hit.number ?? oppId;
    const rawTitle =
      detail.data?.opportunityTitle ?? hit.title ?? `Grants.gov ${oppNumber}`;
    const descHtml =
      detail.data?.synopsis?.synopsisDesc ?? detail.data?.forecast?.forecastDesc ?? "";
    const description = sanitizeHtmlToText(descHtml);
    const agency =
      detail.data?.topAgencyDetails?.agencyName ??
      detail.data?.agencyDetails?.agencyName ??
      hit.agency ??
      "U.S. Department of Housing and Urban Development";

    const openDate = parseUsDate(hit.openDate ?? detail.data?.synopsis?.postingDate);
    let closeDate = parseUsDate(
      hit.closeDate ??
        detail.data?.synopsis?.responseDate ??
        detail.data?.forecast?.estApplicationResponseDate
    );
    if (openDate && closeDate && closeDate < openDate) {
      closeDate = null;
    }

    const minAmount = parseMoney(
      detail.data?.synopsis?.awardFloor ?? detail.data?.forecast?.awardFloor
    );
    const maxAmount = parseMoney(
      detail.data?.synopsis?.awardCeiling ?? detail.data?.forecast?.awardCeiling
    );
    const cfdas = (hit.cfdaList ?? []).filter((c) => CAT02_ALNS.has(c.trim()));

    const candidate: CanonicalListingInput = {
      canonicalKey: `cat02:grants-gov:${oppId}`,
      slug: `${toSlug(rawTitle).slice(0, 72)}-${oppId}`,
      sourceKey: SOURCE_KEY,
      externalId: oppId,
      fieldOwnership: "api_authoritative",
      primaryCategory: "02",
      subsection: classifyCat02Subsection(cfdas),
      tags: ["Grants.gov", "NOFO", oppNumber, ...cfdas].slice(0, 8),
      entityType: "opportunity",
      sourceClassification: "government",
      title: smartTitleCase(rawTitle),
      summary: buildShortSummary(description),
      description: description || undefined,
      department: smartTitleCase(agency),
      geography: {
        country: "US",
        scope: "nationwide",
        states: ["ALL"],
        level: "federal",
      },
      audienceTypes: ["nonprofit", "family", "individual"],
      assistanceType: "grant",
      isLoanNotGrant: false,
      benefitAmount:
        maxAmount || minAmount
          ? {
              displayText: maxAmount
                ? `Up to $${maxAmount.toLocaleString("en-US")}`
                : `From $${minAmount!.toLocaleString("en-US")}`,
              minAmount,
              maxAmount,
              kind: "fixed_or_cap",
            }
          : undefined,
      dates: {
        openDate,
        closeDate,
        isOngoing: false,
      },
      status: hit.oppStatus === "forecasted" ? "upcoming" : "open",
      officialApplicationUrl: `https://www.grants.gov/search-results-detail/${oppId}`,
      officialSourceUrl: `https://www.grants.gov/search-results-detail/${oppId}`,
      keyFacts: [
        { label: "Opportunity #", value: oppNumber },
        ...(cfdas[0] ? [{ label: "Assistance Listing", value: cfdas[0] }] : []),
      ],
      categorySpecificData: {
        aln: cfdas[0],
        opportunityNumber: oppNumber,
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    };

    const res = await upsertCanonicalOpportunity(candidate, dryRun);
    if (res.action === "quarantined") {
      errors.push(...res.errors);
    } else if (res.action === "inserted") {
      insertedCount += 1;
    } else {
      updatedCount += 1;
      if (res.needsReview) needsReviewCount += 1;
    }
  }

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status: "completed",
    fetchedCount: matchedHits.size,
    unchangedSkipped,
    insertedCount,
    updatedCount,
    needsReviewCount,
    quarantinedCount: errors.length,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
