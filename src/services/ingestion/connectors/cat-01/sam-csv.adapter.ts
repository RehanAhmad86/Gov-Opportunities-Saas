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
const FALLBACK_SAM_CSV_URL =
  "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv";

const CAT01_ALN_META: Record<
  string,
  { subsection: string; cross: string[]; citizenUrl: string }
> = {
  "10.551": { subsection: "food_assistance", cross: ["04", "15"], citizenUrl: "https://www.usa.gov/food-assistance" },
  "10.557": { subsection: "food_assistance", cross: ["03", "04"], citizenUrl: "https://www.fns.usda.gov/wic/wic-eligibility-requirements" },
  "10.569": { subsection: "food_assistance", cross: ["17"], citizenUrl: "https://www.fns.usda.gov/tefap/state-local-agency" },
  "10.646": { subsection: "food_assistance", cross: ["04"], citizenUrl: "https://www.fns.usda.gov/sebt/summer-ebt-implementing-agency-resources" },
  "93.558": { subsection: "cash_assistance", cross: ["04"], citizenUrl: "https://www.usa.gov/state-social-services" },
  "93.568": { subsection: "utility_emergency_relief", cross: ["05"], citizenUrl: "https://www.usa.gov/help-with-utility-bills" },
  "93.569": { subsection: "low_income_family_support", cross: ["17"], citizenUrl: "https://www.acf.hhs.gov/ocs/map-state-and-territory-contact-listing" },
  "97.024": { subsection: "emergency_financial_aid", cross: ["17"], citizenUrl: "https://www.efsp.unitedway.org/efsp/website/index.cfm" },
  "97.048": { subsection: "emergency_financial_aid", cross: ["02", "17"], citizenUrl: "https://www.disasterassistance.gov/" },
  "97.049": { subsection: "emergency_financial_aid", cross: ["02", "17"], citizenUrl: "https://www.disasterassistance.gov/" },
  "97.050": { subsection: "emergency_financial_aid", cross: ["17"], citizenUrl: "https://www.disasterassistance.gov/" },
};

interface SamListFilesRes {
  _embedded?: {
    customS3ObjectSummaryList?: Array<{
      displayKey?: string;
      _links?: { self?: { href?: string } };
    }>;
  };
}

async function resolveSamCsvUrl(): Promise<string> {
  if (process.env.SAM_CSV_EXTRACT_URL) return process.env.SAM_CSV_EXTRACT_URL;
  try {
    const res = await fetchJsonWithRetry<SamListFilesRes>(
      "https://sam.gov/api/prod/fileextractservices/v1/api/listfiles?random=1&domain=Assistance%20Listings/datagov",
      { timeoutMs: 12000 }
    );
    const current = res._embedded?.customS3ObjectSummaryList?.find((x) =>
      x.displayKey?.includes("PUBLIC_CURRENT.csv")
    );
    const rawHref = current?._links?.self?.href;
    if (rawHref) return rawHref.replace(/ /g, "%20");
  } catch {
    // Fallback to verified public S3 URL
  }
  return FALLBACK_SAM_CSV_URL;
}

export async function syncSamCsvCat01(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let fetchedCount = 0;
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
    throw new Error(`SAM CSV download failed with HTTP ${response.status}`);
  }

  const csvText = await response.text();
  const rows = parse(csvText, {
    columns: true,
    bom: true,
    relax_column_count: true,
    skip_empty_lines: true,
  }) as Array<Record<string, string>>;

  for (const row of rows) {
    const aln = scrubJunkString(row["Program Number"]);
    if (!aln || !(aln in CAT01_ALN_META)) continue;
    fetchedCount++;

    const meta = CAT01_ALN_META[aln];
    const title = smartTitleCase(scrubJunkString(row["Program Title"]) ?? "");
    const agency =
      scrubJunkString(row["Federal Agency (030)"]) ??
      "U.S. Federal Government";
    const objectives = sanitizeHtmlToText(row["Objectives (050)"]);
    const eligText = sanitizeHtmlToText(row["Beneficiary Eligibility (082)"]);
    const docsText = sanitizeHtmlToText(row["Credentials/Documentation (083)"]);
    const procText = sanitizeHtmlToText(row["Application Procedures (092)"]);
    const samUrl =
      scrubJunkString(row["URL"]) ??
      `https://sam.gov/fal/${aln}/view`;
    const webAddr = scrubJunkString(row["Website Address (153)"]);
    const validAppUrl =
      webAddr?.startsWith("http") && !webAddr.includes("sam.gov")
        ? webAddr
        : meta.citizenUrl;

    const stage = await checkAndStageRawPayload({
      sourceKey: "sam_csv",
      externalId: aln,
      payload: row,
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });
    if (!stage.shouldProcess) {
      unchangedSkipped++;
      continue;
    }

    const candidate: CanonicalListingInput = {
      canonicalKey: `cat01:federal:${aln}`,
      slug: toSlug(`${aln}-${title}`),
      sourceKey: "sam_csv",
      externalId: aln,
      fieldOwnership: "api_authoritative",
      primaryCategory: "01",
      crossListedCategories: meta.cross,
      subsection: meta.subsection,
      tags: [`ALN ${aln}`, meta.subsection],
      entityType: "programme",
      sourceClassification: "government",
      title,
      summary: buildShortSummary(objectives),
      description: objectives,
      department: agency,
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
      audienceTypes: ["individual", "family"],
      assistanceType: "grant",
      isLoanNotGrant: false,
      eligibility: eligText ? { summary: buildShortSummary(eligText, 900) } : undefined,
      requiredDocuments: docsText ? [buildShortSummary(docsText, 300)!] : undefined,
      applicationProcedure: procText ? [buildShortSummary(procText, 300)!] : undefined,
      dates: { isOngoing: true },
      status: "ongoing",
      officialApplicationUrl: validAppUrl,
      officialSourceUrl: samUrl,
      keyFacts: [
        { label: "Assistance Listing", value: aln },
        { label: "Coverage", value: "Federal (Nationwide)", tone: "highlight" },
      ],
      categorySpecificData: { subsection: meta.subsection, assistanceListingNumber: aln },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    };

    const res = await upsertCanonicalOpportunity(candidate, dryRun);
    if (res.action === "inserted") insertedCount++;
    else if (res.action === "updated") updatedCount++;
    else errors.push(...res.errors);
    if (res.needsReview) needsReviewCount++;
  }

  return {
    sourceKey: "sam_csv",
    dryRun,
    status: "completed",
    fetchedCount,
    unchangedSkipped,
    insertedCount,
    updatedCount,
    needsReviewCount,
    quarantinedCount: errors.length,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
