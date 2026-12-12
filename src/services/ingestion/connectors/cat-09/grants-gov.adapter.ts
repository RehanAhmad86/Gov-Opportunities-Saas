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
const SOURCE_KEY = "grants_gov_cat09";
const PAGE_ROWS = 150;

const CAT09_ALNS = new Set([
  "14.537",
  "14.401",
  "14.400",
  "16.524",
  "16.575",
  "16.576",
  "16.588",
  "21.008",
  "97.010",
  "93.671",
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

function isCat09Hit(hit: GrantsSearchHit): boolean {
  const cfdaHit = (hit.cfdaList ?? []).some((c) => CAT09_ALNS.has(c.trim()));
  if (cfdaHit) return true;

  const agency = (hit.agency ?? "").toUpperCase();
  const title = (hit.title ?? "").toLowerCase();
  if (
    agency.includes("DOJ") ||
    agency.includes("OJP") ||
    agency.includes("OVW") ||
    agency.includes("OVC") ||
    agency.includes("HUD") ||
    agency.includes("TREAS") ||
    agency.includes("DHS")
  ) {
    return /legal|eviction|fair housing|taxpayer clinic|litc|victim services|domestic violence|citizenship|immigration|reentry/i.test(
      title
    );
  }
  return false;
}

export async function syncGrantsGovCat09(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const queries = [
    "eviction protection",
    "legal assistance for victims",
    "low income taxpayer clinic",
    "fair housing initiatives",
  ];
  const uniqueHits = new Map<string, GrantsSearchHit>();

  for (const kw of queries) {
    const res = await fetchJsonWithRetry<GrantsSearchRes>(
      "https://api.grants.gov/v1/api/search2",
      {
        method: "POST",
        body: JSON.stringify({
          keyword: kw,
          oppStatuses: "forecasted|posted",
          rows: PAGE_ROWS,
        }),
        timeoutMs: 20000,
        delayAfterMs: 250,
      }
    );

    for (const hit of res.data?.oppHits ?? []) {
      if (hit.id && !uniqueHits.has(hit.id) && isCat09Hit(hit)) {
        uniqueHits.set(hit.id, hit);
      }
    }
  }

  const hits = Array.from(uniqueHits.values()).slice(0, 30);

  for (const hit of hits) {
    const externalId = `grantsgov-cat09-${hit.id}`;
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
    const rawTitle = d?.opportunityTitle ?? hit.title ?? "Legal Assistance Grant";
    const title = smartTitleCase(sanitizeHtmlToText(rawTitle) ?? rawTitle);
    const agencyName =
      d?.topAgencyDetails?.agencyName ??
      d?.agencyDetails?.agencyName ??
      hit.agency ??
      "U.S. Department of Justice";

    const syn = d?.synopsis;
    const fc = d?.forecast;
    const rawDesc =
      scrubJunkString(syn?.synopsisDesc) ??
      scrubJunkString(fc?.forecastDesc) ??
      `${title} federal legal assistance and victim rights funding opportunity.`;

    const ceiling = parseMoney(syn?.awardCeiling ?? fc?.awardCeiling);
    const floor = parseMoney(syn?.awardFloor ?? fc?.awardFloor);
    const closeDate =
      parseUsDate(syn?.responseDate) ??
      parseUsDate(fc?.estApplicationResponseDate) ??
      parseUsDate(hit.closeDate);
    const openDate = parseUsDate(syn?.postingDate) ?? parseUsDate(hit.openDate);

    const matchedAln = (hit.cfdaList ?? []).find((c) => CAT09_ALNS.has(c.trim()));
    const titleLower = title.toLowerCase();
    const subsection =
      titleLower.includes("eviction") || titleLower.includes("fair housing")
        ? "eviction_housing_legal_support"
        : titleLower.includes("victim") || titleLower.includes("violence")
          ? "family_dv_legal_services"
          : titleLower.includes("citizen") || titleLower.includes("immigra")
            ? "immigration_legal_assistance"
            : "consumer_tax_victim_justice";

    const url = `https://www.grants.gov/search-results-detail/${hit.id}`;
    const isForecast = hit.oppStatus?.toLowerCase() === "forecasted";

    const candidate: CanonicalListingInput = {
      canonicalKey: `cat09:grantsgov:${hit.id}`,
      slug: `${toSlug(title).slice(0, 80)}-${hit.id}`,
      sourceKey: SOURCE_KEY,
      externalId,
      fieldOwnership: "api_authoritative",
      primaryCategory: "09",
      subsection,
      tags: ["grants-gov", "legal-aid-nofo", ...(matchedAln ? [`aln-${matchedAln}`] : [])],
      entityType: "opportunity",
      sourceClassification: "government",
      title,
      summary: buildShortSummary(sanitizeHtmlToText(rawDesc), 230) || title,
      description: buildShortSummary(sanitizeHtmlToText(rawDesc), 3500) || undefined,
      department: sanitizeHtmlToText(agencyName) ?? agencyName,
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
      audienceTypes: ["nonprofit", "individual"],
      assistanceType: "grant",
      benefitAmount: ceiling
        ? {
            displayText: `Up to $${ceiling.toLocaleString("en-US")}`,
            minAmount: floor ?? undefined,
            maxAmount: ceiling,
            kind: "fixed_or_cap",
          }
        : undefined,
      eligibility: {
        summary:
          "Eligible legal aid organizations, state/local courts, victim service nonprofits, and tribal governments per NOFO.",
      },
      dates: { openDate, closeDate, isOngoing: !closeDate },
      status: isForecast ? "upcoming" : "open",
      officialApplicationUrl: url,
      officialSourceUrl: url,
      keyFacts: [
        ...(hit.number ? [{ label: "NOFO", value: hit.number, tone: "highlight" as const }] : []),
        ...(matchedAln ? [{ label: "ALN", value: matchedAln, tone: "neutral" as const }] : []),
        {
          label: "Status",
          value: isForecast ? "Forecasted" : "Open / Posted",
          tone: "neutral",
        },
      ],
      categorySpecificData: {
        subsection,
        aln: matchedAln,
        grantsGovId: hit.id,
        opportunityNumber: hit.number,
        serviceFormat: "full_legal_representation",
        costToClient: "free",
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
