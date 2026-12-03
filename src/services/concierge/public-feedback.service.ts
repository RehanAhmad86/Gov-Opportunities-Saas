import { Types } from "mongoose";
import { checkRateLimit } from "@/lib/auth/csrf-and-ratelimit";
import { AuthError } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongodb";
import type { PublicFeedbackInput } from "@/lib/validation/phase6-schemas";
import {
  PublicFeedbackModel,
  type FeedbackStatus,
} from "@/models/PublicFeedback";
import type { PublicFeedbackDTO } from "@/types/workspace";

export async function submitPublicFeedback(params: {
  input: PublicFeedbackInput;
  userId?: string | null;
  ipHash: string;
}): Promise<{ id: string; ignoredAsSpam: boolean }> {
  // Honeypot field tripped -> silently accept without storing automated spam
  if (params.input.companyWebsite.trim().length > 0) {
    return { id: "ignored", ignoredAsSpam: true };
  }

  await connectToDatabase();

  const rl = await checkRateLimit({
    key: `public_feedback:${params.ipHash}`,
    maxAttempts: 6,
    windowMs: 60 * 60 * 1000,
  });
  if (!rl.allowed) {
    throw new AuthError(
      `Too many messages submitted from your network. Try again in ${rl.retryAfterSeconds}s.`,
      429
    );
  }

  const created = await PublicFeedbackModel.create({
    name: params.input.name,
    email: params.input.email,
    topic: params.input.topic,
    stateCode: params.input.stateCode,
    message: params.input.message,
    userId: params.userId ? new Types.ObjectId(params.userId) : null,
    ipHash: params.ipHash,
    status: "new",
  });

  return { id: String(created._id), ignoredAsSpam: false };
}

export async function listAdminPublicFeedback(
  limit = 60
): Promise<PublicFeedbackDTO[]> {
  await connectToDatabase();
  const docs = await PublicFeedbackModel.find({})
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  return docs.map((d) => ({
    id: String(d._id),
    name: d.name,
    email: d.email,
    topic: d.topic,
    stateCode: d.stateCode || "",
    message: d.message,
    status: d.status,
    createdAt: new Date(d.createdAt).toISOString(),
  }));
}

export async function updateAdminFeedbackStatus(params: {
  adminUserId: string;
  id: string;
  status: FeedbackStatus;
}): Promise<PublicFeedbackDTO> {
  if (!Types.ObjectId.isValid(params.id)) {
    throw new AuthError("Invalid feedback id.", 400);
  }
  await connectToDatabase();

  const updated = await PublicFeedbackModel.findOneAndUpdate(
    { _id: params.id },
    {
      $set: {
        status: params.status,
        reviewedByAdminId: new Types.ObjectId(params.adminUserId),
      },
    },
    { returnDocument: "after" }
  ).lean();

  if (!updated) {
    throw new AuthError("Feedback record not found.", 404);
  }

  return {
    id: String(updated._id),
    name: updated.name,
    email: updated.email,
    topic: updated.topic,
    stateCode: updated.stateCode || "",
    message: updated.message,
    status: updated.status,
    createdAt: new Date(updated.createdAt).toISOString(),
  };
}
