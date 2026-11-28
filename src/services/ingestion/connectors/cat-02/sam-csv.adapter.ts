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
const SOURCE_KEY = "sam_csv_cat02";

const FALLBACK_CSV_URL =
  "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv";

const CAT02_ALNS = new Set([
  "14.871",
  "14.850",
  "14.239",
  "14.231",
  "14.267",
  "14.241",
  "14.169",
  "14.870",
  "10.410",
  "10.415",
  "10.417",
  "10.427",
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
        const candidate = dist.downloadURL ?? dist.accessURL;
        if (
          candidate &&
          candidate.startsWith("https://") &&
          /AssistanceListings/i.test(candidate) &&
          /\.csv$/i.test(candidate)
        ) {
          return candidate;
        }
      }
    }
  } catch {
    // Fall back safely to official S3 PUBLIC_CURRENT CSV
  }
  return FALLBACK_CSV_URL;
}

function classifyCat02Subsection(aln: string): string {
  if (aln === "14.871" || aln === "14.870") return "housing_choice_vouchers";
  if (aln === "14.850") return "public_housing";
  if (aln === "10.410" || aln === "10.417") return "first_time_homebuyer";
  if (aln === "14.169") return "mortgage_foreclosure_assistance";
  if (aln === "14.267" || aln === "14.231") return "homelessness_shelter_support";
  if (aln === "10.415") return "affordable_housing";
  return "rental_assistance";
}

export async function syncSamCsvCat02(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  let needsReviewCount = 0;
  const errors: QuarantineError[] = [];

  const csvUrl = await resolveSamCsvUrl();
  const response = await fetch(csvUrl, {
    headers: { "User-Agent": "FindGovAid-Ingestion/1.0" },
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} fetching SAM CSV extract`);
  }
  const csvText = await response.text();

  const records = parse(csvText, {
    columns: true,
    bom: true,
    skip_empty_lines: true,
    relax_column_count: true,
  }) as Array<Record<string, string>>;

  const matchedRows = records.filter((row) =>
    CAT02_ALNS.has((row["Program Number"] ?? "").trim())
  );

  for (const row of matchedRows) {
    const aln = (row["Program Number"] ?? "").trim();
    const rawTitle = sanitizeHtmlToText(row["Program Title"] ?? "");
    const department =
      sanitizeHtmlToText(row["Federal Agency"] ?? "") ||
      "U.S. Department of Housing and Urban Development (HUD)";
    const objectives = sanitizeHtmlToText(row["Objectives (050)"] ?? "");
    const officialSite =
      scrubJunkString(row["Website Address (152)"]) ??
      `https://sam.gov/fal/${aln}/view`;

    const officialSourceUrl = officialSite.startsWith("https://")
      ? officialSite
      : `https://sam.gov/fal/${aln}/view`;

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

    const isLoan = aln === "10.410";
    const candidate: CanonicalListingInput = {
      canonicalKey: `cat02:federal:${aln}`,
      slug: `${toSlug(rawTitle || `housing-${aln}`)}-${aln.replace(".", "-")}`,
      sourceKey: SOURCE_KEY,
      externalId: aln,
      fieldOwnership: "api_authoritative",
      primaryCategory: "02",
      subsection: classifyCat02Subsection(aln),
      tags: ["SAM.gov", `ALN ${aln}`, "Housing"],
      entityType: "programme",
      sourceClassification: "government",
      title: smartTitleCase(rawTitle || `Housing Programme ${aln}`),
      summary: buildShortSummary(objectives),
      description: objectives || undefined,
      department: smartTitleCase(department),
      geography: {
        country: "US",
        scope: "nationwide",
        states: ["ALL"],
        level: "federal",
      },
      audienceTypes: ["individual", "family", "homeowner"],
      assistanceType: isLoan ? "loan" : "grant",
      isLoanNotGrant: isLoan,
      dates: { isOngoing: true },
      status: "ongoing",
      officialApplicationUrl: officialSourceUrl,
      officialSourceUrl: `https://sam.gov/fal/${aln}/view`,
      keyFacts: [{ label: "Assistance Listing", value: aln }],
      categorySpecificData: { aln },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    };

    const res = await upsertCanonicalOpportunity(candidate, dryRun);
    if (res.action === "quarantined") {
      errors.push(...res.errors);
    } else if (res.action === "inserted") {
      insertedCount += 1;
    } else {
      updatedCount += 1;
      if (res.needsReview) needsReviewCount += 1;
    }
  }

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status: "completed",
    fetchedCount: matchedRows.length,
    unchangedSkipped,
    insertedCount,
    updatedCount,
    needsReviewCount,
    quarantinedCount: errors.length,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
