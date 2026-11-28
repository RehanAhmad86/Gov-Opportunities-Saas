import { US_STATES_AND_DC } from "@/config/geography/us-states";
import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import {
  buildShortSummary,
  sanitizeHtmlToText,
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
const SOURCE_KEY = "nsf_nih_cat07";
const VALID_STATES = new Set(US_STATES_AND_DC.map((s) => s.code));

interface NsfAward {
  id?: string;
  title?: string;
  awardeeName?: string;
  awardeeCity?: string;
  awardeeStateCode?: string;
  fundsObligatedAmt?: string;
  startDate?: string;
  expDate?: string;
  abstractText?: string;
}

interface NsfAwardsRes {
  response?: { award?: NsfAward[] };
}

interface NihProject {
  appl_id?: number;
  project_num?: string;
  project_title?: string;
  abstract_text?: string;
  award_amount?: number;
  project_start_date?: string;
  project_end_date?: string;
  organization?: { org_name?: string; org_city?: string; org_state?: string };
}

interface NihRes {
  results?: NihProject[];
}

export async function syncNsfNihCat07(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let fetchedCount = 0;
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  // 1. NSF Active S-STEM & REU Campus Scholarship / Undergraduate Research Awards
  const nsfUrl =
    "https://api.nsf.gov/services/v1/awards.json?keyword=S-STEM&printFields=id,title,awardeeName,awardeeCity,awardeeStateCode,fundsObligatedAmt,startDate,expDate,abstractText&rpp=15";
  const nsfRes = await fetchJsonWithRetry<NsfAwardsRes>(nsfUrl, {
    timeoutMs: 20000,
    delayAfterMs: 200,
  });
  const nsfAwards = (nsfRes.response?.award ?? [])
    .filter((a) => Boolean(a.id && a.title))
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));
  fetchedCount += nsfAwards.length;

  for (const aw of nsfAwards) {
    const id = String(aw.id).trim();
    const title = smartTitleCase(
      sanitizeHtmlToText(aw.title ?? "") ?? `NSF Award #${id}`
    );
    const st = (aw.awardeeStateCode ?? "").trim().toUpperCase();
    const stateList = VALID_STATES.has(st) ? [st] : ["ALL"];
    const amt = Number(aw.fundsObligatedAmt ?? 0);
    const abs = sanitizeHtmlToText(aw.abstractText ?? "") ?? "";
    const org = smartTitleCase(
      sanitizeHtmlToText(aw.awardeeName ?? "") ?? "National Science Foundation Awardee"
    );

    const extId = `nsf-${id}`;
    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId: extId,
      payload: { id, title, st, amt, org },
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });
    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const nsfDetailUrl = `https://www.nsf.gov/awardsearch/showAward?AWD_ID=${encodeURIComponent(id)}`;
    const listing: CanonicalListingInput = {
      canonicalKey: `cat07:nsf:${id}`,
      slug: `${toSlug(title).slice(0, 68)}-nsf-${id}`,
      sourceKey: SOURCE_KEY,
      externalId: extId,
      fieldOwnership: "api_authoritative",
      primaryCategory: "07",
      subsection: "academic_research_funding",
      tags: ["nsf", "s-stem", "undergraduate-research", `state-${(stateList[0] ?? "all").toLowerCase()}`],
      entityType: "opportunity",
      sourceClassification: "government",
      title,
      summary:
        buildShortSummary(abs) ??
        `Active NSF S-STEM institutional scholarship & research award hosted at ${org}.`,
      description: abs || undefined,
      department: `NSF / ${org}`,
      geography: {
        country: "US",
        scope: VALID_STATES.has(st) ? "state" : "nationwide",
        states: stateList,
        cities: aw.awardeeCity ? [aw.awardeeCity] : undefined,
        level: "federal",
      },
      audienceTypes: ["student", "nonprofit"],
      assistanceType: "grant",
      benefitAmount:
        amt > 0
          ? {
              displayText: `$${amt.toLocaleString("en-US")} NSF Institutional Award`,
              maxAmount: amt,
              kind: "fixed_or_cap",
            }
          : { displayText: "Active NSF S-STEM Campus Scholarships", kind: "variable" },
      dates: { isOngoing: true, renewalPeriod: "campus_cycle" },
      status: "open",
      officialApplicationUrl: nsfDetailUrl,
      officialSourceUrl: nsfDetailUrl,
      categorySpecificData: {
        subsection: "academic_research_funding",
        educationFundingType: "research_fellowship_or_grant",
        aln: "47.076",
        academicLevelsEligible: ["undergraduate_bachelors", "graduate_masters_phd"],
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    };

    const up = await upsertCanonicalOpportunity(listing, dryRun);
    if (up.action === "quarantined") errors.push(...up.errors);
    else if (up.action === "inserted") insertedCount += 1;
    else updatedCount += 1;
  }

  // 2. NIH RePORTER FY2025/2026 Active F31 / F32 Academic Fellowships
  const nihRes = await fetchJsonWithRetry<NihRes>(
    "https://api.reporter.nih.gov/v2/projects/search",
    {
      method: "POST",
      body: JSON.stringify({
        criteria: { activity_codes: ["F31", "F32"], fiscal_years: [2025, 2026] },
        limit: 15,
        offset: 0,
      }),
      timeoutMs: 25000,
      delayAfterMs: 1100,
    }
  );
  const nihRows = (nihRes.results ?? [])
    .filter((p) => Boolean(p.appl_id && p.project_title))
    .sort((a, b) => Number(a.appl_id ?? 0) - Number(b.appl_id ?? 0));
  fetchedCount += nihRows.length;

  for (const proj of nihRows) {
    const applId = Number(proj.appl_id);
    const rawTitle =
      sanitizeHtmlToText(proj.project_title ?? "") ?? `NIH Fellowship ${applId}`;
    const title = smartTitleCase(rawTitle);
    const st = (proj.organization?.org_state ?? "").trim().toUpperCase();
    const stateList = VALID_STATES.has(st) ? [st] : ["ALL"];
    const org = smartTitleCase(
      sanitizeHtmlToText(proj.organization?.org_name ?? "") ?? "NIH Grantee Institution"
    );
    const amt = Number(proj.award_amount ?? 0);
    const abs = sanitizeHtmlToText(proj.abstract_text ?? "") ?? "";

    const extId = `nih-${applId}`;
    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId: extId,
      payload: { applId, projNum: proj.project_num, title, st, amt, org },
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });
    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const nihUrl = `https://reporter.nih.gov/project-details/${applId}`;
    const listing: CanonicalListingInput = {
      canonicalKey: `cat07:nih:${applId}`,
      slug: `${toSlug(rawTitle).slice(0, 68)}-nih-${applId}`,
      sourceKey: SOURCE_KEY,
      externalId: extId,
      fieldOwnership: "api_authoritative",
      primaryCategory: "07",
      subsection: "academic_research_funding",
      tags: ["nih", "f31-f32", "fellowship", `state-${(stateList[0] ?? "all").toLowerCase()}`],
      entityType: "opportunity",
      sourceClassification: "government",
      title: `NIH Fellowship: ${title}`,
      summary:
        buildShortSummary(abs) ??
        `Active NIH Kirschstein-NRSA fellowship (${proj.project_num ?? applId}) at ${org}.`,
      description: abs || undefined,
      department: `NIH / ${org}`,
      geography: {
        country: "US",
        scope: VALID_STATES.has(st) ? "state" : "nationwide",
        states: stateList,
        cities: proj.organization?.org_city ? [proj.organization.org_city] : undefined,
        level: "federal",
      },
      audienceTypes: ["student", "individual"],
      assistanceType: "grant",
      benefitAmount:
        amt > 0
          ? {
              displayText: `$${amt.toLocaleString("en-US")} FY25/26 NIH Fellowship`,
              maxAmount: amt,
              kind: "fixed_or_cap",
            }
          : { displayText: "NIH NRSA Fellowship Stipend", kind: "variable" },
      dates: { isOngoing: true, renewalPeriod: "rolling_cycles" },
      status: "open",
      officialApplicationUrl: nihUrl,
      officialSourceUrl: nihUrl,
      keyFacts: proj.project_num
        ? [{ label: "NIH Project #", value: proj.project_num }]
        : [],
      categorySpecificData: {
        subsection: "academic_research_funding",
        educationFundingType: "research_fellowship_or_grant",
        academicLevelsEligible: ["graduate_masters_phd", "postdoc_faculty_researcher"],
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    };

    const up = await upsertCanonicalOpportunity(listing, dryRun);
    if (up.action === "quarantined") errors.push(...up.errors);
    else if (up.action === "inserted") insertedCount += 1;
    else updatedCount += 1;
  }

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status: "completed",
    fetchedCount,
    unchangedSkipped,
    insertedCount,
    updatedCount,
    needsReviewCount: 0,
    quarantinedCount: errors.length,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
