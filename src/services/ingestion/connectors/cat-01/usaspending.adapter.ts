import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { scrubJunkString } from "@/lib/validation/sanitize-html";
import { AlnFundingHistoryModel } from "@/models/AlnFundingHistory";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const FISCAL_YEAR = 2026;
const CAT01_ALNS = [
  "10.551",
  "10.557",
  "10.569",
  "10.646",
  "93.558",
  "93.568",
  "93.569",
  "97.024",
  "97.048",
  "97.049",
  "97.050",
];

interface UsaSpendingCfdaResponse {
  results?: Array<{
    code?: string | null;
    name?: string | null;
    amount?: number | null;
  }>;
}

export async function syncUsaspendingCat01(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let fetchedCount = 0;
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const body = JSON.stringify({
    filters: {
      program_numbers: CAT01_ALNS,
      time_period: [{ start_date: "2025-10-01", end_date: "2026-09-30" }],
    },
    limit: 50,
    page: 1,
  });

  const res = await fetchJsonWithRetry<UsaSpendingCfdaResponse>(
    "https://api.usaspending.gov/api/v2/search/spending_by_category/cfda/",
    { method: "POST", body }
  );

  for (const row of res.results ?? []) {
    fetchedCount++;
    const aln = scrubJunkString(row.code);
    const programName = scrubJunkString(row.name);
    const amount = row.amount;

    if (!aln || !programName || typeof amount !== "number" || !Number.isFinite(amount)) {
      errors.push({
        externalId: aln ?? "unknown-aln",
        fieldPath: "code|name|amount",
        reason: "Invalid USAspending CFDA obligation row",
      });
      continue;
    }

    const externalId = `${aln}:FY${FISCAL_YEAR}`;
    const stage = await checkAndStageRawPayload({
      sourceKey: "usaspending",
      externalId,
      payload: row,
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped++;
      continue;
    }

    const existing = await AlnFundingHistoryModel.findOne(
      { aln, fiscalYear: FISCAL_YEAR },
      { _id: 1 }
    ).lean();

    if (!dryRun) {
      await AlnFundingHistoryModel.updateOne(
        { aln, fiscalYear: FISCAL_YEAR },
        {
          $set: {
            programName,
            primaryCategory: "01",
            obligatedAmountUsd: amount,
            sourceKey: "usaspending",
            lastVerifiedAt: new Date(),
          },
        },
        { upsert: true }
      );
    }

    if (existing) updatedCount++;
    else insertedCount++;
  }

  return {
    sourceKey: "usaspending",
    dryRun,
    status: "completed",
    fetchedCount,
    unchangedSkipped,
    insertedCount,
    updatedCount,
    needsReviewCount: 0,
    quarantinedCount: errors.length,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
