import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { AlnFundingHistoryModel } from "@/models/AlnFundingHistory";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "usaspending_cat12";
const FISCAL_YEAR = 2026;

// Clean Category 12 ALNs not owned by Cat 01-11 and preserving 17.235 (Cat 15 SCSEP) & 17.801/17.805/84.126 (Cat 16):
// Excludes Cat 08's 17.207, 17.245, 17.258, 17.259, 17.261, 17.264, 17.268, 17.270, 17.274, 17.277, 17.278, 17.285, 11.032.
const CAT12_ALNS = [
  "17.225",
  "17.271",
  "17.280",
  "17.281",
  "17.290",
  "17.002",
  "17.005",
  "17.273",
  "93.566",
];

interface UsaSpendingRow {
  code?: string;
  name?: string;
  amount?: number;
}

interface UsaSpendingRes {
  results?: UsaSpendingRow[];
}

export async function syncUsaspendingCat12(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const body = JSON.stringify({
    filters: {
      program_numbers: CAT12_ALNS,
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

    if (existing && existing.primaryCategory !== "12") {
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
            primaryCategory: "12",
            programName,
            obligatedAmountUsd: amount,
            lastVerifiedAt: new Date(),
          },
        },
        { upsert: true }
      );
    }

    if (existing) updatedCount += 1;
    else insertedCount += 1;
  }

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status: errors.length > 0 && insertedCount + updatedCount === 0 ? "failed" : "completed",
    fetchedCount: rows.length,
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors: errors.slice(0, 20),
    durationMs: Date.now() - startedAt,
  };
}
