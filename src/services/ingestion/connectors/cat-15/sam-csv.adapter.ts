import { parse } from "csv-parse/sync";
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
const SOURCE_KEY = "sam_csv_cat15";

const FALLBACK_CSV_URL =
  "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv";

const CAT15_ALNS = new Set([
  "93.044",
  "93.045",
  "93.046",
  "93.047",
  "93.048",
  "93.052",
  "93.053",
  "93.071",
  "93.072",
  "10.576",
  "10.565",
  "17.235",
  "96.002",
  "96.004",
  "96.006",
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

function classifyCat15Subsection(aln: string): string {
  if (aln.startsWith("96.")) return "social_security_retirement";
  if (aln === "93.048") return "pension_recovery_counseling";
  if (aln === "93.071") return "elderly_healthcare_ltss";
  if (aln === "17.235") return "retirement_work_concessions";
  return "senior_nutrition_caregiver";
}

function classifyCat15AgeAndIncome(aln: string): {
  minAge: number | null;
  incomeLimitType: string;
  incomeLimitPercentFpl?: number;
  assistanceType: "grant" | "cash" | "free_service" | "training" | "legal_aid";
  benefitsSummary: string;
} {
  if (aln === "17.235") {
    return {
      minAge: 55,
      incomeLimitType: "fpl_percentage",
      incomeLimitPercentFpl: 125,
      assistanceType: "training",
      benefitsSummary: "Paid part-time community service training (<=125% FPL)",
    };
  }
  if (aln === "10.576") {
    return {
      minAge: 60,
      incomeLimitType: "fpl_percentage",
      incomeLimitPercentFpl: 185,
      assistanceType: "free_service",
      benefitsSummary: "Seasonal farmers' market produce coupons (<=185% FPL)",
    };
  }
  if (aln === "10.565") {
    return {
      minAge: 60,
      incomeLimitType: "fpl_percentage",
      incomeLimitPercentFpl: 150,
      assistanceType: "free_service",
      benefitsSummary: "Monthly USDA nutritious food package (<=130%-150% FPL)",
    };
  }
  if (aln === "96.002" || aln === "96.004") {
    return {
      minAge: aln === "96.002" ? 62 : 60,
      incomeLimitType: "none_contribution_only",
      assistanceType: "cash",
      benefitsSummary: "Monthly earned Social Security cash benefit (+3.6% 2027 COLA)",
    };
  }
  if (aln === "96.006") {
    return {
      minAge: 65,
      incomeLimitType: "federal_ssi_cap",
      assistanceType: "cash",
      benefitsSummary: "SSI Aged (65+): $994/$1,491 (2026) -> $1,029/$1,544 (2027)",
    };
  }
  if (aln === "93.048") {
    return {
      minAge: null,
      incomeLimitType: "none_contribution_only",
      assistanceType: "legal_aid",
      benefitsSummary: "Free regional pension recovery legal counseling (no age/income cap)",
    };
  }
  return {
    minAge: aln === "93.052" || aln === "93.072" ? null : 60,
    incomeLimitType: "none_contribution_only",
    assistanceType: "grant",
    benefitsSummary: "OAA / ACL aging network nutrition, caregiver, and supportive services",
  };
}

export async function syncSamCsvCat15(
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

  const foreignOwned = await OpportunityModel.find(
    { primaryCategory: { $ne: "15" }, "categorySpecificData.aln": { $exists: true } },
    { "categorySpecificData.aln": 1 }
  ).lean();
  const foreignAlns = new Set(
    foreignOwned.map((d) => String((d.categorySpecificData as Record<string, unknown>)?.aln ?? ""))
  );

  const matched = records.filter((r) => {
    const aln = (r["Program Number"] ?? r["program_number"] ?? "").trim();
    return CAT15_ALNS.has(aln) && !foreignAlns.has(aln);
  });

  for (const row of matched) {
    const aln = (row["Program Number"] ?? "").trim();
    const rawTitle = scrubJunkString(row["Program Title"] ?? row["program_title"] ?? "");
    if (!aln || !rawTitle) continue;

    const externalId = `sam-cat15-${aln}`;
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

    const title = `${smartTitleCase(rawTitle)} (ALN ${aln})`.slice(0, 240);
    const agency =
      scrubJunkString(row["Federal Agency"] ?? "") ??
      "U.S. Department of Health and Human Services — ACL / SSA";
    const objectives = sanitizeHtmlToText(row["Objectives"] ?? row["objectives"] ?? "");
    const beneficiary = sanitizeHtmlToText(
      row["Beneficiary Eligibility"] ?? row["beneficiary_eligibility"] ?? ""
    );
    const appProc = sanitizeHtmlToText(
      row["Application Procedure"] ?? row["application_procedure"] ?? ""
    );
    const websiteRaw = scrubJunkString(row["Website Address"] ?? row["website_address"] ?? "");
    const officialUrl =
      websiteRaw && websiteRaw.startsWith("http")
        ? websiteRaw
        : `https://sam.gov/fal/${aln}/view`;

    const meta = classifyCat15AgeAndIncome(aln);
    const subsection = classifyCat15Subsection(aln);

    const candidate: CanonicalListingInput = {
      canonicalKey: `cat15:sam-aln:${aln}`,
      slug: toSlug(`${rawTitle}-aln-${aln}`),
      sourceKey: SOURCE_KEY,
      externalId,
      fieldOwnership: "api_authoritative",
      primaryCategory: "15",
      subsection,
      tags: ["sam-assistance-listing", `aln-${aln}`, "senior-retirement"],
      entityType: "programme",
      sourceClassification: "government",
      title,
      summary: buildShortSummary(
        objectives || `Official federal Assistance Listing ${aln} administered by ${agency}.`
      ),
      description: [objectives, beneficiary].filter(Boolean).join("\n\n") || undefined,
      department: agency,
      geography: {
        country: "US",
        scope: "nationwide",
        states: ["ALL"],
        level: "federal",
      },
      audienceTypes: ["senior", "individual", "family"],
      assistanceType: meta.assistanceType,
      isLoanNotGrant: false,
      benefitAmount: {
        displayText: meta.benefitsSummary.slice(0, 100),
        minAmount: null,
        maxAmount: null,
        kind: meta.assistanceType === "cash" ? "monthly_rate" : "variable",
      },
      eligibility: {
        summary: (beneficiary || "See official federal Assistance Listing criteria.").slice(0, 1180),
        criteria: beneficiary ? [beneficiary.slice(0, 500)] : [],
      },
      applicationProcedure: appProc ? [appProc.slice(0, 500)] : [],
      dates: {
        isOngoing: true,
        renewalPeriod: "Annual / Statutory Continuing",
      },
      status: "open",
      officialApplicationUrl: officialUrl,
      officialSourceUrl: officialUrl,
      keyFacts: [
        { label: "Assistance Listing", value: `ALN ${aln}`, tone: "highlight" },
        {
          label: "Minimum Age",
          value: meta.minAge ? `Age ${meta.minAge}+` : "No Age Cap / Caregiver",
        },
        { label: "Data Source", value: "SAM.gov Assistance Listings CSV" },
      ],
      categorySpecificData: {
        aln,
        subType: subsection,
        minimumAge: meta.minAge,
        incomeLimitType: meta.incomeLimitType,
        ...(meta.incomeLimitPercentFpl
          ? { incomeLimitPercentFpl: meta.incomeLimitPercentFpl }
          : {}),
        benefitOrDiscountSummary: meta.benefitsSummary,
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
    fetchedCount: matched.length,
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
