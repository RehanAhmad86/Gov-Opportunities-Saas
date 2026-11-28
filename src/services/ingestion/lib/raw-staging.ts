import { computeDeterministicHash } from "@/lib/validation/canonical-hash";
import { RawIngestionModel } from "@/models/RawIngestion";

export interface StageCheckParams {
  sourceKey: string;
  externalId: string;
  payload: unknown;
  mapperVersion: number;
  fplReferenceYear?: number;
  dryRun: boolean;
  expiresAt?: Date | null;
}

export async function checkAndStageRawPayload(
  params: StageCheckParams
): Promise<{ shouldProcess: boolean; sha256: string }> {
  const sha256 = computeDeterministicHash({
    payload: params.payload,
    mapperVersion: params.mapperVersion,
    fplReferenceYear: params.fplReferenceYear,
  });

  const existing = await RawIngestionModel.findOne(
    { sourceKey: params.sourceKey, externalId: params.externalId },
    { sha256: 1 }
  ).lean();

  if (existing && existing.sha256 === sha256) {
    return { shouldProcess: false, sha256 };
  }

  if (!params.dryRun) {
    await RawIngestionModel.updateOne(
      { sourceKey: params.sourceKey, externalId: params.externalId },
      {
        $set: {
          sha256,
          mapperVersion: params.mapperVersion,
          fplReferenceYear: params.fplReferenceYear,
          fetchedAt: new Date(),
          rawPayload: params.payload,
          expiresAt: params.expiresAt ?? null,
        },
      },
      { upsert: true }
    );
  }

  return { shouldProcess: true, sha256 };
}
