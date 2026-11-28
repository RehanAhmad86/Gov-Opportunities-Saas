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
const SOURCE_KEY = "sam_csv_cat11";

const FALLBACK_CSV_URL =
  "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv";

const CAT11_ALNS = new Set([
  "97.008",
  "94.013",
  "94.011",
  "94.016",
  "94.002",
  "14.218",
  "14.252",
  "10.766",
  "10.446",
  "45.149",
  "45.164",
  "45.301",
  "45.312",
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

function classifyCat11Subsection(aln: string): string {
  if (aln.startsWith("45.")) return "arts_humanities_science_research";
  if (aln === "14.218" || aln === "14.252" || aln === "10.766" || aln === "10.446") {
    return "community_development_capacity";
  }
  return "federal_state_nonprofit_grants";
}

function classifyNtee(aln: string): string[] {
  if (aln.startsWith("45.")) return ["A"];
  if (aln === "97.008") return ["P", "X"];
  if (aln.startsWith("14.") || aln.startsWith("10.")) return ["L", "S"];
  return ["P", "W"];
}

export async function syncSamCsvCat11(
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
    return aln ? CAT11_ALNS.has(aln) : false;
  });

  for (const row of matched) {
    const aln = scrubJunkString(row["Program Number"] ?? row["Program Number (010)"]);
    const rawTitle = scrubJunkString(row["Program Title"] ?? row["Program Title (020)"]);
    if (!aln || !rawTitle) continue;

    const externalId = `sam-cat11-${aln}`;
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

    const title = smartTitleCase(sanitizeHtmlToText(rawTitle) ?? rawTitle);
    const agencyRaw =
      scrubJunkString(row["Federal Agency (030)"] ?? row["Federal Agency"]) ??
      "U.S. Federal Grantmaking Agency";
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
        applicantElig || beneficiaryElig || "Eligible U.S. 501(c)(3) nonprofits, NGOs, or public agencies."
      ),
      1150
    );

    const isPassThrough = aln === "97.008" || aln === "14.218";

    const candidate: CanonicalListingInput = {
      canonicalKey: `cat11:sam:${aln}`,
      slug: `${toSlug(title).slice(0, 75)}-aln-${aln.replace(".", "-")}`,
      sourceKey: SOURCE_KEY,
      externalId,
      fieldOwnership: "merged",
      primaryCategory: "11",
      subsection: classifyCat11Subsection(aln),
      tags: ["sam-assistance-listing", `aln-${aln}`, "nonprofit-grant"],
      entityType: "programme",
      sourceClassification: "government",
      title,
      summary: shortSummary || title,
      description: cleanDesc || undefined,
      department: sanitizeHtmlToText(agencyRaw) ?? agencyRaw,
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
      audienceTypes: ["nonprofit"],
      assistanceType: "grant",
      isLoanNotGrant: false,
      eligibility: { summary: eligSummary },
      dates: { isOngoing: true, renewalPeriod: "annual_fiscal_year" },
      status: "open",
      officialApplicationUrl: safeUrl,
      officialSourceUrl: safeUrl,
      keyFacts: [
        { label: "ALN / CFDA", value: aln, tone: "highlight" },
        { label: "Source Origin", value: "Official Federal Gov", tone: "highlight" },
      ],
      categorySpecificData: {
        subsection: classifyCat11Subsection(aln),
        aln,
        assistanceListingNumber: aln,
        fundingSourceOrigin: "federal_government",
        eligibleOrgStatuses: ["501c3_public_charity", "tribal_nonprofit"],
        nteeFocusAreas: classifyNtee(aln),
        grantTerms: {
          requiresMatchOrCostShare: aln === "45.301" || aln === "14.252",
          allowsGeneralOperatingSupport: false,
          requiresLetterOfInquiry: false,
        },
        complianceRequirements: {
          requiresSamUei: true,
          requiresIrs990History: true,
          submittedViaStatePassThrough: isPassThrough,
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
