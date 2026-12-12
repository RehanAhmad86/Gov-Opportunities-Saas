import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { AlnFundingHistoryModel } from "@/models/AlnFundingHistory";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "usaspending_cat16";
const FISCAL_YEAR = 2026;

// Unowned Category 16 VA, RSA/VR, ACL Independent Living/AT, DOL VETS (17.801) & SSDI (96.001) ALNs
// (Excludes 17.805 HVRP owned by Cat 12; 96.002/004/006 owned by Cat 15)
const CAT16_ALNS = [
  "64.009",
  "64.018",
  "64.022",
  "64.024",
  "64.033",
  "64.041",
  "64.048",
  "64.054",
  "64.055",
  "64.101",
  "64.104",
  "64.109",
  "64.114",
  "64.115",
  "64.116",
  "64.120",
  "64.127",
  "64.128",
  "64.130",
  "84.126",
  "84.132",
  "84.161",
  "84.169",
  "84.177",
  "93.369",
  "93.433",
  "93.464",
  "93.630",
  "93.632",
  "17.801",
  "96.001",
];

interface UsaSpendingRow {
  code?: string;
  name?: string;
  amount?: number;
}

interface UsaSpendingRes {
  results?: UsaSpendingRow[];
}

export async function syncUsaspendingCat16(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const body = JSON.stringify({
    filters: {
      program_numbers: CAT16_ALNS,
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

    if (existing && existing.primaryCategory !== "16") {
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
            primaryCategory: "16",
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
