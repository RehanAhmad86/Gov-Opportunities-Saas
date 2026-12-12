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
const SOURCE_KEY = "sam_csv_cat10";

const FALLBACK_CSV_URL =
  "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv";

// (10.868 USDA REAP is cross-linked from Category 05; curated-cat10 represents the business track cleanly)
const CAT10_ALNS = new Set([
  "21.020",
  "59.037",
  "11.611",
  "11.307",
  "10.351",
  "59.008",
  "59.046",
  "59.061",
  "10.352",
  "11.300",
  "21.031",
  "59.058",
  "59.012",
  "59.041",
]);

const LOAN_ALNS = new Set(["59.008", "59.046", "59.012", "59.041"]);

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

function classifyCat10Subsection(aln: string): string {
  if (LOAN_ALNS.has(aln) || aln === "21.031" || aln === "21.020") {
    return "sba_loan_programmes";
  }
  if (aln === "10.351" || aln === "10.352") return "rural_business_grants";
  if (aln === "59.037" || aln === "11.611") return "expansion_technical_assistance";
  if (aln === "59.058") return "sbir_sttr_innovation";
  return "small_business_startup_grants";
}

function classifyInstrument(aln: string): string {
  if (aln === "59.012") return "loan_guarantee";
  if (LOAN_ALNS.has(aln)) return "loan";
  if (aln === "21.031") return "equity_or_venture_ssbci";
  if (aln === "59.037" || aln === "11.611") return "free_advisory_counseling";
  return "grant";
}

export async function syncSamCsvCat10(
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
    return aln ? CAT10_ALNS.has(aln) : false;
  });

  for (const row of matched) {
    const aln = scrubJunkString(row["Program Number"] ?? row["Program Number (010)"]);
    const rawTitle = scrubJunkString(row["Program Title"] ?? row["Program Title (020)"]);
    if (!aln || !rawTitle) continue;

    const externalId = `sam-cat10-${aln}`;
    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId,
      payload: row,
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const baseTitle = smartTitleCase(sanitizeHtmlToText(rawTitle) ?? rawTitle);
    const isLoan = LOAN_ALNS.has(aln);
    const title = isLoan && !/loan/i.test(baseTitle) ? `${baseTitle} (Loan Program)` : baseTitle;
    const instrument = classifyInstrument(aln);

    const agencyRaw =
      scrubJunkString(row["Federal Agency (030)"] ?? row["Federal Agency"]) ??
      "U.S. Small Business Administration";
    const objectives =
      scrubJunkString(row["Objectives (050)"] ?? row["Objectives"]) ?? "";
    const beneficiaryElig =
      scrubJunkString(
        row["Beneficiary Eligibility (082)"] ?? row["Beneficiary Eligibility"]
      ) ?? "";
    const applicantElig =
      scrubJunkString(
        row["Applicant Eligibility (081)"] ?? row["Applicant Eligibility"]
      ) ?? "";
    const websiteRaw = scrubJunkString(
      row["Website Address (152)"] ?? row["Website Address"]
    );
    const officialUrl =
      websiteRaw && websiteRaw.startsWith("http")
        ? websiteRaw
        : `https://sam.gov/fal/${aln.replace(".", "")}/view`;
    const safeUrl = officialUrl.startsWith("https://")
      ? officialUrl
      : officialUrl.replace(/^http:\/\//, "https://");

    const cleanDesc = buildShortSummary(sanitizeHtmlToText(objectives), 3500);
    const shortSummary = buildShortSummary(sanitizeHtmlToText(objectives), 230);
    const eligSummary = buildShortSummary(
      sanitizeHtmlToText(
        beneficiaryElig || applicantElig || "Eligible U.S. small businesses, entrepreneurs, or partner intermediaries."
      ),
      1150
    );

    const candidate: CanonicalListingInput = {
      canonicalKey: `cat10:sam:${aln}`,
      slug: `${toSlug(title).slice(0, 75)}-aln-${aln.replace(".", "-")}`,
      sourceKey: SOURCE_KEY,
      externalId,
      fieldOwnership: "merged",
      primaryCategory: "10",
      subsection: classifyCat10Subsection(aln),
      tags: [
        "sam-assistance-listing",
        `aln-${aln}`,
        isLoan ? "business-loan" : "business-grant",
      ],
      entityType: "programme",
      sourceClassification: "government",
      title,
      summary: shortSummary || title,
      description: cleanDesc || undefined,
      department: sanitizeHtmlToText(agencyRaw) ?? agencyRaw,
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
      audienceTypes: ["business"],
      assistanceType: isLoan ? "loan" : instrument === "free_advisory_counseling" ? "free_service" : "grant",
      isLoanNotGrant: isLoan,
      eligibility: { summary: eligSummary },
      dates: { isOngoing: true, renewalPeriod: "annual_fiscal_year" },
      status: "open",
      officialApplicationUrl: safeUrl,
      officialSourceUrl: safeUrl,
      keyFacts: [
        { label: "ALN / CFDA", value: aln, tone: "highlight" },
        {
          label: "Instrument",
          value: isLoan ? "Loan / Guarantee (Repayment Required)" : "Grant / Partner Support",
          tone: isLoan ? "warning" : "highlight",
        },
      ],
      categorySpecificData: {
        subsection: classifyCat10Subsection(aln),
        aln,
        assistanceListingNumber: aln,
        fundingInstrument: instrument,
        eligibleBusinessTypes:
          aln === "10.351" || aln === "10.352"
            ? ["rural_small_business", "small_business_sba_size"]
            : ["small_business_sba_size"],
        capitalTerms: {
          repaymentRequired: isLoan,
          requiresMatchOrCostShare: aln === "10.352",
        },
        compliancePrerequisites: {
          requiresSamUei: !isLoan,
          requiresGrantsGovAccount: !isLoan,
        },
        samUrl: safeUrl,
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
