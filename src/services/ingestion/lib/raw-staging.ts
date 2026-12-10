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
  /**
   * When true, stores only a lightweight marker + SHA-256 hash instead of the full
   * raw JSON blob so high-volume catch-all feeds stay well within Atlas M0 512 MB.
   */
  compactPayload?: boolean;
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
    const storedPayload = params.compactPayload
      ? { _compacted: true, sha256 }
      : params.payload;

    await RawIngestionModel.updateOne(
      { sourceKey: params.sourceKey, externalId: params.externalId },
      {
        $set: {
          sha256,
          mapperVersion: params.mapperVersion,
          fplReferenceYear: params.fplReferenceYear,
          fetchedAt: new Date(),
          rawPayload: storedPayload,
          expiresAt: params.expiresAt ?? null,
        },
      },
      { upsert: true }
    );
  }

  return { shouldProcess: true, sha256 };
}
