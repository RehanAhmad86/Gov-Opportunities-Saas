import { timingSafeEqual } from "node:crypto";
import { Types } from "mongoose";
import { NextResponse, type NextRequest } from "next/server";
import {
  buildAuthRequestContext,
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { AuthError, requireAdmin } from "@/lib/auth/session";
import { AdminAssignPlanSchema } from "@/lib/validation/billing-schemas";
import { applyPlanAssignment } from "@/services/billing/subscription.service";

function hasValidAdminSecret(request: NextRequest): boolean {
  const expected = process.env.INGESTION_ADMIN_SECRET?.trim();
  const provided = request.headers.get("x-admin-secret")?.trim();
  if (!expected || !provided || expected.length !== provided.length) {
    return false;
  }
  return timingSafeEqual(
    Buffer.from(expected, "utf8"),
    Buffer.from(provided, "utf8")
  );
}

export async function POST(request: NextRequest) {
  try {
    let actorAdminId: string | undefined;

    if (!hasValidAdminSecret(request)) {
      const csrfRejection = rejectCrossOriginMutation(request);
      if (csrfRejection) return csrfRejection;
      const { user } = await requireAdmin(request);
      actorAdminId = user.id;
    }

    const ctx = buildAuthRequestContext(request);
    const body = await request.json();
    const parsed = AdminAssignPlanSchema.parse(body);

    if (!Types.ObjectId.isValid(parsed.userId)) {
      throw new AuthError("Invalid target userId format.", 400);
    }

    const result = await applyPlanAssignment({
      userId: parsed.userId,
      planTier: parsed.planTier,
      billingInterval: parsed.billingInterval,
      durationDays: parsed.durationDays,
      provider: "manual",
      actorAdminId,
      ipHash: ctx.ipHash,
      userAgentSummary: ctx.userAgentSummary,
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
