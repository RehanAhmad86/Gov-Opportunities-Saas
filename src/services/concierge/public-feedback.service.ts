import { Types } from "mongoose";
import { checkRateLimit } from "@/lib/auth/csrf-and-ratelimit";
import { AuthError } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongodb";
import type { PublicFeedbackInput } from "@/lib/validation/phase6-schemas";
import {
  PublicFeedbackModel,
  type FeedbackStatus,
} from "@/models/PublicFeedback";
import {
  buildBrandedEmailHtml,
  getSupportInboxEmail,
  sendTransactionalEmail,
} from "@/services/notifications/email-provider";
import type { PublicFeedbackDTO } from "@/types/workspace";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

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

  const referenceId = String(created._id);
  const supportInbox = getSupportInboxEmail();
  const stateLabel = params.input.stateCode || "All / Federal";
  const safeName = escapeHtml(params.input.name);
  const safeEmail = escapeHtml(params.input.email);
  const safeState = escapeHtml(stateLabel);
  const safeMessage = escapeHtml(params.input.message).replace(/\n/g, "<br />");

  await sendTransactionalEmail({
    to: supportInbox,
    replyTo: params.input.email,
    subject: `[GrabGrant Contact] ${params.input.topic} — ${params.input.name}`,
    text: [
      "New GrabGrant Contact & Data Correction Message",
      `Reference ID: ${referenceId}`,
      `From: ${params.input.name} <${params.input.email}>`,
      `Topic: ${params.input.topic}`,
      `State / DC: ${stateLabel}`,
      "",
      "Message:",
      params.input.message,
    ].join("\n"),
    html: buildBrandedEmailHtml({
      eyebrow: "Contact & Data Correction",
      heading: params.input.topic,
      bodyHtml: `<table style="width:100%;border-collapse:collapse;margin-bottom:16px;font-size:13px;">
        <tr><td style="padding:4px 0;color:#6e5a49;width:120px;">Reference ID:</td><td style="padding:4px 0;font-family:monospace;color:#1f140e;">${referenceId}</td></tr>
        <tr><td style="padding:4px 0;color:#6e5a49;">Sender:</td><td style="padding:4px 0;font-weight:600;color:#1f140e;">${safeName} &lt;${safeEmail}&gt;</td></tr>
        <tr><td style="padding:4px 0;color:#6e5a49;">State / Scope:</td><td style="padding:4px 0;color:#1f140e;">${safeState}</td></tr>
      </table>
      <div style="border-radius:12px;border:1px solid #efe5d7;background:#faf6f0;padding:14px 16px;color:#1f140e;">
        ${safeMessage}
      </div>`,
      footerHtml: `Reply directly to this email to respond to ${safeName} (${safeEmail}).`,
    }),
  });

  return { id: referenceId, ignoredAsSpam: false };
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
