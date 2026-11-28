import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { AspeFplResponseSchema } from "@/lib/validation/validate-listing";
import { FplGuidelineModel } from "@/models/FplGuideline";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const TARGET_YEAR = 2026;
const STATES: Array<"us" | "ak" | "hi"> = ["us", "ak", "hi"];
const SIZES = [1, 2, 3, 4, 5, 6, 7, 8];

interface AspeApiPayload {
  data?: {
    year: number;
    state: "us" | "ak" | "hi";
    household_size: number;
    income: number;
  };
}

export async function syncAspeFpl(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let fetchedCount = 0;
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  for (const state of STATES) {
    for (const size of SIZES) {
      const externalId = `${TARGET_YEAR}:${state}:${size}`;
      const url = `https://aspe.hhs.gov/topics/poverty-economic-mobility/poverty-guidelines/api/${TARGET_YEAR}/${state}/${size}`;
      const res = await fetchJsonWithRetry<AspeApiPayload>(url, {
        delayAfterMs: 60,
      });
      fetchedCount++;

      const parsed = AspeFplResponseSchema.safeParse(res.data);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          errors.push({
            externalId,
            fieldPath: issue.path.join(".") || "data",
            reason: issue.message,
          });
        }
        continue;
      }

      const stage = await checkAndStageRawPayload({
        sourceKey: "aspe_fpl",
        externalId,
        payload: parsed.data,
        mapperVersion: MAPPER_VERSION,
        fplReferenceYear: TARGET_YEAR,
        dryRun,
      });

      if (!stage.shouldProcess) {
        unchangedSkipped++;
        continue;
      }

      const existing = await FplGuidelineModel.findOne(
        {
          year: parsed.data.year,
          state: parsed.data.state,
          householdSize: parsed.data.household_size,
        },
        { _id: 1 }
      ).lean();

      if (!dryRun) {
        await FplGuidelineModel.updateOne(
          {
            year: parsed.data.year,
            state: parsed.data.state,
            householdSize: parsed.data.household_size,
          },
          {
            $set: {
              incomeUsd: parsed.data.income,
              sourceKey: "aspe_fpl",
              lastVerifiedAt: new Date(),
            },
          },
          { upsert: true }
        );
      }

      if (existing) updatedCount++;
      else insertedCount++;
    }
  }

  return {
    sourceKey: "aspe_fpl",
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
