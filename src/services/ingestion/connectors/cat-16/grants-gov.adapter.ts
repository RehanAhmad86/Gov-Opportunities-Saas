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
const SOURCE_KEY = "grants_gov_cat16";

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

function isDisabilityOrVetHit(hit: GrantsSearchHit): boolean {
  const ag = (hit.agencyCode ?? "").toUpperCase();
  const title = (hit.title ?? "").toLowerCase();
  if (ag.startsWith("VA") || ag.startsWith("DOL-VETS")) return true;
  return /\b(veteran|disability|disabilities|independent living|assistive technology|rehabilitation|nidilrr|traumatic brain injury|spinal cord|paralysis|limb loss|deaf|blind|spina bifida|mental illness|protection and advocacy|client assistance|hvrp)\b/i.test(
    title
  );
}

function classifyCat16Subsection(title: string, agCode: string): string {
  const t = title.toLowerCase();
  if (/homeless|ssvf|gpd|housing|per diem/i.test(t)) return "va_housing_adaptation";
  if (/employment|hvrp|gi bill|vet tec|training|apprentice/i.test(t) || agCode.startsWith("DOL-VETS")) {
    return "va_gi_bill_employment";
  }
  if (/suicide|mental|healthcare|medical|caregiver|ssg fox/i.test(t)) {
    return "va_healthcare_caregiver";
  }
  if (/independent living|assistive technology|nidilrr|rehab|developmental|tbi|paralysis|disability/i.test(t)) {
    return "able_independent_living_vr";
  }
  return "va_compensation_pension";
}

export async function syncGrantsGovCat16(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const foreignDocs = await OpportunityModel.find(
    { primaryCategory: { $ne: "16" } },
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

  const hitsById = new Map<string, GrantsSearchHit>();

  const queries = [
    { agencies: "VA|DOL-VETS|ED|HHS-ACL", oppStatuses: "posted|forecasted", rows: 50 },
    { keyword: "veteran OR disability", oppStatuses: "posted|forecasted", rows: 40 },
  ];

  for (const qBody of queries) {
    const res = await fetchJsonWithRetry<GrantsSearchRes>(
      "https://api.grants.gov/v1/api/search2",
      {
        method: "POST",
        body: JSON.stringify(qBody),
        timeoutMs: 15000,
        delayAfterMs: 250,
      }
    );

    for (const hit of res.data?.oppHits ?? []) {
      if (hit.id && isDisabilityOrVetHit(hit) && !hitsById.has(hit.id)) {
        hitsById.set(hit.id, hit);
      }
    }
  }

  const uniqueHits = Array.from(hitsById.values()).slice(0, 40);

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
      `Disability / Veteran Grant ${hit.number ?? hit.id}`;
    const title = smartTitleCase(rawTitle).slice(0, 240);
    const agencyName =
      scrubJunkString(detail.data?.agencyDetails?.agencyName) ??
      scrubJunkString(detail.data?.topAgencyDetails?.agencyName) ??
      scrubJunkString(hit.agency) ??
      "Federal Disability & Veterans Agency";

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
    const agUpper = (hit.agencyCode ?? "").toUpperCase();
    const subsection = classifyCat16Subsection(title, agUpper);
    const targetGroup =
      agUpper.startsWith("VA") || agUpper.startsWith("DOL-VETS")
        ? "veteran"
        : "civilian_disability";

    let benefitText = "Federal Disability / Veteran Grant Award";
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
      canonicalKey: `cat16:grantsgov:${hit.id}`,
      slug: candidateSlug,
      sourceKey: SOURCE_KEY,
      externalId: hit.id,
      fieldOwnership: "api_authoritative",
      primaryCategory: "16",
      subsection,
      tags: ["grants-gov", targetGroup, isForecast ? "forecasted" : "posted"],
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
      audienceTypes: targetGroup === "veteran" ? ["veteran", "nonprofit"] : ["disability", "nonprofit"],
      assistanceType: "grant",
      isLoanNotGrant: false,
      benefitAmount: {
        displayText: benefitText.slice(0, 100),
        minAmount: awardFloor,
        maxAmount: awardCeiling,
        kind: awardCeiling ? "fixed_or_cap" : "variable",
      },
      eligibility: {
        summary:
          "Eligible veteran-serving or disability organizations, state/local agencies, CILs, nonprofits, and research institutions per NOFO.",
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
        {
          label: "NOFO Status",
          value: isForecast ? "Forecasted (Grants.gov)" : "Open on Grants.gov",
        },
      ],
      categorySpecificData: {
        grantsGovId: hit.id,
        opportunityNumber: hit.number,
        ...(aln ? { aln } : {}),
        subType: subsection,
        targetGroup,
        incomeOrMeansTested: false,
        benefitAmountDisplay: benefitText,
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
