import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { AlnFundingHistoryModel } from "@/models/AlnFundingHistory";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "usaspending_cat17";
const FISCAL_YEAR = 2026;

// Strictly unowned Category 17 FEMA, IMLS Libraries, HUD State CDBG & USDA TEFAP ALNs
// (Excludes 97.034 Cat 12; 97.050 & 93.569 Cat 01; 59.008 Cat 10; 45.312 & 14.218 Cat 11; 93.568 Cat 05)
const CAT17_ALNS = [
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
];

interface UsaSpendingRow {
  code?: string;
  name?: string;
  amount?: number;
}

interface UsaSpendingRes {
  results?: UsaSpendingRow[];
}

export async function syncUsaspendingCat17(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const body = JSON.stringify({
    filters: {
      program_numbers: CAT17_ALNS,
      time_period: [{ start_date: "2025-10-01", end_date: "2026-09-30" }],
    },
    limit: 50,
    page: 1,
  });

  const res = await fetchJsonWithRetry<UsaSpendingRes>(
    "https://api.usaspending.gov/api/v2/search/spending_by_category/cfda/",
    { method: "POST", body, timeoutMs: 20000 }
  );

  const rows = res.results ?? [];

  for (const row of rows) {
    const aln = row.code?.trim();
    const programName = row.name?.trim();
    const amount = typeof row.amount === "number" ? row.amount : null;

    if (!aln || !programName || amount === null || !Number.isFinite(amount)) {
      errors.push({
        externalId: aln || "unknown",
        fieldPath: SOURCE_KEY,
        reason: "Missing ALN code, name, or numeric amount",
      });
      continue;
    }

    const existing = await AlnFundingHistoryModel.findOne(
      { aln, fiscalYear: FISCAL_YEAR },
      { _id: 1, primaryCategory: 1 }
    ).lean();

    if (existing && existing.primaryCategory !== "17") {
      unchangedSkipped += 1;
      continue;
    }

    const externalId = `${aln}:${FISCAL_YEAR}`;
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

    if (!dryRun) {
      await AlnFundingHistoryModel.updateOne(
        { aln, fiscalYear: FISCAL_YEAR },
        {
          $set: {
            aln,
            fiscalYear: FISCAL_YEAR,
            sourceKey: SOURCE_KEY,
            primaryCategory: "17",
            programName,
            obligatedAmountUsd: Math.round(amount * 100) / 100,
            lastVerifiedAt: new Date(),
          },
        },
        { upsert: true }
      );
    }

    if (existing) {
      updatedCount += 1;
    } else {
      insertedCount += 1;
    }
  }

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status: errors.length > 0 && insertedCount + updatedCount === 0 && unchangedSkipped === 0 ? "failed" : "completed",
    fetchedCount: rows.length,
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
