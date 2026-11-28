import { randomUUID } from "node:crypto";
import { IngestionRunModel } from "@/models/IngestionRun";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const LOCK_TTL_MS = 10 * 60 * 1000;

export async function acquireSourceLock(params: {
  sourceKey: string;
  category: string;
  dryRun: boolean;
}): Promise<{ acquired: boolean; runId: string }> {
  const runId = `${params.sourceKey}-${Date.now()}-${randomUUID().slice(0, 8)}`;

  if (params.dryRun) {
    return { acquired: true, runId };
  }

  const now = new Date();
  await IngestionRunModel.updateMany(
    {
      sourceKey: params.sourceKey,
      status: "running",
      lockExpiresAt: { $lt: now },
    },
    {
      $set: {
        status: "failed",
        finishedAt: now,
      },
      $push: {
        quarantineErrors: {
          externalId: "lock",
          fieldPath: "lockExpiresAt",
          reason: "Stale lock automatically released after TTL expiration",
        },
      },
    }
  );

  try {
    await IngestionRunModel.create({
      runId,
      sourceKey: params.sourceKey,
      category: params.category,
      dryRun: false,
      status: "running",
      lockExpiresAt: new Date(Date.now() + LOCK_TTL_MS),
      startedAt: now,
    });
    return { acquired: true, runId };
  } catch (error) {
    const isDuplicateLock =
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code: number }).code === 11000;

    if (isDuplicateLock) {
      return { acquired: false, runId };
    }
    throw error;
  }
}

export async function finalizeSourceRun(params: {
  runId: string;
  result: SyncSourceResult;
  errors?: QuarantineError[];
}): Promise<void> {
  if (params.result.dryRun) return;

  await IngestionRunModel.updateOne(
    { runId: params.runId },
    {
      $set: {
        status: params.result.status === "failed" ? "failed" : "completed",
        finishedAt: new Date(),
        fetchedCount: params.result.fetchedCount,
        unchangedSkipped: params.result.unchangedSkipped,
        insertedCount: params.result.insertedCount,
        updatedCount: params.result.updatedCount,
        needsReviewCount: params.result.needsReviewCount,
        quarantinedCount: params.result.quarantinedCount,
        quarantineErrors: (params.errors ?? params.result.errors).slice(0, 100),
      },
    }
  );
}
