import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { AlnFundingHistoryModel } from "@/models/AlnFundingHistory";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "usaspending_cat11";
const FISCAL_YEAR = 2026;

// Dedicated Cat. 11 Nonprofit, Security (NSGP), AmeriCorps VISTA/Seniors, CDBG/Capacity, NEH & IMLS ALNs
// (14.231, 14.267 owned by Cat 02; 45.024, 94.006 owned by Cat 07; 93.569 owned by Cat 01)
const CAT11_ALNS = [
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
];

interface UsaSpendingRow {
  code?: string;
  name?: string;
  amount?: number;
}

interface UsaSpendingRes {
  results?: UsaSpendingRow[];
}

export async function syncUsaspendingCat11(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const body = JSON.stringify({
    filters: {
      program_numbers: CAT11_ALNS,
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

    if (existing && existing.primaryCategory !== "11") {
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
            primaryCategory: "11",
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
