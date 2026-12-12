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
const SOURCE_KEY = "grants_gov_cat15";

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

function classifyAclSubsection(title: string): string {
  const t = title.toLowerCase();
  if (/pension/i.test(t)) return "pension_recovery_counseling";
  if (/medicare|mippa|ship|adpi|alzheimer|dementia|hcbs|long-term/i.test(t)) {
    return "elderly_healthcare_ltss";
  }
  if (/scsep|employment/i.test(t)) return "retirement_work_concessions";
  return "senior_nutrition_caregiver";
}

function isAgingOrSeniorHit(hit: GrantsSearchHit): boolean {
  const title = (hit.title ?? "").toLowerCase();
  // Exclude independent living / developmental disabilities awards reserved for Cat 16
  if (
    /\b(independent living|assistive technology|developmental disabilit|spinal cord|traumatic brain injury|paralysis|limb loss|university centers for excellence)\b/i.test(
      title
    )
  ) {
    return false;
  }
  return /\b(aging|older|senior|elder|alzheimer|dementia|caregiver|respite|nutrition|meals|pension|mippa|ombudsman|adult protective|falls prevention|longevity)\b/i.test(
    title
  );
}

export async function syncGrantsGovCat15(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const foreignDocs = await OpportunityModel.find(
    { primaryCategory: { $ne: "15" } },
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

  const res = await fetchJsonWithRetry<GrantsSearchRes>(
    "https://api.grants.gov/v1/api/search2",
    {
      method: "POST",
      body: JSON.stringify({
        agencies: "HHS-ACL",
        oppStatuses: "posted|forecasted",
        rows: 50,
      }),
      timeoutMs: 15000,
      delayAfterMs: 250,
    }
  );

  for (const hit of res.data?.oppHits ?? []) {
    if (hit.id && isAgingOrSeniorHit(hit) && !hitsById.has(hit.id)) {
      hitsById.set(hit.id, hit);
    }
  }

  const uniqueHits = Array.from(hitsById.values());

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
      `ACL Aging Grant ${hit.number ?? hit.id}`;
    const title = smartTitleCase(rawTitle).slice(0, 240);
    const agencyName =
      scrubJunkString(detail.data?.agencyDetails?.agencyName) ??
      scrubJunkString(detail.data?.topAgencyDetails?.agencyName) ??
      "HHS Administration for Community Living (ACL)";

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
    const openDate = parseUsDate(
      detail.data?.synopsis?.postingDate ?? hit.openDate
    );
    let closeDate = parseUsDate(
      detail.data?.synopsis?.responseDate ??
        detail.data?.forecast?.estApplicationResponseDate ??
        hit.closeDate
    );
    if (openDate && closeDate && closeDate < openDate) closeDate = null;

    const isForecast = (hit.oppStatus ?? "").toLowerCase() === "forecasted";
    const subsection = classifyAclSubsection(title);

    let benefitText = "Federal ACL / Aging Network Award";
    if (awardCeiling && awardFloor) {
      benefitText = `$${awardFloor.toLocaleString("en-US")} – $${awardCeiling.toLocaleString("en-US")} per award`;
    } else if (awardCeiling) {
      benefitText = `Up to $${awardCeiling.toLocaleString("en-US")} per award`;
    } else if (awardFloor) {
      benefitText = `From $${awardFloor.toLocaleString("en-US")}`;
    }

    const aln = Array.isArray(hit.cfdaList) && hit.cfdaList.length > 0 ? hit.cfdaList[0] : undefined;

    const candidate: CanonicalListingInput = {
      canonicalKey: `cat15:grantsgov:${hit.id}`,
      slug: candidateSlug,
      sourceKey: SOURCE_KEY,
      externalId: hit.id,
      fieldOwnership: "api_authoritative",
      primaryCategory: "15",
      subsection,
      tags: ["grants-gov", "hhs-acl", isForecast ? "forecasted" : "posted", "aging-network"],
      entityType: "opportunity",
      sourceClassification: "government",
      title,
      summary: buildShortSummary(
        descText || `${agencyName} competitive aging network Notice of Funding Opportunity (${hit.number ?? hit.id}).`
      ),
      description: descText || undefined,
      department: agencyName,
      geography: {
        country: "US",
        scope: "nationwide",
        states: ["ALL"],
        level: "federal",
      },
      audienceTypes: ["nonprofit", "senior", "family"],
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
          "Eligible aging-network organizations (State Units on Aging, AAAs, tribes, nonprofits, or research institutions per NOFO).",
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
          value: isForecast ? "Forecasted (HHS-ACL)" : "Open on Grants.gov",
        },
      ],
      categorySpecificData: {
        grantsGovId: hit.id,
        opportunityNumber: hit.number,
        ...(aln ? { aln } : {}),
        subType: subsection,
        minimumAge: null,
        incomeLimitType: "none_contribution_only",
        benefitOrDiscountSummary: benefitText,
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
