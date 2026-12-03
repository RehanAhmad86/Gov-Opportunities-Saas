import { NextResponse, type NextRequest } from "next/server";
import { getUserEntitlementSummary } from "@/lib/auth/entitlements";
import {
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { requireUser } from "@/lib/auth/session";
import { UpdatePipelineItemSchema } from "@/lib/validation/phase4-schemas";
import {
  deletePipelineItem,
  updatePipelineItem,
} from "@/services/workspace/pipeline.service";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const csrfRejection = rejectCrossOriginMutation(request);
  if (csrfRejection) return csrfRejection;

  try {
    const { user } = await requireUser(request);
    const { entitlements } = getUserEntitlementSummary(user);
    const { id } = await context.params;
    const body = await request.json();
    const parsed = UpdatePipelineItemSchema.parse(body);

    const item = await updatePipelineItem(
      user.id,
      id,
      parsed,
      entitlements.appealNavigatorEnabled
    );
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
    await deletePipelineItem(user.id, id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
