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
const SOURCE_KEY = "sam_csv_cat03";

const FALLBACK_CSV_URL =
  "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv";

const CAT03_ALNS = new Set([
  "93.778",
  "93.767",
  "93.224",
  "93.527",
  "93.217",
  "93.917",
  "93.958",
  "93.959",
  "93.898",
  "93.779",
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
        if (c && c.startsWith("https://") && /AssistanceListings/i.test(c) && /\.csv$/i.test(c)) {
          return c;
        }
      }
    }
  } catch {
    // fallback
  }
  return FALLBACK_CSV_URL;
}

function classifyCat03Subsection(aln: string): string {
  if (aln === "93.778" || aln === "93.767" || aln === "93.779") return "public_health_coverage";
  if (aln === "93.224" || aln === "93.527") return "free_low_cost_health_centres";
  if (aln === "93.917") return "medical_assistance_charity_care";
  if (aln === "93.958" || aln === "93.959") return "mental_health_services";
  return "preventive_healthcare";
}

export async function syncSamCsvCat03(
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
    CAT03_ALNS.has((row["Program Number"] ?? "").trim())
  );

  for (const row of matchedRows) {
    const aln = (row["Program Number"] ?? "").trim();
    const rawTitle = sanitizeHtmlToText(row["Program Title"] ?? "");
    const department =
      sanitizeHtmlToText(row["Federal Agency"] ?? "") ||
      "U.S. Department of Health and Human Services";
    const objectives = sanitizeHtmlToText(row["Objectives (050)"] ?? "");
    const officialSite =
      scrubJunkString(row["Website Address (152)"]) ?? `https://sam.gov/fal/${aln}/view`;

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

    const candidate: CanonicalListingInput = {
      canonicalKey: `cat03:federal:${aln}`,
      slug: `${toSlug(rawTitle || `health-${aln}`)}-${aln.replace(".", "-")}`,
      sourceKey: SOURCE_KEY,
      externalId: aln,
      fieldOwnership: "api_authoritative",
      primaryCategory: "03",
      subsection: classifyCat03Subsection(aln),
      tags: ["SAM.gov", `ALN ${aln}`, "Healthcare"],
      entityType: "programme",
      sourceClassification: "government",
      title: smartTitleCase(rawTitle || `Healthcare Programme ${aln}`),
      summary: buildShortSummary(objectives),
      description: objectives || undefined,
      department: smartTitleCase(department),
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
      audienceTypes: ["individual", "family", "senior", "disability"],
      assistanceType: "free_service",
      isLoanNotGrant: false,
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
    if (res.action === "quarantined") errors.push(...res.errors);
    else if (res.action === "inserted") insertedCount += 1;
    else {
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
