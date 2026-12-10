import { parse } from "csv-parse/sync";
import { connectToDatabase } from "@/lib/db/mongodb";
import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import {
  buildShortSummary,
  sanitizeHtmlToText,
  scrubJunkString,
  smartTitleCase,
  toSlug,
} from "@/lib/validation/sanitize-html";
import { OpportunityModel } from "@/models/Opportunity";
import { classifyOpportunity } from "@/services/ingestion/lib/classify-opportunity";
import {
  acquireSourceLock,
  finalizeSourceRun,
} from "@/services/ingestion/lib/ingestion-lock";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import type {
  CanonicalListingInput,
  QuarantineError,
  SyncSourceResult,
} from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "ca_grants_portal_state";
const CA_CKAN_PACKAGE_URL =
  "https://data.ca.gov/api/3/action/package_show?id=california-grants-portal";
const FALLBACK_CA_CSV_URL =
  "https://publish.data.ca.gov/dataset/e1b1c799-cdd4-4219-af6d-93b79747fffb/resource/111c8c88-21f6-453c-ae2c-b4785a0624f5/download/california-grants-portal-data.csv";

interface CkanPackageShowRes {
  success?: boolean;
  result?: {
    resources?: Array<{
      format?: string;
      url?: string;
    }>;
  };
}

async function resolveCaliforniaGrantsCsvUrl(): Promise<string> {
  try {
    const res = await fetchJsonWithRetry<CkanPackageShowRes>(CA_CKAN_PACKAGE_URL, {
      timeoutMs: 12000,
      retries: 1,
    });
    for (const resource of res.result?.resources ?? []) {
      const url = resource.url?.trim() ?? "";
      if (
        url.startsWith("https://") &&
        (resource.format?.toUpperCase() === "CSV" || /\.csv$/i.test(url))
      ) {
        return url;
      }
    }
  } catch {
    // fallback to known CKAN resource download URL
  }
  return FALLBACK_CA_CSV_URL;
}

function isTestPlaceholderRow(row: Record<string, string | undefined>): boolean {
  const title = (row.Title ?? "").trim();
  const purpose = (row.Purpose ?? "").trim();
  const desc = (row.Description ?? "").trim();
  if (!title) return true;
  if (
    /\b(test\s+listing|bead\s+test|dummy|placeholder)\b/i.test(
      `${title} ${purpose} ${desc}`
    )
  ) {
    return true;
  }
  return /^(test|draft|sample)\b/i.test(title);
}

function parseCaDate(raw?: string): Date | null {
  if (!raw || !raw.trim()) return null;
  const normalized = raw.trim().replace(" ", "T");
  const d = new Date(normalized);
  if (!Number.isNaN(d.getTime())) return d;
  const fallback = new Date(raw.trim());
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

function parseEstAmountsRange(raw: string | undefined): {
  minAmount: number | null;
  maxAmount: number | null;
  displayText: string;
} {
  const cleaned = scrubJunkString(raw);
  if (!cleaned) {
    return {
      minAmount: null,
      maxAmount: null,
      displayText: "California State Grant Program",
    };
  }

  const dollarMatches = Array.from(cleaned.matchAll(/\$([0-9][0-9,]*(?:\.\d{1,2})?)/g)).map(
    (m) => Number(m[1].replace(/,/g, ""))
  );
  const validAmounts = dollarMatches.filter(
    (n) => Number.isFinite(n) && n >= 0
  );

  let minAmount: number | null = null;
  let maxAmount: number | null = null;
  if (validAmounts.length === 1) {
    maxAmount = Math.round(validAmounts[0]);
  } else if (validAmounts.length >= 2) {
    const low = Math.min(...validAmounts);
    const high = Math.max(...validAmounts);
    minAmount = Math.round(low);
    maxAmount = Math.round(high);
  }

  return {
    minAmount,
    maxAmount,
    displayText: cleaned.slice(0, 100),
  };
}

export interface CaliforniaGrantsSyncResult {
  dryRun: boolean;
  skippedAlreadyRunning: boolean;
  csvRowsScanned: number;
  activeOrForecastedCount: number;
  insertedCount: number;
  updatedCount: number;
  unchangedSkipped: number;
  closedMarkedCount: number;
  quarantinedCount: number;
  categoryBreakdown: Record<string, number>;
  errors: QuarantineError[];
  durationMs: number;
}

/**
 * Syncs live active/forecasted state grants from the official California Grants Portal
 * (data.ca.gov), filtering out test rows and closing historical ones cleanly.
 */
export async function syncCaliforniaGrantsPortal(options?: {
  dryRun?: boolean;
}): Promise<CaliforniaGrantsSyncResult> {
  const startedAt = Date.now();
  const dryRun = Boolean(options?.dryRun);
  await connectToDatabase();

  const lock = await acquireSourceLock({
    sourceKey: SOURCE_KEY,
    category: "state_grants",
    dryRun,
  });

  if (!lock.acquired) {
    return {
      dryRun,
      skippedAlreadyRunning: true,
      csvRowsScanned: 0,
      activeOrForecastedCount: 0,
      insertedCount: 0,
      updatedCount: 0,
      unchangedSkipped: 0,
      closedMarkedCount: 0,
      quarantinedCount: 0,
      categoryBreakdown: {},
      errors: [],
      durationMs: Date.now() - startedAt,
    };
  }

  let csvRowsScanned = 0;
  let activeOrForecastedCount = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  let unchangedSkipped = 0;
  let closedMarkedCount = 0;
  const categoryBreakdown: Record<string, number> = {};
  const errors: QuarantineError[] = [];

  try {
    const csvUrl = await resolveCaliforniaGrantsCsvUrl();
    const res = await fetch(csvUrl, {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(120_000),
    });

    if (!res.ok) {
      throw new Error(`California Grants Portal CSV HTTP ${res.status}`);
    }

    const csvText = await res.text();
    const rows = parse(csvText, {
      columns: true,
      bom: true,
      skip_empty_lines: true,
      relax_quotes: true,
      relax_column_count: true,
    }) as Array<Record<string, string | undefined>>;

    csvRowsScanned = rows.length;
    const closedPortalCanonicalKeys: string[] = [];
    const usedSlugs = new Set<string>(
      (
        await OpportunityModel.find(
          { sourceKey: { $ne: SOURCE_KEY } },
          { _id: 0, slug: 1 }
        ).lean()
      ).map((d) => String(d.slug))
    );
    const rawExpiresAt = new Date(Date.now() + 45 * 24 * 60 * 60 * 1000);

    for (const row of rows) {
      const portalId = (row.PortalID ?? "").trim();
      if (!portalId) continue;

      const statusRaw = (row.Status ?? "").trim().toLowerCase();
      if (statusRaw === "closed") {
        closedPortalCanonicalKeys.push(`univ:ca-grants:${portalId}`);
        continue;
      }

      if (statusRaw !== "active" && statusRaw !== "forecasted") continue;
      if (isTestPlaceholderRow(row)) continue;

      activeOrForecastedCount += 1;

      const externalId = `ca-grants-${portalId}`;
      const stage = await checkAndStageRawPayload({
        sourceKey: SOURCE_KEY,
        externalId,
        payload: row,
        mapperVersion: MAPPER_VERSION,
        dryRun,
        compactPayload: true,
        expiresAt: rawExpiresAt,
      });

      if (!stage.shouldProcess) {
        unchangedSkipped += 1;
        continue;
      }

      const rawTitle = scrubJunkString(row.Title) ?? `California Grant ${portalId}`;
      const title = smartTitleCase(rawTitle).slice(0, 240);
      const agency = (
        scrubJunkString(row.AgencyDept) ?? "State of California"
      ).slice(0, 180);

      const purposeText = sanitizeHtmlToText(row.Purpose) ?? "";
      const descText = sanitizeHtmlToText(row.Description) ?? "";
      const combinedDesc = [purposeText, descText]
        .filter(Boolean)
        .join("\n\n")
        .slice(0, 14500);

      const grantTypeRaw = (row.Type ?? "Grant").trim();
      const isPureLoan = grantTypeRaw.toLowerCase() === "loan";
      const isMixedGrantLoan =
        grantTypeRaw.toLowerCase().includes("grant") &&
        grantTypeRaw.toLowerCase().includes("loan");

      const applicantText = `${row.ApplicantType ?? ""} ${row.ApplicantTypeNotes ?? ""}`;
      const categoriesText = `${row.Categories ?? ""} ${row.CategorySuggestion ?? ""}`;

      const classified = classifyOpportunity({
        title,
        description: `${categoriesText} ${combinedDesc}`,
        agencyName: agency,
        fundingInstrument: isPureLoan ? "loan" : "grant",
        isNonprofitEligible: /nonprofit/i.test(applicantText),
        isBusinessEligible: /business/i.test(applicantText),
        isIndividualEligible: /individual/i.test(applicantText),
        isTribalOrLocalGovEligible: /public\s+agency|tribal|local/i.test(
          applicantText
        ),
      });

      const grantUrl = scrubJunkString(row.GrantURL);
      const agencyUrl = scrubJunkString(row.AgencyURL);
      const primaryUrl =
        grantUrl && /^https?:\/\//i.test(grantUrl)
          ? grantUrl
          : agencyUrl && /^https?:\/\//i.test(agencyUrl)
            ? agencyUrl
            : `https://www.grants.ca.gov/grants/?p=${encodeURIComponent(portalId)}`;
      const sourceUrl =
        agencyUrl && /^https?:\/\//i.test(agencyUrl) ? agencyUrl : primaryUrl;

      const openDate = parseCaDate(row.OpenDate);
      let closeDate = parseCaDate(row.ApplicationDeadline);
      if (openDate && closeDate && closeDate < openDate) closeDate = null;

      const amountInfo = parseEstAmountsRange(row.EstAmounts);

      let candidateSlug = toSlug(`${rawTitle}-ca-${portalId}`);
      if (!candidateSlug || candidateSlug.length < 3) {
        candidateSlug = `ca-grant-${portalId}`;
      }
      if (usedSlugs.has(candidateSlug)) {
        candidateSlug = `ca-${toSlug(rawTitle).slice(0, 60)}-${portalId}`;
      }
      usedSlugs.add(candidateSlug);

      const candidate: CanonicalListingInput = {
        canonicalKey: `univ:ca-grants:${portalId}`,
        slug: candidateSlug,
        sourceKey: SOURCE_KEY,
        externalId,
        fieldOwnership: "api_authoritative",
        primaryCategory: classified.primaryCategory,
        crossListedCategories: classified.crossListedCategories,
        subsection: classified.subsection,
        tags: [
          "california-grants-portal",
          "state-grant",
          "ca",
          statusRaw,
        ],
        entityType: "opportunity",
        sourceClassification: "government",
        title,
        summary: buildShortSummary(
          purposeText ||
            descText ||
            `${agency} California state funding opportunity (${row.GrantID || portalId}).`,
          240
        ),
        description: combinedDesc || undefined,
        department: agency,
        geography: {
          country: "US",
          scope: "state",
          states: ["CA"],
          level: "state",
        },
        audienceTypes: classified.audienceTypes,
        assistanceType: isPureLoan ? "loan" : classified.assistanceType,
        isLoanNotGrant: isPureLoan || classified.isLoanNotGrant,
        benefitAmount: {
          displayText: amountInfo.displayText,
          minAmount: amountInfo.minAmount,
          maxAmount: amountInfo.maxAmount,
          kind: amountInfo.maxAmount ? "fixed_or_cap" : "variable",
        },
        eligibility: {
          summary: (
            scrubJunkString(row.ApplicantTypeNotes) ??
            (row.ApplicantType
              ? `Eligible California applicants: ${row.ApplicantType}.`
              : "See California Grants Portal notice for full applicant eligibility.")
          ).slice(0, 1180),
        },
        dates: {
          openDate,
          closeDate,
          isOngoing: !closeDate,
        },
        status: statusRaw === "forecasted" ? "upcoming" : "open",
        officialApplicationUrl: primaryUrl,
        officialSourceUrl: sourceUrl,
        keyFacts: [
          { label: "CA Portal ID", value: portalId, tone: "highlight" },
          { label: "Award Type", value: grantTypeRaw.slice(0, 120) },
          ...(row.MatchingFunds
            ? [
                {
                  label: "Matching Funds",
                  value: String(row.MatchingFunds).slice(0, 120),
                },
              ]
            : []),
        ],
        notices: isMixedGrantLoan
          ? [
              {
                severity: "info",
                title: "Mixed Grant & Loan Funding",
                body: "This California program includes both grant and repayable loan components; verify track terms on the official portal.",
              },
            ]
          : undefined,
        categorySpecificData: {
          caPortalId: portalId,
          grantId: row.GrantID ?? "",
          caCategories: row.Categories ?? "",
          fundingSource: row.FundingSource ?? "",
          subType: classified.subsection,
          sourceClassification: "Official State Government",
          isLoanNotGrant: isPureLoan || classified.isLoanNotGrant,
        },
        mapperVersion: MAPPER_VERSION,
        fplReferenceYear: 2026,
        lastVerifiedAt: new Date(),
      };

      const up = await upsertCanonicalOpportunity(candidate, dryRun);
      if (up.action === "quarantined") {
        errors.push(...up.errors);
      } else {
        categoryBreakdown[classified.primaryCategory] =
          (categoryBreakdown[classified.primaryCategory] ?? 0) + 1;
        if (up.action === "inserted") {
          insertedCount += 1;
        } else {
          updatedCount += 1;
        }
      }
    }

    if (!dryRun && closedPortalCanonicalKeys.length > 0) {
      for (let i = 0; i < closedPortalCanonicalKeys.length; i += 500) {
        const chunk = closedPortalCanonicalKeys.slice(i, i + 500);
        const closeRes = await OpportunityModel.updateMany(
          {
            canonicalKey: { $in: chunk },
            status: { $ne: "closed" },
          },
          { $set: { status: "closed" } }
        );
        closedMarkedCount += closeRes.modifiedCount ?? 0;
      }
    }

    const summaryResult: SyncSourceResult = {
      sourceKey: SOURCE_KEY,
      dryRun,
      status:
        errors.length > 0 && insertedCount + updatedCount === 0
          ? "failed"
          : "completed",
      fetchedCount: csvRowsScanned,
      insertedCount,
      updatedCount: updatedCount + closedMarkedCount,
      unchangedSkipped,
      needsReviewCount: 0,
      quarantinedCount: errors.length,
      errors,
      durationMs: Date.now() - startedAt,
    };

    await finalizeSourceRun({
      runId: lock.runId,
      result: summaryResult,
      errors,
    });

    return {
      dryRun,
      skippedAlreadyRunning: false,
      csvRowsScanned,
      activeOrForecastedCount,
      insertedCount,
      updatedCount,
      unchangedSkipped,
      closedMarkedCount,
      quarantinedCount: errors.length,
      categoryBreakdown,
      errors: errors.slice(0, 20),
      durationMs: Date.now() - startedAt,
    };
  } catch (err) {
    await finalizeSourceRun({
      runId: lock.runId,
      result: {
        sourceKey: SOURCE_KEY,
        dryRun,
        status: "failed",
        fetchedCount: csvRowsScanned,
        insertedCount,
        updatedCount,
        unchangedSkipped,
        needsReviewCount: 0,
        quarantinedCount: errors.length + 1,
        errors,
        durationMs: Date.now() - startedAt,
      },
    }).catch(() => undefined);
    throw err;
  }
}
