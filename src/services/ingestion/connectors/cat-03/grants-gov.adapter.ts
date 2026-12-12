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
const SOURCE_KEY = "grants_gov_cat03";
const PAGE_ROWS = 500;

const CAT03_ALNS = new Set([
  "93.778",
  "93.767",
  "93.224",
  "93.527",
  "93.217",
  "93.917",
  "93.958",
  "93.959",
  "93.898",
  "93.779",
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

function classifyCat03Subsection(alns: string[]): string {
  if (alns.includes("93.778") || alns.includes("93.767") || alns.includes("93.779")) {
    return "public_health_coverage";
  }
  if (alns.includes("93.224") || alns.includes("93.527")) {
    return "free_low_cost_health_centres";
  }
  if (alns.includes("93.917")) return "medical_assistance_charity_care";
  if (alns.includes("93.958") || alns.includes("93.959")) return "mental_health_services";
  return "preventive_healthcare";
}

export async function syncGrantsGovCat03(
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
          agencies: "HHS-HRSA|HHS-SAMHSA|HHS-CDC|HHS-CMS|HHS-ACL",
        }),
        timeoutMs: 20000,
        delayAfterMs: 250,
      }
    );

    const hits = res.data?.oppHits ?? [];
    for (const hit of hits) {
      const cfdas = (hit.cfdaList ?? []).map((c) => c.trim());
      if (cfdas.some((c) => CAT03_ALNS.has(c))) {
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

    const oppNumber = payload.opportunityNumber;
    const rawTitle = payload.opportunityTitle || `Grants.gov ${oppNumber}`;
    const description = sanitizeHtmlToText(payload.synopsisDesc);
    const agency =
      payload.agencyName || "U.S. Department of Health & Human Services";

    const openDate = parseUsDate(hit.openDate ?? payload.postingDate ?? undefined);
    let closeDate = parseUsDate(hit.closeDate ?? payload.responseDate ?? undefined);
    if (openDate && closeDate && closeDate < openDate) {
      closeDate = null;
    }

    const minAmount = parseMoney(payload.awardFloor);
    const maxAmount = parseMoney(payload.awardCeiling);
    const cfdas = (hit.cfdaList ?? []).filter((c) => CAT03_ALNS.has(c.trim()));

    const candidate: CanonicalListingInput = {
      canonicalKey: `cat03:grants-gov:${oppId}`,
      slug: `${toSlug(rawTitle).slice(0, 72)}-${oppId}`,
      sourceKey: SOURCE_KEY,
      externalId: oppId,
      fieldOwnership: "api_authoritative",
      primaryCategory: "03",
      subsection: classifyCat03Subsection(cfdas),
      tags: ["Grants.gov", "NOFO", oppNumber, ...cfdas].slice(0, 8),
      entityType: "opportunity",
      sourceClassification: "government",
      title: smartTitleCase(rawTitle),
      summary: buildShortSummary(description),
      description: description || undefined,
      department: smartTitleCase(agency),
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
      audienceTypes: ["nonprofit", "individual", "family"],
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
      dates: { openDate, closeDate, isOngoing: false },
      status: hit.oppStatus === "forecasted" ? "upcoming" : "open",
      officialApplicationUrl: `https://www.grants.gov/search-results-detail/${oppId}`,
      officialSourceUrl: `https://www.grants.gov/search-results-detail/${oppId}`,
      keyFacts: [
        { label: "Opportunity #", value: oppNumber },
        ...(cfdas[0] ? [{ label: "Assistance Listing", value: cfdas[0] }] : []),
      ],
      categorySpecificData: { aln: cfdas[0], opportunityNumber: oppNumber },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    };

    const res = await upsertCanonicalOpportunity(candidate, dryRun);
    if (res.action === "quarantined") errors.push(...res.errors);
    else if (res.action === "inserted") insertedCount += 1;
    else {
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
