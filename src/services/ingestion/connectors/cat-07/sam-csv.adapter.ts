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
const SOURCE_KEY = "sam_csv_cat07";

const FALLBACK_CSV_URL =
  "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv";

const CAT07_ALNS = new Set([
  "84.063",
  "84.007",
  "84.379",
  "84.033",
  "84.002",
  "84.042",
  "84.044",
  "84.047",
  "84.334",
  "84.367",
  "47.076",
  "94.006",
  "93.165",
  "93.162",
  "45.160",
  "45.024",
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

function classifyCat07Subsection(aln: string): string {
  if (aln === "84.063" || aln === "84.007" || aln === "84.379" || aln === "84.033") {
    return "student_grants_pell_federal_aid";
  }
  if (aln === "84.002" || aln === "84.042" || aln === "84.044" || aln === "84.047" || aln === "84.334") {
    return "tuition_assistance_free_education";
  }
  if (aln === "93.162" || aln === "93.165") {
    return "student_loan_forgiveness_repayment";
  }
  if (aln === "47.076" || aln === "45.160" || aln === "45.024") {
    return "academic_research_funding";
  }
  return "scholarships_fellowships";
}

export async function syncSamCsvCat07(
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
    return CAT07_ALNS.has(aln);
  });

  for (const row of matched) {
    const aln = (row["Program Number"] ?? "").trim();
    const rawTitle =
      sanitizeHtmlToText(row["Program Title"] ?? "") ?? `Education Programme ${aln}`;
    const title = smartTitleCase(rawTitle);
    const parentDep = smartTitleCase(
      sanitizeHtmlToText(row["Federal Agency"] ?? "") ??
        "U.S. Department of Education"
    );
    const objectives =
      sanitizeHtmlToText(row["Objectives (050)"] ?? row["Objectives"] ?? "") ?? "";
    const eligibilityText =
      sanitizeHtmlToText(
        row["Beneficiary Eligibility (082)"] ??
          row["Applicant Eligibility (081)"] ??
          ""
      ) ?? "";
    const eligibilitySummary = buildShortSummary(eligibilityText, 1150);
    const samUrlRaw = scrubJunkString(
      row["Website Address (152)"] ?? row["URL"] ?? ""
    );
    const officialUrl =
      samUrlRaw && samUrlRaw.startsWith("https://")
        ? samUrlRaw
        : `https://sam.gov/fal/${encodeURIComponent(aln)}/view`;

    const canonicalKey = `cat07:federal:${aln}`;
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

    const subsection = classifyCat07Subsection(aln);
    const listing: CanonicalListingInput = {
      canonicalKey,
      slug: `${toSlug(rawTitle).slice(0, 72)}-aln-${aln.replace(/\./g, "-")}`,
      sourceKey: SOURCE_KEY,
      externalId,
      fieldOwnership: "api_authoritative",
      primaryCategory: "07",
      subsection,
      tags: ["education-scholarships", "federal-aln", `aln-${aln}`],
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
      audienceTypes: ["student", "individual"],
      assistanceType: aln === "93.162" || aln === "93.165" ? "cash" : "grant",
      isLoanNotGrant: false,
      benefitAmount: {
        displayText: "Federal student aid / fellowship / loan repayment award",
        kind: "variable",
      },
      eligibility: eligibilitySummary ? { summary: eligibilitySummary } : undefined,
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
