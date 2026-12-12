import { NextResponse, type NextRequest } from "next/server";
import {
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { requireAdmin } from "@/lib/auth/session";
import { UpdateFeedbackStatusSchema } from "@/lib/validation/phase6-schemas";
import {
  listAdminPublicFeedback,
  updateAdminFeedbackStatus,
} from "@/services/concierge/public-feedback.service";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const feedback = await listAdminPublicFeedback(60);
    return NextResponse.json({ ok: true, feedback });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}

export async function PATCH(request: NextRequest) {
  const originRejection = rejectCrossOriginMutation(request);
  if (originRejection) return originRejection;

  try {
    const { user: adminUser } = await requireAdmin(request);
    const body = (await request.json()) as unknown;
    const parsed = UpdateFeedbackStatusSchema.parse(body);

    const updated = await updateAdminFeedbackStatus({
      adminUserId: adminUser.id,
      id: parsed.id,
      status: parsed.status,
    });

    return NextResponse.json({ ok: true, feedback: updated });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
