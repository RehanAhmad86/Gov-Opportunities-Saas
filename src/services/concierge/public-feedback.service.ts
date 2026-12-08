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
  const safeTopic = escapeHtml(params.input.topic);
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
    html: `<div style="margin:0;padding:24px;background-color:#faf6f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1f140e;">
  <div style="max-width:580px;margin:0 auto;background:#ffffff;border:1px solid #e4d8c8;border-radius:16px;overflow:hidden;">
    <div style="background:#231710;padding:18px 24px;color:#fbf7f2;">
      <p style="margin:0;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#e7ba8c;font-weight:600;">GrabGrant Contact Form</p>
      <h1 style="margin:4px 0 0;font-size:18px;font-weight:600;">${safeTopic}</h1>
    </div>
    <div style="padding:22px 24px;font-size:14px;line-height:1.6;color:#3f2d22;">
      <table style="width:100%;border-collapse:collapse;margin-bottom:16px;font-size:13px;">
        <tr><td style="padding:4px 0;color:#6e5a49;width:120px;">Reference ID:</td><td style="padding:4px 0;font-family:monospace;color:#1f140e;">${referenceId}</td></tr>
        <tr><td style="padding:4px 0;color:#6e5a49;">Sender:</td><td style="padding:4px 0;font-weight:600;color:#1f140e;">${safeName} &lt;${safeEmail}&gt;</td></tr>
        <tr><td style="padding:4px 0;color:#6e5a49;">State / Scope:</td><td style="padding:4px 0;color:#1f140e;">${safeState}</td></tr>
      </table>
      <div style="border-radius:12px;border:1px solid #efe5d7;background:#faf6f0;padding:14px 16px;color:#1f140e;">
        ${safeMessage}
      </div>
    </div>
  </div>
</div>`,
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
