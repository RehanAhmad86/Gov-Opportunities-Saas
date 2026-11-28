import { parse } from "csv-parse/sync";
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
const SOURCE_KEY = "sam_csv_cat12";

const FALLBACK_CSV_URL =
  "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv";

// Clean Category 12 ALNs (excludes Cat 08's 17.207, 17.245, 17.258-17.285 and reserves 17.235/17.801/17.805/84.126)
const CAT12_ALNS = new Set([
  "17.225",
  "97.034",
  "17.271",
  "17.280",
  "17.281",
  "17.290",
  "17.002",
  "17.005",
  "17.273",
  "93.566",
]);

interface DataGovSearchRes {
  results?: Array<{
    dcat?: {
      distribution?: Array<{ downloadURL?: string; accessURL?: string }>;
    };
  }>;
}

async function resolveSamCsvUrl(): Promise<string> {
  const apiKey = process.env.DATA_GOV_API_KEY?.trim();
  if (!apiKey) return FALLBACK_CSV_URL;
  try {
    const res = await fetchJsonWithRetry<DataGovSearchRes>(
      `https://api.gsa.gov/technology/datagov/v4/search?q=${encodeURIComponent(
        "Assistance Listings DataGov PUBLIC CURRENT"
      )}&per_page=5`,
      { headers: { "X-Api-Key": apiKey }, timeoutMs: 10000, retries: 1 }
    );
    for (const item of res.results ?? []) {
      for (const dist of item.dcat?.distribution ?? []) {
        const c = dist.downloadURL ?? dist.accessURL;
        if (
          c &&
          c.startsWith("https://") &&
          /AssistanceListings/i.test(c) &&
          /\.csv$/i.test(c)
        ) {
          return c;
        }
      }
    }
  } catch {
    // fallback
  }
  return FALLBACK_CSV_URL;
}

function classifyCat12Subsection(aln: string): string {
  if (aln === "17.225" || aln === "97.034") return "unemployment_benefits_insurance";
  if (aln === "17.271") return "wage_support_hiring_subsidies";
  if (aln === "17.280" || aln === "17.281") return "employment_training_reemployment";
  if (aln === "17.002" || aln === "17.005") return "job_seeker_career_assistance";
  return "workforce_targeted_programmes";
}

function classifySupportFormat(aln: string): string {
  if (aln === "17.225") return "cash_unemployment_benefit";
  if (aln === "97.034") return "disaster_unemployment_dua";
  if (aln === "17.271") return "wage_subsidy_ojt_or_syep";
  if (aln === "17.280" || aln === "17.281") return "reemployment_coaching_resea";
  return "job_exchange_federal_state";
}

export async function syncSamCsvCat12(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const csvUrl = await resolveSamCsvUrl();
  const res = await fetch(csvUrl, { signal: AbortSignal.timeout(180000) });
  if (!res.ok) {
    throw new Error(`SAM Assistance Listings CSV HTTP ${res.status}`);
  }
  const csvText = await res.text();
  const records = parse(csvText, {
    columns: true,
    skip_empty_lines: true,
    relax_quotes: true,
  }) as Array<Record<string, string>>;

  const matched = records.filter((r) => {
    const aln = scrubJunkString(r["Program Number"] ?? r["Program Number (010)"]);
    return aln ? CAT12_ALNS.has(aln) : false;
  });

  for (const row of matched) {
    const aln = scrubJunkString(row["Program Number"] ?? row["Program Number (010)"]);
    const rawTitle = scrubJunkString(row["Program Title"] ?? row["Program Title (020)"]);
    if (!aln || !rawTitle) continue;

    const title = smartTitleCase(rawTitle);
    const agency =
      scrubJunkString(
        row["Federal Agency (030)"] ?? row["Parent Shortname"] ?? "U.S. Department of Labor"
      ) ?? "U.S. Department of Labor";
    const objectives =
      sanitizeHtmlToText(row["Objectives (050)"] ?? row["Objectives"]) ??
      `${title} federal assistance listing (ALN ${aln}).`;
    const obligationsRaw = scrubJunkString(
      row["Obligations (122)"] ?? row["Financial Information (120)"]
    );
    const sourceUrl =
      scrubJunkString(row["URL"]) ||
      `https://sam.gov/fal/${aln.replace(".", "")}/view`;

    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId: aln,
      payload: row,
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const subsection = classifyCat12Subsection(aln);
    const supportFormat = classifySupportFormat(aln);
    const slug = `${toSlug(title).slice(0, 80)}-aln-${aln.replace(".", "-")}`;
    const benefitDisplay = obligationsRaw ? buildShortSummary(obligationsRaw, 90) : undefined;
    const candidate: CanonicalListingInput = {
      canonicalKey: `cat12:sam:${aln}`,
      slug,
      sourceKey: SOURCE_KEY,
      externalId: aln,
      fieldOwnership: "api_authoritative",
      primaryCategory: "12",
      subsection,
      tags: ["sam-gov", `aln-${aln}`, "employment-ui"],
      entityType: "programme",
      sourceClassification: "government",
      title,
      summary: buildShortSummary(objectives, 235) || title,
      description: buildShortSummary(objectives, 2500) || undefined,
      department: agency,
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
      audienceTypes: aln === "17.271" ? ["business", "individual"] : ["individual"],
      assistanceType: aln === "17.225" || aln === "97.034" ? "cash" : "free_service",
      isLoanNotGrant: false,
      benefitAmount: benefitDisplay
        ? {
            displayText: benefitDisplay,
            kind: "variable",
          }
        : undefined,
      eligibility: {
        summary:
          sanitizeHtmlToText(
            row["Applicant Eligibility (081)"] ?? row["Beneficiary Eligibility (082)"]
          )?.slice(0, 700) ??
          "See official state workforce agency / federal assistance listing eligibility criteria.",
      },
      dates: { isOngoing: true, renewalPeriod: "annual_federal_appropriation" },
      status: "open",
      officialApplicationUrl: sourceUrl.startsWith("http")
        ? sourceUrl
        : "https://www.usa.gov/unemployment-benefits",
      officialSourceUrl: sourceUrl.startsWith("http")
        ? sourceUrl
        : `https://sam.gov/content/assistance-listings`,
      keyFacts: [
        { label: "ALN", value: aln, tone: "highlight" },
        { label: "Source", value: "SAM.gov Assistance Listing", tone: "neutral" },
      ],
      categorySpecificData: {
        subsection,
        supportFormat,
        aln,
        assistanceListingNumber: aln,
        targetJobSeekerGroups: ["recently_laid_off", "long_term_unemployed"],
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
    fetchedCount: matched.length,
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors: errors.slice(0, 20),
    durationMs: Date.now() - startedAt,
  };
}
