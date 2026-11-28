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
const SOURCE_KEY = "sam_csv_cat06";

const FALLBACK_CSV_URL =
  "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv";

const CAT06_ALNS = new Set([
  "20.205",
  "20.500",
  "20.507",
  "20.509",
  "20.513",
  "20.514",
  "20.526",
  "20.933",
  "20.939",
  "66.039",
  "66.040",
  "66.045",
  "66.049",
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

function classifyCat06Subsection(aln: string): string {
  if (
    aln === "20.500" ||
    aln === "20.507" ||
    aln === "20.509" ||
    aln === "20.513" ||
    aln === "20.514"
  ) {
    return "public_transportation_subsidies";
  }
  if (aln === "20.205") return "home_charger_charging_infrastructure";
  return "clean_vehicle_fleet_incentives";
}

export async function syncSamCsvCat06(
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
    return CAT06_ALNS.has(aln);
  });

  for (const row of matched) {
    const aln = (row["Program Number"] ?? "").trim();
    const rawTitle =
      sanitizeHtmlToText(row["Program Title"] ?? "") ?? `Transit & EV Programme ${aln}`;
    const title = smartTitleCase(rawTitle);
    const parentDep = smartTitleCase(
      sanitizeHtmlToText(row["Federal Agency"] ?? "") ??
        "U.S. Department of Transportation"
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

    const canonicalKey = `cat06:federal:${aln}`;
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

    const subsection = classifyCat06Subsection(aln);
    const listing: CanonicalListingInput = {
      canonicalKey,
      slug: `${toSlug(rawTitle).slice(0, 72)}-aln-${aln.replace(/\./g, "-")}`,
      sourceKey: SOURCE_KEY,
      externalId,
      fieldOwnership: "api_authoritative",
      primaryCategory: "06",
      crossListedCategories:
        aln === "20.513" ? ["15", "16"] : aln.startsWith("66.") ? ["10"] : [],
      subsection,
      tags: ["ev-transportation", "federal-aln", `aln-${aln}`],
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
        aln === "20.513"
          ? ["senior", "disability", "individual"]
          : ["individual", "business", "nonprofit"],
      assistanceType: "grant",
      isLoanNotGrant: false,
      benefitAmount: {
        displayText: "Federal transit, EVSE & clean fleet formula/grant",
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
