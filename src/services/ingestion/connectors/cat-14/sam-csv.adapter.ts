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
const SOURCE_KEY = "sam_csv_cat14";

const FALLBACK_CSV_URL =
  "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv";

const CAT14_ALNS = new Set([
  "66.818",
  "66.920",
  "66.708",
  "66.458",
  "66.468",
  "66.460",
  "66.951",
  "66.034",
  "15.507",
  "15.631",
  "15.623",
  "15.615",
  "15.634",
  "10.675",
  "10.664",
  "11.463",
  "11.473",
  "81.135",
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

function classifyCat14Subsection(aln: string): string {
  if (aln === "15.507" || aln === "66.920") return "water_recycling_rebates";
  if (aln === "81.135") return "renewable_energy_climate_funding";
  if (aln.startsWith("15.6") || aln.startsWith("10.6")) return "conservation_programmes";
  return "environmental_grants_epa";
}

function classifyDomain(aln: string): string[] {
  if (aln === "66.818") return ["brownfields_remediation"];
  if (aln === "66.920" || aln === "66.708") return ["recycling_circular_economy"];
  if (aln === "15.507") return ["water_conservation_turf_rebate"];
  if (aln === "81.135") return ["industrial_or_utility_clean_energy"];
  if (aln.startsWith("15.") || aln.startsWith("10.") || aln.startsWith("11.")) {
    return ["wildlife_wetlands_urban_forestry"];
  }
  return ["water_conservation_turf_rebate", "air_quality_diesel_reduction"];
}

export async function syncSamCsvCat14(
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
    return aln ? CAT14_ALNS.has(aln) : false;
  });

  for (const row of matched) {
    const aln = scrubJunkString(row["Program Number"] ?? row["Program Number (010)"]);
    const rawTitle = scrubJunkString(row["Program Title"] ?? row["Program Title (020)"]);
    if (!aln || !rawTitle) continue;

    const title = smartTitleCase(rawTitle);
    const agency =
      scrubJunkString(
        row["Federal Agency (030)"] ?? row["Parent Shortname"] ?? "U.S. Environmental Protection Agency"
      ) ?? "U.S. Environmental Protection Agency";
    const objectives =
      sanitizeHtmlToText(row["Objectives (050)"] ?? row["Objectives"]) ??
      `${title} federal environmental & sustainability listing (ALN ${aln}).`;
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

    const subsection = classifyCat14Subsection(aln);
    const benefitDisplay = obligationsRaw ? buildShortSummary(obligationsRaw, 90) : undefined;
    const slug = `${toSlug(title).slice(0, 80)}-aln-${aln.replace(".", "-")}`;
    const candidate: CanonicalListingInput = {
      canonicalKey: `cat14:sam:${aln}`,
      slug,
      sourceKey: SOURCE_KEY,
      externalId: aln,
      fieldOwnership: "api_authoritative",
      primaryCategory: "14",
      subsection,
      tags: ["sam-gov", `aln-${aln}`, "environment-sustainability"],
      entityType: "programme",
      sourceClassification: "government",
      title,
      summary: buildShortSummary(objectives, 235) || title,
      description: buildShortSummary(objectives, 2500) || undefined,
      department: agency,
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
      audienceTypes: ["nonprofit", "business"],
      assistanceType: "grant",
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
          "See official EPA / DOI / NOAA / DOE eligibility criteria.",
      },
      dates: { isOngoing: true, renewalPeriod: "annual_federal_appropriation" },
      status: "open",
      officialApplicationUrl: sourceUrl.startsWith("http")
        ? sourceUrl
        : "https://www.epa.gov/grants",
      officialSourceUrl: sourceUrl.startsWith("http")
        ? sourceUrl
        : "https://sam.gov/content/assistance-listings",
      keyFacts: [
        { label: "ALN", value: aln, tone: "highlight" },
        { label: "Source", value: "SAM.gov Assistance Listing", tone: "neutral" },
      ],
      categorySpecificData: {
        subsection,
        environmentalDomain: classifyDomain(aln),
        aln,
        assistanceListingNumber: aln,
        eligibleApplicants: ["municipality_or_water_district", "nonprofit_or_watershed_group"],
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
