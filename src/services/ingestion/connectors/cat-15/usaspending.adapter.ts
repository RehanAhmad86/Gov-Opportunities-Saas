import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { AlnFundingHistoryModel } from "@/models/AlnFundingHistory";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "usaspending_cat15";
const FISCAL_YEAR = 2026;

// Unowned Category 15 ACL, USDA FNS (SFMNP/CSFP), DOL SCSEP & SSA ALNs
// (Excludes 93.779 owned by Cat 03; 94.011/94.016 owned by Cat 11; 96.001 SSDI reserved for Cat 16)
const CAT15_ALNS = [
  "93.044",
  "93.045",
  "93.046",
  "93.047",
  "93.048",
  "93.052",
  "93.053",
  "93.071",
  "93.072",
  "10.576",
  "10.565",
  "17.235",
  "96.002",
  "96.004",
  "96.006",
];

interface UsaSpendingRow {
  code?: string;
  name?: string;
  amount?: number;
}

interface UsaSpendingRes {
  results?: UsaSpendingRow[];
}

export async function syncUsaspendingCat15(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const body = JSON.stringify({
    filters: {
      program_numbers: CAT15_ALNS,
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

    if (existing && existing.primaryCategory !== "15") {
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
            primaryCategory: "15",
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
