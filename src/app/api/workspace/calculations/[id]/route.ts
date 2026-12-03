import { NextResponse, type NextRequest } from "next/server";
import {
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { requireUser } from "@/lib/auth/session";
import { deleteSavedCalculation } from "@/services/workspace/calculators-history.service";

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const csrfRejection = rejectCrossOriginMutation(request);
  if (csrfRejection) return csrfRejection;

  try {
    const { user } = await requireUser(request);
    const { id } = await context.params;
    await deleteSavedCalculation(user.id, id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
