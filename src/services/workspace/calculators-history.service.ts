import { Types } from "mongoose";
import { assertQuotaAllowance } from "@/lib/auth/entitlements";
import { AuthError } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongodb";
import type { SaveCalculationInput } from "@/lib/validation/phase4-schemas";
import { SavedCalculationModel, type SavedToolId } from "@/models/SavedCalculation";
import { UserModel } from "@/models/User";
import type { AuthUserDTO } from "@/types/auth";
import type { SavedCalculationDTO } from "@/types/workspace";

function serializeCalculation(
  doc: Record<string, unknown>
): SavedCalculationDTO {
  return {
    id: String(doc._id),
    toolId: doc.toolId as SavedToolId,
    ruleYear: Number(doc.ruleYear ?? 2026),
    stateCode: String(doc.stateCode ?? ""),
    label: String(doc.label ?? ""),
    headlineVerdict: String(doc.headlineVerdict ?? ""),
    estimatedValueUsd:
      typeof doc.estimatedValueUsd === "number" ? doc.estimatedValueUsd : null,
    inputsSnapshot: (doc.inputsSnapshot as Record<string, unknown>) ?? {},
    resultSummary: (doc.resultSummary as Record<string, unknown>) ?? {},
    ruleUpdatedNeedsReview: Boolean(doc.ruleUpdatedNeedsReview),
    createdAt: doc.createdAt
      ? new Date(String(doc.createdAt)).toISOString()
      : new Date().toISOString(),
  };
}

async function syncCalculationCount(userId: string): Promise<void> {
  const count = await SavedCalculationModel.countDocuments({ userId });
  await UserModel.updateOne(
    { _id: userId },
    { $set: { "usage.savedCalculationsCount": count } }
  );
}

export async function listSavedCalculations(
  userId: string
): Promise<SavedCalculationDTO[]> {
  await connectToDatabase();
  const docs = await SavedCalculationModel.find({ userId })
    .sort({ createdAt: -1 })
    .lean();
  return (docs as Array<Record<string, unknown>>).map(serializeCalculation);
}

export async function saveCalculationSnapshot(
  user: AuthUserDTO,
  input: SaveCalculationInput
): Promise<SavedCalculationDTO> {
  await connectToDatabase();
  assertQuotaAllowance(user, "calculation", 1);

  const created = await SavedCalculationModel.create({
    userId: user.id,
    toolId: input.toolId,
    ruleYear: input.ruleYear,
    schemaVersion: 1,
    stateCode: input.stateCode,
    label: input.label,
    headlineVerdict: input.headlineVerdict,
    estimatedValueUsd: input.estimatedValueUsd,
    inputsSnapshot: input.inputsSnapshot,
    resultSummary: input.resultSummary,
  });

  await syncCalculationCount(user.id);
  return serializeCalculation(
    created.toObject() as unknown as Record<string, unknown>
  );
}

export async function deleteSavedCalculation(
  userId: string,
  calcId: string
): Promise<void> {
  if (!Types.ObjectId.isValid(calcId)) {
    throw new AuthError("Invalid calculation id.", 400);
  }
  await connectToDatabase();

  const deleted = await SavedCalculationModel.findOneAndDelete({
    _id: calcId,
    userId,
  }).lean();
  if (!deleted) {
    throw new AuthError("Saved calculation not found.", 404);
  }

  await syncCalculationCount(userId);
}
