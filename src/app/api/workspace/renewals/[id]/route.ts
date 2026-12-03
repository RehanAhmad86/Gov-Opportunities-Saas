import { NextResponse, type NextRequest } from "next/server";
import {
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { requireUser } from "@/lib/auth/session";
import { RenewalUpdateSchema } from "@/lib/validation/phase4-schemas";
import {
  deleteRenewalTracker,
  updateRenewalTracker,
} from "@/services/workspace/renewals.service";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const csrfRejection = rejectCrossOriginMutation(request);
  if (csrfRejection) return csrfRejection;

  try {
    const { user } = await requireUser(request);
    const { id } = await context.params;
    const body = await request.json();
    const parsed = RenewalUpdateSchema.parse(body);

    const item = await updateRenewalTracker(user.id, id, parsed);
    return NextResponse.json({ ok: true, item });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const csrfRejection = rejectCrossOriginMutation(request);
  if (csrfRejection) return csrfRejection;

  try {
    const { user } = await requireUser(request);
    const { id } = await context.params;
    await deleteRenewalTracker(user.id, id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
