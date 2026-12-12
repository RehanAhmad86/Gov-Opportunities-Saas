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
const SOURCE_KEY = "grants_gov_cat17";

interface GrantsSearchHit {
  id: string;
  number?: string;
  title?: string;
  agency?: string;
  agencyCode?: string;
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

function classifyCat17Subsection(agCode: string, title: string): string {
  const t = title.toLowerCase();
  if (agCode.startsWith("DHS-FEMA") || /disaster|mitigation|firefighter|emergency|preparedness/i.test(t)) {
    return "disaster_relief_fema_sba";
  }
  if (agCode.startsWith("USDA-FNS") || /food|nutrition|shelter|efsp|tefap/i.test(t)) {
    return "emergency_food_211_shelter";
  }
  if (/librar|museum|americorps|civic|community/i.test(t) || agCode.startsWith("CNCS")) {
    return "civic_library_public_service";
  }
  return "special_state_city_initiative";
}

export async function syncGrantsGovCat17(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const foreignDocs = await OpportunityModel.find(
    { primaryCategory: { $ne: "17" } },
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

  const res = await fetchJsonWithRetry<GrantsSearchRes>(
    "https://api.grants.gov/v1/api/search2",
    {
      method: "POST",
      body: JSON.stringify({
        agencies: "DHS-FEMA|USDA-FNS|HUD|CNCS",
        oppStatuses: "posted|forecasted",
        rows: 40,
      }),
      timeoutMs: 15000,
      delayAfterMs: 250,
    }
  );

  const uniqueHits = (res.data?.oppHits ?? []).filter((h) => Boolean(h.id)).slice(0, 30);

  for (const hit of uniqueHits) {
    const oppIdNum = Number(hit.id);
    if (!Number.isFinite(oppIdNum)) continue;

    const hitUrl = `https://www.grants.gov/search-results-detail/${hit.id}`;
    const candidateSlug = toSlug(`${hit.title ?? "grant"}-${hit.number ?? hit.id}`).slice(0, 120);

    if (
      foreignGrantsGovIds.has(String(hit.id)) ||
      foreignGrantsGovIds.has(String(oppIdNum)) ||
      foreignUrls.has(hitUrl) ||
      foreignSlugs.has(candidateSlug)
    ) {
      unchangedSkipped += 1;
      continue;
    }

    const detail = await fetchJsonWithRetry<GrantsDetailRes>(
      "https://api.grants.gov/v1/api/fetchOpportunity",
      {
        method: "POST",
        body: JSON.stringify({ opportunityId: oppIdNum }),
        timeoutMs: 12000,
        delayAfterMs: 220,
      }
    );

    const payload = { hit, detail: detail.data ?? null };
    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId: hit.id,
      payload,
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const rawTitle =
      scrubJunkString(detail.data?.opportunityTitle ?? hit.title ?? "") ??
      `Community & Disaster Grant ${hit.number ?? hit.id}`;
    const title = smartTitleCase(rawTitle).slice(0, 240);
    const agencyName =
      scrubJunkString(detail.data?.agencyDetails?.agencyName) ??
      scrubJunkString(detail.data?.topAgencyDetails?.agencyName) ??
      scrubJunkString(hit.agency) ??
      "FEMA / USDA-FNS / HUD / CNCS";

    const descHtml =
      detail.data?.synopsis?.synopsisDesc ??
      detail.data?.forecast?.forecastDesc ??
      "";
    const descText = sanitizeHtmlToText(descHtml);
    const awardFloor = parseMoney(
      detail.data?.synopsis?.awardFloor ?? detail.data?.forecast?.awardFloor
    );
    const awardCeiling = parseMoney(
      detail.data?.synopsis?.awardCeiling ?? detail.data?.forecast?.awardCeiling
    );
    const openDate = parseUsDate(detail.data?.synopsis?.postingDate ?? hit.openDate);
    let closeDate = parseUsDate(
      detail.data?.synopsis?.responseDate ??
        detail.data?.forecast?.estApplicationResponseDate ??
        hit.closeDate
    );
    if (openDate && closeDate && closeDate < openDate) closeDate = null;

    const isForecast = (hit.oppStatus ?? "").toLowerCase() === "forecasted";
    const subsection = classifyCat17Subsection(hit.agencyCode ?? "", title);

    let benefitText = "Federal Community / Disaster Grant";
    if (awardCeiling && awardFloor) {
      benefitText = `$${awardFloor.toLocaleString("en-US")} – $${awardCeiling.toLocaleString("en-US")} per award`;
    } else if (awardCeiling) {
      benefitText = `Up to $${awardCeiling.toLocaleString("en-US")} per award`;
    } else if (awardFloor) {
      benefitText = `From $${awardFloor.toLocaleString("en-US")}`;
    }

    const aln =
      Array.isArray(hit.cfdaList) && hit.cfdaList.length > 0 ? hit.cfdaList[0] : undefined;

    const candidate: CanonicalListingInput = {
      canonicalKey: `cat17:grantsgov:${hit.id}`,
      slug: candidateSlug,
      sourceKey: SOURCE_KEY,
      externalId: hit.id,
      fieldOwnership: "api_authoritative",
      primaryCategory: "17",
      subsection,
      tags: ["grants-gov", "community-disaster", isForecast ? "forecasted" : "posted"],
      entityType: "opportunity",
      sourceClassification: "government",
      title,
      summary: buildShortSummary(
        descText || `${agencyName} competitive Notice of Funding Opportunity (${hit.number ?? hit.id}).`
      ),
      description: descText || undefined,
      department: agencyName,
      geography: {
        country: "US",
        scope: "nationwide",
        states: ["ALL"],
        level: "federal",
      },
      audienceTypes: ["nonprofit", "individual"],
      assistanceType: "grant",
      isLoanNotGrant: false,
      benefitAmount: {
        displayText: benefitText.slice(0, 100),
        minAmount: awardFloor,
        maxAmount: awardCeiling,
        kind: awardCeiling ? "fixed_or_cap" : "variable",
      },
      eligibility: {
        summary: "Eligible state/local/tribal governments, community nonprofits, and public safety agencies per NOFO.",
      },
      dates: {
        openDate,
        closeDate,
        isOngoing: !closeDate,
      },
      status: isForecast ? "upcoming" : "open",
      officialApplicationUrl: hitUrl,
      officialSourceUrl: hitUrl,
      keyFacts: [
        { label: "Opportunity #", value: hit.number ?? hit.id, tone: "highlight" },
        ...(aln ? [{ label: "ALN", value: aln }] : []),
        { label: "NOFO Status", value: isForecast ? "Forecasted" : "Open on Grants.gov" },
      ],
      categorySpecificData: {
        grantsGovId: hit.id,
        opportunityNumber: hit.number,
        ...(aln ? { aln } : {}),
        subType: subsection,
        sourceClassification: "Official Government",
        isLoanNotGrant: false,
      },
      mapperVersion: MAPPER_VERSION,
      fplReferenceYear: 2026,
      lastVerifiedAt: new Date(),
    };

    const up = await upsertCanonicalOpportunity(candidate, dryRun);
    if (up.action === "quarantined") {
      errors.push(...up.errors);
    } else if (up.action === "inserted") {
      insertedCount += 1;
    } else {
      updatedCount += 1;
    }
  }

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status: errors.length > 0 && insertedCount + updatedCount === 0 && unchangedSkipped === 0 ? "failed" : "completed",
    fetchedCount: uniqueHits.length,
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
