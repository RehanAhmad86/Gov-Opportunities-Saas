import { Types } from "mongoose";
import { assertQuotaAllowance } from "@/lib/auth/entitlements";
import { AuthError } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongodb";
import type {
  RenewalCreateInput,
  RenewalUpdateInput,
} from "@/lib/validation/phase4-schemas";
import { RenewalTrackerModel } from "@/models/RenewalTracker";
import { UserModel } from "@/models/User";
import type { AuthUserDTO } from "@/types/auth";
import type { RenewalTrackerDTO } from "@/types/workspace";

function serializeRenewal(doc: Record<string, unknown>): RenewalTrackerDTO {
  return {
    id: String(doc._id),
    programTitle: String(doc.programTitle ?? ""),
    primaryCategory: String(doc.primaryCategory ?? "01"),
    pipelineItemId: doc.pipelineItemId ? String(doc.pipelineItemId) : null,
    isSamUei: Boolean(doc.isSamUei),
    awardedDate: doc.awardedDate
      ? new Date(String(doc.awardedDate)).toISOString()
      : null,
    nextRenewalDate: new Date(String(doc.nextRenewalDate)).toISOString(),
    renewalCycleMonths: Number(doc.renewalCycleMonths ?? 6),
    officialPortalUrl: String(doc.officialPortalUrl ?? ""),
    status:
      (doc.status as "active" | "completed" | "lapsed") ?? "active",
    notes: String(doc.notes ?? ""),
  };
}

async function syncActiveRenewalsCount(userId: string): Promise<void> {
  const count = await RenewalTrackerModel.countDocuments({
    userId,
    status: "active",
  });
  await UserModel.updateOne(
    { _id: userId },
    { $set: { "usage.activeRenewalsCount": count } }
  );
}

export async function listRenewalTrackers(
  userId: string
): Promise<RenewalTrackerDTO[]> {
  await connectToDatabase();
  const docs = await RenewalTrackerModel.find({ userId })
    .sort({ nextRenewalDate: 1 })
    .lean();
  return (docs as Array<Record<string, unknown>>).map(serializeRenewal);
}

export async function createRenewalTracker(
  user: AuthUserDTO,
  input: RenewalCreateInput
): Promise<RenewalTrackerDTO> {
  await connectToDatabase();
  assertQuotaAllowance(user, "renewal", 1);

  const nextRenewalDate = new Date(input.nextRenewalDate);
  if (Number.isNaN(nextRenewalDate.getTime())) {
    throw new AuthError("Invalid nextRenewalDate.", 400);
  }
  const awardedDate = input.awardedDate ? new Date(input.awardedDate) : null;
  if (awardedDate && Number.isNaN(awardedDate.getTime())) {
    throw new AuthError("Invalid awardedDate.", 400);
  }

  let pipelineId: Types.ObjectId | null = null;
  if (input.pipelineItemId) {
    if (!Types.ObjectId.isValid(input.pipelineItemId)) {
      throw new AuthError("Invalid pipelineItemId.", 400);
    }
    pipelineId = new Types.ObjectId(input.pipelineItemId);
  }

  const created = await RenewalTrackerModel.create({
    userId: user.id,
    programTitle: input.programTitle,
    primaryCategory: input.primaryCategory,
    pipelineItemId: pipelineId,
    isSamUei: input.isSamUei,
    awardedDate,
    nextRenewalDate,
    renewalCycleMonths: input.renewalCycleMonths,
    officialPortalUrl: input.officialPortalUrl,
    notes: input.notes,
    status: "active",
  });

  await syncActiveRenewalsCount(user.id);
  return serializeRenewal(
    created.toObject() as unknown as Record<string, unknown>
  );
}

export async function updateRenewalTracker(
  userId: string,
  renewalId: string,
  patch: RenewalUpdateInput
): Promise<RenewalTrackerDTO> {
  if (!Types.ObjectId.isValid(renewalId)) {
    throw new AuthError("Invalid renewal tracker id.", 400);
  }
  await connectToDatabase();

  const doc = await RenewalTrackerModel.findOne({ _id: renewalId, userId });
  if (!doc) {
    throw new AuthError("Renewal tracker not found.", 404);
  }

  if (patch.status) doc.status = patch.status;
  if (patch.nextRenewalDate) {
    const d = new Date(patch.nextRenewalDate);
    if (Number.isNaN(d.getTime())) {
      throw new AuthError("Invalid nextRenewalDate.", 400);
    }
    doc.nextRenewalDate = d;
  }
  if (patch.renewalCycleMonths) doc.renewalCycleMonths = patch.renewalCycleMonths;
  if (patch.notes !== undefined) doc.notes = patch.notes;

  await doc.save();
  await syncActiveRenewalsCount(userId);
  return serializeRenewal(doc.toObject() as unknown as Record<string, unknown>);
}

export async function deleteRenewalTracker(
  userId: string,
  renewalId: string
): Promise<void> {
  if (!Types.ObjectId.isValid(renewalId)) {
    throw new AuthError("Invalid renewal tracker id.", 400);
  }
  await connectToDatabase();

  const deleted = await RenewalTrackerModel.findOneAndDelete({
    _id: renewalId,
    userId,
  }).lean();
  if (!deleted) {
    throw new AuthError("Renewal tracker not found.", 404);
  }
  await syncActiveRenewalsCount(userId);
}
