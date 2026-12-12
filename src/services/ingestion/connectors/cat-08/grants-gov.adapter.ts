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
const SOURCE_KEY = "grants_gov_cat08";
const PAGE_ROWS = 200;

const CAT08_ALNS = new Set([
  "17.258",
  "17.259",
  "17.278",
  "17.285",
  "17.207",
  "17.245",
  "17.274",
  "17.264",
  "17.277",
  "17.270",
  "17.268",
  "17.261",
  "11.032",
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

function isCat08Hit(hit: GrantsSearchHit): boolean {
  const cfdaHit = (hit.cfdaList ?? []).some((c) => CAT08_ALNS.has(c.trim()));
  if (cfdaHit) return true;

  const agency = (hit.agency ?? "").toUpperCase();
  const title = (hit.title ?? "").toLowerCase();
  if (agency.startsWith("DOL") || agency.includes("ETA") || agency.includes("NTIA")) {
    return /wioa|apprenticeship|workforce|job training|youthbuild|dislocated|digital equity|career|reentry/i.test(
      title
    );
  }
  return /\b(wioa|apprenticeship|youthbuild|workforce development|job training|career pathway|digital equity)\b/i.test(
    title
  );
}

export async function syncGrantsGovCat08(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const queries = ["WIOA", "apprenticeship", "workforce training", "digital equity"];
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
      if (hit.id && !uniqueHits.has(hit.id) && isCat08Hit(hit)) {
        uniqueHits.set(hit.id, hit);
      }
    }
  }

  const hits = Array.from(uniqueHits.values()).slice(0, 35);

  for (const hit of hits) {
    const externalId = `grantsgov-cat08-${hit.id}`;
    const detail = await fetchJsonWithRetry<GrantsDetailRes>(
      "https://api.grants.gov/v1/api/fetchOpportunity",
      {
        method: "POST",
        body: JSON.stringify({ opportunityId: Number(hit.id) || hit.id }),
        timeoutMs: 15000,
        delayAfterMs: 200,
      }
    ).catch(() => null);

    const payload = { hit, detail: detail?.data ?? null };
    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId,
      payload,
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const d = detail?.data;
    const rawTitle = d?.opportunityTitle ?? hit.title ?? "Workforce Training Opportunity";
    const title = smartTitleCase(sanitizeHtmlToText(rawTitle) ?? rawTitle);
    const agencyName =
      d?.topAgencyDetails?.agencyName ??
      d?.agencyDetails?.agencyName ??
      hit.agency ??
      "U.S. Department of Labor";

    const syn = d?.synopsis;
    const fc = d?.forecast;
    const rawDesc =
      scrubJunkString(syn?.synopsisDesc) ??
      scrubJunkString(fc?.forecastDesc) ??
      `${title} federal workforce training and skill development grant opportunity.`;

    const ceiling = parseMoney(syn?.awardCeiling ?? fc?.awardCeiling);
    const floor = parseMoney(syn?.awardFloor ?? fc?.awardFloor);
    const closeDate =
      parseUsDate(syn?.responseDate) ??
      parseUsDate(fc?.estApplicationResponseDate) ??
      parseUsDate(hit.closeDate);
    const openDate = parseUsDate(syn?.postingDate) ?? parseUsDate(hit.openDate);

    const matchedAln = (hit.cfdaList ?? []).find((c) => CAT08_ALNS.has(c.trim()));
    const titleLower = title.toLowerCase();
    const subsection = titleLower.includes("apprenticeship")
      ? "registered_apprenticeships_trade_skills"
      : titleLower.includes("digital equity") || titleLower.includes("cyber")
        ? "digital_skills_cybersecurity"
        : "wioa_workforce_vocational_training";

    const url = `https://www.grants.gov/search-results-detail/${hit.id}`;
    const isForecast = hit.oppStatus?.toLowerCase() === "forecasted";

    const candidate: CanonicalListingInput = {
      canonicalKey: `cat08:grantsgov:${hit.id}`,
      slug: `${toSlug(title).slice(0, 80)}-${hit.id}`,
      sourceKey: SOURCE_KEY,
      externalId,
      fieldOwnership: "api_authoritative",
      primaryCategory: "08",
      subsection,
      tags: [
        "grants-gov",
        "workforce-nofo",
        ...(matchedAln ? [`aln-${matchedAln}`] : []),
      ],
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
          "Eligible workforce boards, community colleges, state agencies, nonprofits, or apprenticeship sponsors per the NOFO.",
      },
      dates: {
        openDate,
        closeDate,
        isOngoing: !closeDate,
      },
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
        trainingFormat: subsection.includes("apprenticeship")
          ? "registered_apprenticeship"
          : "in_person_or_etpl",
        sector: "multi_sector_in_demand",
        educationRequirement: "no_degree_required",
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
