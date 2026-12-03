import { NextResponse, type NextRequest } from "next/server";
import {
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { requireUser } from "@/lib/auth/session";
import { ReadinessUpdateSchema } from "@/lib/validation/phase4-schemas";
import {
  deleteReadinessItem,
  updateReadinessItem,
} from "@/services/workspace/readiness.service";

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
    const parsed = ReadinessUpdateSchema.parse(body);

    const item = await updateReadinessItem(user, id, parsed);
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
    await deleteReadinessItem(user, id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
