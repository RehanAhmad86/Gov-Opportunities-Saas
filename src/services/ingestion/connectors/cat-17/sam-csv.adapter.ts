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
const SOURCE_KEY = "sam_csv_cat17";

const FALLBACK_CSV_URL =
  "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv";

const CAT17_ALNS = new Set([
  "97.024",
  "97.032",
  "97.036",
  "97.039",
  "97.042",
  "97.044",
  "97.047",
  "97.067",
  "45.310",
  "45.313",
  "14.228",
  "10.568",
  "10.569",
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

function classifyCat17Subsection(aln: string): string {
  if (aln === "97.024" || aln.startsWith("10.56")) return "emergency_food_211_shelter";
  if (aln.startsWith("45.3")) return "civic_library_public_service";
  if (aln === "14.228") return "special_state_city_initiative";
  return "disaster_relief_fema_sba";
}

export async function syncSamCsvCat17(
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
    { primaryCategory: { $ne: "17" }, "categorySpecificData.aln": { $exists: true } },
    { "categorySpecificData.aln": 1 }
  ).lean();
  const foreignAlns = new Set(
    foreignOwned.map((d) => String((d.categorySpecificData as Record<string, unknown>)?.aln ?? ""))
  );

  const matched = records.filter((r) => {
    const aln = (r["Program Number"] ?? r["program_number"] ?? "").trim();
    return CAT17_ALNS.has(aln) && !foreignAlns.has(aln);
  });

  for (const row of matched) {
    const aln = (row["Program Number"] ?? "").trim();
    const rawTitle = scrubJunkString(row["Program Title"] ?? row["program_title"] ?? "");
    if (!aln || !rawTitle) continue;

    const externalId = `sam-cat17-${aln}`;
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
      "FEMA / USDA FNS / IMLS / HUD";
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

    const subsection = classifyCat17Subsection(aln);

    const candidate: CanonicalListingInput = {
      canonicalKey: `cat17:sam-aln:${aln}`,
      slug: toSlug(`${rawTitle}-aln-${aln}`),
      sourceKey: SOURCE_KEY,
      externalId,
      fieldOwnership: "api_authoritative",
      primaryCategory: "17",
      subsection,
      tags: ["sam-assistance-listing", `aln-${aln}`, "community-disaster"],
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
      audienceTypes: ["individual", "family", "nonprofit"],
      assistanceType: aln.startsWith("10.56") ? "voucher" : "grant",
      isLoanNotGrant: false,
      benefitAmount: {
        displayText: `Official Federal ALN ${aln} Program`,
        minAmount: null,
        maxAmount: null,
        kind: "variable",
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
        { label: "Data Source", value: "SAM.gov Assistance Listings CSV" },
      ],
      categorySpecificData: {
        aln,
        subType: subsection,
        sourceClassification: "Official Government",
        isLoanNotGrant: false,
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
