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
const SOURCE_KEY = "sam_csv_cat13";

const FALLBACK_CSV_URL =
  "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv";

// Clean Category 13 USDA ALNs (excludes 10.351/10.352 Cat 10; 10.410-10.427 Cat 02; 10.551/10.557/10.646 Cat 01; 10.555/10.558/10.559 Cat 04; 10.766 Cat 11; 10.850/10.868 Cat 05)
const CAT13_ALNS = new Set([
  "10.912",
  "10.924",
  "10.931",
  "10.932",
  "10.054",
  "10.069",
  "10.088",
  "10.089",
  "10.091",
  "10.111",
  "10.170",
  "10.171",
  "10.175",
  "10.215",
  "10.311",
  "10.331",
  "10.404",
  "10.406",
  "10.407",
  "10.443",
  "10.450",
  "10.451",
  "10.500",
  "10.752",
  "10.760",
  "10.770",
  "10.855",
  "10.051",
]);

const LOAN_ALNS = new Set(["10.404", "10.406", "10.407", "10.051"]);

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

function classifyCat13Subsection(aln: string): string {
  if (["10.912", "10.924", "10.931", "10.932", "10.069"].includes(aln)) {
    return "nrcs_conservation_crp";
  }
  if (["10.404", "10.406", "10.407"].includes(aln)) {
    return "fsa_farm_loans";
  }
  if (["10.054", "10.088", "10.089", "10.091", "10.111", "10.451"].includes(aln)) {
    return "crop_disaster_relief";
  }
  if (["10.450", "10.051"].includes(aln)) {
    return "agricultural_subsidies";
  }
  if (["10.752", "10.760", "10.770", "10.855"].includes(aln)) {
    return "rural_business_housing_development";
  }
  return "farm_grants_equipment";
}

function classifyInstrument(aln: string): {
  instrument: string;
  assistanceType: "grant" | "loan" | "cash" | "rebate" | "free_service";
  isLoan: boolean;
} {
  if (LOAN_ALNS.has(aln)) {
    return { instrument: "loan", assistanceType: "loan", isLoan: true };
  }
  if (["10.912", "10.924", "10.171", "10.054"].includes(aln)) {
    return { instrument: "cost_share_reimbursement", assistanceType: "rebate", isLoan: false };
  }
  if (["10.931", "10.932", "10.069"].includes(aln)) {
    return { instrument: "easement_payment", assistanceType: "cash", isLoan: false };
  }
  if (["10.088", "10.089", "10.091", "10.111", "10.451"].includes(aln)) {
    return { instrument: "disaster_indemnity_payment", assistanceType: "cash", isLoan: false };
  }
  if (aln === "10.450") {
    return { instrument: "crop_insurance_subsidy", assistanceType: "free_service", isLoan: false };
  }
  return { instrument: "grant", assistanceType: "grant", isLoan: false };
}

export async function syncSamCsvCat13(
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
    return aln ? CAT13_ALNS.has(aln) : false;
  });

  for (const row of matched) {
    const aln = scrubJunkString(row["Program Number"] ?? row["Program Number (010)"]);
    const rawTitle = scrubJunkString(row["Program Title"] ?? row["Program Title (020)"]);
    if (!aln || !rawTitle) continue;

    const cleanTitle = smartTitleCase(rawTitle);
    const { instrument, assistanceType, isLoan } = classifyInstrument(aln);
    const title = isLoan && !/\bloan\b/i.test(cleanTitle)
      ? `${cleanTitle} (FSA Loan)`
      : cleanTitle;
    const agency =
      scrubJunkString(
        row["Federal Agency (030)"] ?? row["Parent Shortname"] ?? "U.S. Department of Agriculture"
      ) ?? "U.S. Department of Agriculture";
    const objectives =
      sanitizeHtmlToText(row["Objectives (050)"] ?? row["Objectives"]) ??
      `${title} USDA assistance listing (ALN ${aln}).`;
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

    const subsection = classifyCat13Subsection(aln);
    const slug = `${toSlug(title).slice(0, 80)}-aln-${aln.replace(".", "-")}`;
    const benefitDisplay = obligationsRaw ? buildShortSummary(obligationsRaw, 90) : undefined;
    const candidate: CanonicalListingInput = {
      canonicalKey: `cat13:sam:${aln}`,
      slug,
      sourceKey: SOURCE_KEY,
      externalId: aln,
      fieldOwnership: "api_authoritative",
      primaryCategory: "13",
      subsection,
      tags: ["usda", "sam-gov", `aln-${aln}`, ...(isLoan ? ["loan-must-repay"] : ["non-repayable"])],
      entityType: "programme",
      sourceClassification: "government",
      title,
      summary: buildShortSummary(objectives, 235) || title,
      description: buildShortSummary(objectives, 2500) || undefined,
      department: agency,
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
      audienceTypes: ["farmer", "business"],
      assistanceType,
      isLoanNotGrant: isLoan,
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
          "See official USDA FSA / NRCS / AMS eligibility and Farm Number requirements.",
      },
      dates: { isOngoing: true, renewalPeriod: "annual_federal_appropriation" },
      status: "open",
      officialApplicationUrl: sourceUrl.startsWith("http")
        ? sourceUrl
        : "https://www.farmers.gov/",
      officialSourceUrl: sourceUrl.startsWith("http")
        ? sourceUrl
        : "https://sam.gov/content/assistance-listings",
      keyFacts: [
        { label: "ALN", value: aln, tone: "highlight" },
        {
          label: "Instrument",
          value: isLoan ? "FSA Loan (Repay)" : instrument.replace(/_/g, " "),
          tone: isLoan ? "warning" : "highlight",
        },
      ],
      categorySpecificData: {
        subsection,
        fundingInstrument: instrument,
        aln,
        assistanceListingNumber: aln,
        farmProgramRequirements: {
          requiresFsaFarmNumber: subsection === "nrcs_conservation_crp" || subsection === "crop_disaster_relief" || isLoan,
          repaymentRequired: isLoan,
        },
        eligibleProducerTypes: ["beginning_farmer_under_10_yrs", "small_or_urban_farm"],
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
