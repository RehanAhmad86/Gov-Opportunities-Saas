import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import {
  buildShortSummary,
  sanitizeHtmlToText,
  scrubJunkString,
  smartTitleCase,
  toSlug,
} from "@/lib/validation/sanitize-html";
import { OpportunityModel } from "@/models/Opportunity";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import type {
  CanonicalListingInput,
  QuarantineError,
  SyncSourceResult,
} from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "grants_gov_cat11";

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

export async function syncGrantsGovCat11(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  // Preload Grants.gov IDs, URLs, and slugs already owned by Categories 01-10
  // so Cat 11 never duplicates or steals an already-categorized federal NOFO.
  const foreignDocs = await OpportunityModel.find(
    { primaryCategory: { $ne: "11" } },
    { slug: 1, officialApplicationUrl: 1, "categorySpecificData.grantsGovId": 1 }
  ).lean();
  const foreignGrantsGovIds = new Set<string>();
  const foreignUrls = new Set<string>();
  const foreignSlugs = new Set<string>();
  for (const doc of foreignDocs) {
    if (doc.slug) foreignSlugs.add(doc.slug);
    if (doc.officialApplicationUrl) foreignUrls.add(doc.officialApplicationUrl);
    const ggId = (doc.categorySpecificData as Record<string, unknown> | undefined)
      ?.grantsGovId;
    if (ggId !== undefined && ggId !== null) foreignGrantsGovIds.add(String(ggId));
  }

  // Grants.gov eligibilities "12|13" returns 501(c)(3) and non-501(c)(3) nonprofits
  const queries = [
    { eligibilities: "12|13", keyword: "community" },
    { eligibilities: "12|13", keyword: "humanities" },
    { eligibilities: "12|13", keyword: "museums" },
    { eligibilities: "12|13", keyword: "AmeriCorps" },
  ];
  const uniqueHits = new Map<string, GrantsSearchHit>();

  for (const qObj of queries) {
    const res = await fetchJsonWithRetry<GrantsSearchRes>(
      "https://api.grants.gov/v1/api/search2",
      {
        method: "POST",
        body: JSON.stringify({
          eligibilities: qObj.eligibilities,
          keyword: qObj.keyword,
          oppStatuses: "forecasted|posted",
          rows: 60,
        }),
        timeoutMs: 20000,
        delayAfterMs: 250,
      }
    );

    for (const hit of res.data?.oppHits ?? []) {
      if (!hit.id || uniqueHits.has(hit.id)) continue;
      const hitUrl = `https://www.grants.gov/search-results-detail/${hit.id}`;
      if (foreignGrantsGovIds.has(String(hit.id)) || foreignUrls.has(hitUrl)) {
        continue;
      }
      uniqueHits.set(hit.id, hit);
    }
  }

  const hits = Array.from(uniqueHits.values()).slice(0, 32);

  for (const hit of hits) {
    const externalId = `grantsgov-cat11-${hit.id}`;
    const detail = await fetchJsonWithRetry<GrantsDetailRes>(
      "https://api.grants.gov/v1/api/fetchOpportunity",
      {
        method: "POST",
        body: JSON.stringify({ opportunityId: Number(hit.id) || hit.id }),
        timeoutMs: 15000,
        delayAfterMs: 200,
      }
    ).catch(() => null);

    const d = detail?.data;
    const rawTitle = d?.opportunityTitle ?? hit.title ?? "Federal Nonprofit Grant NOFO";
    const title = smartTitleCase(sanitizeHtmlToText(rawTitle) ?? rawTitle);
    const candidateSlug = `${toSlug(title).slice(0, 80)}-${hit.id}`;
    if (foreignSlugs.has(candidateSlug)) {
      unchangedSkipped += 1;
      continue;
    }

    const agencyName =
      d?.topAgencyDetails?.agencyName ??
      d?.agencyDetails?.agencyName ??
      hit.agency ??
      "U.S. Federal Grantmaking Agency";

    const syn = d?.synopsis;
    const fc = d?.forecast;
    const rawDesc =
      scrubJunkString(syn?.synopsisDesc) ??
      scrubJunkString(fc?.forecastDesc) ??
      `${title} federal grant opportunity open to 501(c)(3) and nonprofit organizations.`;

    const ceiling = parseMoney(syn?.awardCeiling ?? fc?.awardCeiling);
    const floor = parseMoney(syn?.awardFloor ?? fc?.awardFloor);
    const closeDate =
      parseUsDate(syn?.responseDate) ??
      parseUsDate(fc?.estApplicationResponseDate) ??
      parseUsDate(hit.closeDate);
    const openDate = parseUsDate(syn?.postingDate) ?? parseUsDate(hit.openDate);

    // Hash only deterministic hit + extracted scalar detail fields so volatile
    // upstream HashSet array ordering inside Grants.gov JSON never triggers false updates.
    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId,
      payload: {
        hit: {
          ...hit,
          cfdaList: [...(hit.cfdaList ?? [])].sort(),
        },
        mappedDetail: {
          title,
          agencyName,
          rawDesc,
          ceiling,
          floor,
          openDate: openDate ? openDate.toISOString() : null,
          closeDate: closeDate ? closeDate.toISOString() : null,
        },
      },
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const titleLower = title.toLowerCase();
    const subsection =
      titleLower.includes("art") ||
      titleLower.includes("humanit") ||
      titleLower.includes("museum") ||
      titleLower.includes("librar")
        ? "arts_humanities_science_research"
        : titleLower.includes("community") || titleLower.includes("housing")
          ? "community_development_capacity"
          : "federal_state_nonprofit_grants";

    const matchedAln = hit.cfdaList?.[0]?.trim();
    const url = `https://www.grants.gov/search-results-detail/${hit.id}`;
    const isForecast = hit.oppStatus?.toLowerCase() === "forecasted";

    const candidate: CanonicalListingInput = {
      canonicalKey: `cat11:grantsgov:${hit.id}`,
      slug: `${toSlug(title).slice(0, 80)}-${hit.id}`,
      sourceKey: SOURCE_KEY,
      externalId,
      fieldOwnership: "api_authoritative",
      primaryCategory: "11",
      subsection,
      tags: ["grants-gov", "nonprofit-nofo", "501c3-eligible"],
      entityType: "opportunity",
      sourceClassification: "government",
      title,
      summary: buildShortSummary(sanitizeHtmlToText(rawDesc), 230) || title,
      description: buildShortSummary(sanitizeHtmlToText(rawDesc), 3500) || undefined,
      department: sanitizeHtmlToText(agencyName) ?? agencyName,
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
      audienceTypes: ["nonprofit"],
      assistanceType: "grant",
      isLoanNotGrant: false,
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
          "Open to 501(c)(3) and eligible nonprofit organizations (Grants.gov eligibility codes 12 & 13); free SAM.gov UEI required.",
      },
      dates: { openDate, closeDate, isOngoing: !closeDate },
      status: isForecast ? "upcoming" : "open",
      officialApplicationUrl: url,
      officialSourceUrl: url,
      keyFacts: [
        ...(hit.number ? [{ label: "NOFO", value: hit.number, tone: "highlight" as const }] : []),
        { label: "Source Origin", value: "Official Federal Gov", tone: "highlight" },
      ],
      categorySpecificData: {
        subsection,
        aln: matchedAln,
        grantsGovId: hit.id,
        opportunityNumber: hit.number,
        fundingSourceOrigin: "federal_government",
        eligibleOrgStatuses: ["501c3_public_charity", "non_501c3_nonprofit"],
        grantTerms: {
          awardFloorUsd: floor ?? undefined,
          awardCeilingUsd: ceiling ?? undefined,
          allowsGeneralOperatingSupport: false,
          requiresLetterOfInquiry: false,
        },
        complianceRequirements: {
          requiresSamUei: true,
          requiresIrs990History: true,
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
