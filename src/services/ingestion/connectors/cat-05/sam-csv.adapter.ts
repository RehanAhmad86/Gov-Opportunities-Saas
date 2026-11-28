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
const SOURCE_KEY = "sam_csv_cat05";

const FALLBACK_CSV_URL =
  "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv";

// Excludes 93.568 so Cat 01's canonicalKey cat01:federal:93.568 is never touched
const CAT05_ALNS = new Set([
  "81.042",
  "81.041",
  "81.086",
  "81.087",
  "81.117",
  "81.119",
  "81.128",
  "81.138",
  "81.254",
  "10.850",
  "10.868",
  "32.002",
  "32.003",
  "66.046",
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

function classifyCat05Subsection(aln: string): string {
  if (aln === "81.042") return "weatherization_insulation_wap";
  if (aln === "32.002" || aln === "32.003" || aln === "10.850" || aln === "81.254") {
    return "electricity_gas_water_telecom_bill_assistance";
  }
  if (aln === "10.868" || aln === "66.046" || aln === "81.087") {
    return "solar_incentives_tax_credits";
  }
  if (aln === "81.138") return "heating_cooling_programmes";
  return "energy_efficiency_heat_pump_appliance_rebates";
}

export async function syncSamCsvCat05(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  let needsReviewCount = 0;
  const errors: QuarantineError[] = [];

  const csvUrl = await resolveSamCsvUrl();
  const res = await fetch(csvUrl, {
    headers: { "User-Agent": "FindGovAid-Ingestion/1.0" },
    signal: AbortSignal.timeout(180000),
  });
  if (!res.ok) {
    throw new Error(`SAM CSV download failed: HTTP ${res.status}`);
  }
  const csvText = await res.text();
  const records = parse(csvText, {
    columns: true,
    bom: true,
    skip_empty_lines: true,
    relax_quotes: true,
    relax_column_count: true,
  }) as Array<Record<string, string>>;

  const matched = records.filter((r) => {
    const aln = (r["Program Number"] ?? "").trim();
    return CAT05_ALNS.has(aln);
  });

  for (const row of matched) {
    const aln = (row["Program Number"] ?? "").trim();
    const rawTitle =
      sanitizeHtmlToText(row["Program Title"] ?? "") ?? `Energy Programme ${aln}`;
    const title = smartTitleCase(rawTitle);
    const parentDep = smartTitleCase(
      sanitizeHtmlToText(row["Federal Agency"] ?? "") ??
        "U.S. Department of Energy"
    );
    const objectives =
      sanitizeHtmlToText(row["Objectives (050)"] ?? row["Objectives"] ?? "") ?? "";
    const eligibilityText =
      sanitizeHtmlToText(
        row["Beneficiary Eligibility (082)"] ??
          row["Applicant Eligibility (081)"] ??
          ""
      ) ?? "";
    const samUrlRaw = scrubJunkString(
      row["Website Address (152)"] ?? row["URL"] ?? ""
    );
    const officialUrl =
      samUrlRaw && samUrlRaw.startsWith("https://")
        ? samUrlRaw
        : `https://sam.gov/fal/${encodeURIComponent(aln)}/view`;

    const canonicalKey = `cat05:federal:${aln}`;
    const externalId = aln;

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

    const subsection = classifyCat05Subsection(aln);
    const listing: CanonicalListingInput = {
      canonicalKey,
      slug: `${toSlug(rawTitle).slice(0, 72)}-aln-${aln.replace(/\./g, "-")}`,
      sourceKey: SOURCE_KEY,
      externalId,
      fieldOwnership: "api_authoritative",
      primaryCategory: "05",
      crossListedCategories: aln === "10.868" ? ["10", "13"] : [],
      subsection,
      tags: ["energy-utility", "federal-aln", `aln-${aln}`],
      entityType: "programme",
      sourceClassification: "government",
      title,
      summary: buildShortSummary(objectives) ?? `${title} (ALN ${aln}).`,
      description: objectives || undefined,
      department: parentDep,
      geography: {
        country: "US",
        scope: "nationwide",
        states: ["ALL"],
        level: "federal",
      },
      audienceTypes:
        aln === "10.868"
          ? ["business", "farmer", "homeowner"]
          : ["individual", "family", "homeowner"],
      assistanceType:
        aln === "10.850"
          ? "loan"
          : aln === "81.042"
            ? "free_service"
            : "grant",
      isLoanNotGrant: aln === "10.850",
      benefitAmount: {
        displayText: "Federal formula / rebate / energy award",
        kind: "variable",
      },
      eligibility: eligibilityText ? { summary: eligibilityText } : undefined,
      dates: { isOngoing: true, renewalPeriod: "annual" },
      status: "ongoing",
      officialApplicationUrl: officialUrl,
      officialSourceUrl: `https://sam.gov/fal/${encodeURIComponent(aln)}/view`,
      keyFacts: [{ label: "Assistance Listing", value: aln }],
      categorySpecificData: {
        subsection,
        aln,
        assistanceListingNumber: aln,
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    };

    const upRes = await upsertCanonicalOpportunity(listing, dryRun);
    if (upRes.action === "quarantined") errors.push(...upRes.errors);
    else if (upRes.action === "inserted") insertedCount += 1;
    else updatedCount += 1;
    if (upRes.needsReview) needsReviewCount += 1;
  }

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status: "completed",
    fetchedCount: matched.length,
    unchangedSkipped,
    insertedCount,
    updatedCount,
    needsReviewCount,
    quarantinedCount: errors.length,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
