import { SourceRegistryModel } from "@/models/SourceRegistry";
import {
  acquireSourceLock,
  finalizeSourceRun,
} from "@/services/ingestion/lib/ingestion-lock";
import type { SyncSourceResult } from "@/types/ingestion";

export type BatchNumber = 1 | 2 | 3 | 4;

export interface CategorySourceDefinition {
  batch: BatchNumber;
  sourceKey: string;
  sourceName: string;
  department: string;
  sourceType: "api" | "download";
  endpointOrUrl: string;
  updateFrequency: string;
  authRequirement?: "none" | "free_api_key";
  runner: (dryRun: boolean) => Promise<SyncSourceResult>;
}

async function upsertRegistryMeta(
  category: string,
  src: CategorySourceDefinition,
  dryRun: boolean
) {
  if (dryRun) return;
  await SourceRegistryModel.updateOne(
    { sourceKey: src.sourceKey },
    {
      $set: {
        sourceName: src.sourceName,
        department: src.department,
        sourceType: src.sourceType,
        cost: "free",
        geographicCoverage: "US (Federal)",
        authRequirement: src.authRequirement ?? "none",
        scrapingAllowed: true,
        usageRestrictions: "Official free public REST API or CC0 extract",
        endpointOrUrl: src.endpointOrUrl,
        updateFrequency: src.updateFrequency,
        dataQualityStatus: "verified",
      },
      $addToSet: {
        categoriesCovered: category,
      },
    },
    { upsert: true }
  );
}

export async function runCategorySync(
  category: string,
  sources: CategorySourceDefinition[],
  options: {
    dryRun?: boolean;
    sourceFilter?: string;
    batchFilter?: BatchNumber;
  }
): Promise<SyncSourceResult[]> {
  const dryRun = options.dryRun ?? false;
  let targets = sources;

  if (options.sourceFilter) {
    targets = targets.filter((s) => s.sourceKey === options.sourceFilter);
    if (targets.length === 0) {
      throw new Error(
        `Unknown source "${options.sourceFilter}" for Category ${category}. Valid: ${sources.map((s) => s.sourceKey).join(", ")}`
      );
    }
  } else if (options.batchFilter) {
    targets = targets.filter((s) => s.batch === options.batchFilter);
  }

  const results: SyncSourceResult[] = [];
  for (const src of targets) {
    await upsertRegistryMeta(category, src, dryRun);
    const { acquired, runId } = await acquireSourceLock({
      sourceKey: src.sourceKey,
      category,
      dryRun,
    });

    if (!acquired) {
      results.push({
        sourceKey: src.sourceKey,
        dryRun,
        status: "skipped_locked",
        fetchedCount: 0,
        unchangedSkipped: 0,
        insertedCount: 0,
        updatedCount: 0,
        needsReviewCount: 0,
        quarantinedCount: 0,
        errors: [
          {
            externalId: "lock",
            fieldPath: "sourceKey",
            reason: "Concurrent sync locked",
          },
        ],
        durationMs: 0,
      });
      continue;
    }

    try {
      const outcome = await src.runner(dryRun);
      console.log(
        `[sync:cat-${category}] ${src.sourceKey}: status=${outcome.status} fetched=${outcome.fetchedCount} skipped=${outcome.unchangedSkipped} ins=${outcome.insertedCount} upd=${outcome.updatedCount} quar=${outcome.quarantinedCount} (${outcome.durationMs}ms)`
      );
      await finalizeSourceRun({ runId, result: outcome });
      if (!dryRun) {
        await SourceRegistryModel.updateOne(
          { sourceKey: src.sourceKey },
          { $set: { lastSuccessfulSyncAt: new Date() } }
        );
      }
      results.push(outcome);
    } catch (error) {
      const failedResult: SyncSourceResult = {
        sourceKey: src.sourceKey,
        dryRun,
        status: "failed",
        fetchedCount: 0,
        unchangedSkipped: 0,
        insertedCount: 0,
        updatedCount: 0,
        needsReviewCount: 0,
        quarantinedCount: 1,
        errors: [
          {
            externalId: src.sourceKey,
            fieldPath: "runner",
            reason: error instanceof Error ? error.message : "Adapter error",
          },
        ],
        durationMs: 0,
      };
      await finalizeSourceRun({ runId, result: failedResult });
      results.push(failedResult);
    }
  }

  return results;
}
