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
const PAGE_ROWS = 500;
const CAT01_ALNS = new Set([
  "10.551",
  "10.557",
  "10.569",
  "10.646",
  "93.558",
  "93.568",
  "93.569",
  "97.024",
  "97.048",
  "97.049",
  "97.050",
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

export async function syncGrantsGovCat01(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  let needsReviewCount = 0;
  const errors: QuarantineError[] = [];

  // Full pagination over active posted/forecasted grants; route locally via cfdaList
  const matchedHits = new Map<string, GrantsSearchHit>();
  for (let start = 0; ; start += PAGE_ROWS) {
    const res = await fetchJsonWithRetry<GrantsSearchRes>(
      "https://api.grants.gov/v1/api/search2",
      {
        method: "POST",
        body: JSON.stringify({
          rows: PAGE_ROWS,
          startRecordNum: start,
          oppStatuses: "forecasted|posted",
        }),
      }
    );
    const hits = res.data?.oppHits ?? [];
    for (const h of hits) {
      if (h.cfdaList?.some((c) => CAT01_ALNS.has(c))) {
        matchedHits.set(h.id, h);
      }
    }
    const total = res.data?.hitCount ?? 0;
    if (hits.length === 0 || start + PAGE_ROWS >= total) break;
  }

  const fetchedCount = matchedHits.size;
  const now = new Date();

  for (const hit of matchedHits.values()) {
    const stage = await checkAndStageRawPayload({
      sourceKey: "grants_gov",
      externalId: hit.id,
      payload: hit,
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    // Only call fetchOpportunity when new or search metadata changed
    if (!stage.shouldProcess) {
      unchangedSkipped++;
      continue;
    }

    const detailRes = await fetchJsonWithRetry<GrantsDetailRes>(
      "https://api.grants.gov/v1/api/fetchOpportunity",
      {
        method: "POST",
        body: JSON.stringify({ opportunityId: Number(hit.id) }),
      }
    );
    const d = detailRes.data;
    const block = d?.synopsis ?? d?.forecast;
    const rawDesc = d?.synopsis?.synopsisDesc ?? d?.forecast?.forecastDesc;
    const cleanDesc = sanitizeHtmlToText(rawDesc);

    const rawTitle = d?.opportunityTitle ?? hit.title ?? "";
    const title = smartTitleCase(scrubJunkString(rawTitle) ?? "");
    const agency =
      scrubJunkString(d?.topAgencyDetails?.agencyName) ??
      scrubJunkString(d?.agencyDetails?.agencyName) ??
      scrubJunkString(hit.agency) ??
      "U.S. Federal Agency";

    const closeDate = parseUsDate(
      hit.closeDate ??
        d?.synopsis?.responseDate ??
        d?.forecast?.estApplicationResponseDate
    );
    const openDate = parseUsDate(hit.openDate ?? d?.synopsis?.postingDate);
    const maxAmt = parseMoney(block?.awardCeiling);
    const minAmt = parseMoney(block?.awardFloor);

    const status =
      closeDate && closeDate < now
        ? "closed"
        : hit.oppStatus === "forecasted"
          ? "upcoming"
          : "open";

    const aln = hit.cfdaList?.find((c) => CAT01_ALNS.has(c)) ?? hit.cfdaList?.[0];
    const portalUrl = `https://www.grants.gov/search-results-detail/${hit.id}`;

    const candidate: CanonicalListingInput = {
      canonicalKey: `cat01:opportunity:grants-gov:${hit.id}`,
      slug: toSlug(`grants-gov-${hit.id}-${hit.number ?? ""}-${title}`),
      sourceKey: "grants_gov",
      externalId: hit.id,
      fieldOwnership: "api_authoritative",
      primaryCategory: "01",
      crossListedCategories: aln === "93.569" ? ["17"] : [],
      subsection: aln === "93.569" ? "low_income_family_support" : "emergency_financial_aid",
      tags: ["Grants.gov", ...(aln ? [`ALN ${aln}`] : [])],
      entityType: "opportunity",
      sourceClassification: "government",
      title,
      summary: buildShortSummary(cleanDesc),
      description: cleanDesc,
      department: agency,
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
      audienceTypes: ["nonprofit", "individual"],
      assistanceType: "grant",
      isLoanNotGrant: false,
      benefitAmount: maxAmt
        ? {
            displayText: `Up to $${maxAmt.toLocaleString("en-US")}`,
            minAmount: minAmt,
            maxAmount: maxAmt,
            kind: "fixed_or_cap",
          }
        : undefined,
      dates: { openDate, closeDate, isOngoing: false },
      status,
      officialApplicationUrl: portalUrl,
      officialSourceUrl: portalUrl,
      keyFacts: [
        ...(hit.number ? [{ label: "Opportunity #", value: hit.number }] : []),
        ...(aln ? [{ label: "Assistance Listing", value: aln }] : []),
        {
          label: "NOFO Status",
          value: hit.oppStatus === "forecasted" ? "Forecasted" : "Posted",
          tone: "highlight" as const,
        },
      ],
      categorySpecificData: {
        subsection: aln === "93.569" ? "low_income_family_support" : "emergency_financial_aid",
        assistanceListingNumber: aln,
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    };

    const res = await upsertCanonicalOpportunity(candidate, dryRun);
    if (res.action === "inserted") insertedCount++;
    else if (res.action === "updated") updatedCount++;
    else errors.push(...res.errors);
    if (res.needsReview) needsReviewCount++;
  }

  return {
    sourceKey: "grants_gov",
    dryRun,
    status: "completed",
    fetchedCount,
    unchangedSkipped,
    insertedCount,
    updatedCount,
    needsReviewCount,
    quarantinedCount: errors.length,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
