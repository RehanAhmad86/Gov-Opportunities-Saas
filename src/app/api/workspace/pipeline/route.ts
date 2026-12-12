import { NextResponse, type NextRequest } from "next/server";
import { getUserEntitlementSummary } from "@/lib/auth/entitlements";
import {
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { requireUser } from "@/lib/auth/session";
import { CreatePipelineItemSchema } from "@/lib/validation/phase4-schemas";
import {
  createPipelineItem,
  listPipelineItems,
} from "@/services/workspace/pipeline.service";

export async function GET(request: NextRequest) {
  try {
    const { user } = await requireUser(request);
    const { entitlements } = getUserEntitlementSummary(user);
    const items = await listPipelineItems(
      user.id,
      entitlements.appealNavigatorEnabled
    );

    return NextResponse.json(
      {
        ok: true,
        items,
        limit: entitlements.savedPipelineMax,
        appealNavigatorEnabled: entitlements.appealNavigatorEnabled,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleAuthRouteError(error);
  }
}

export async function POST(request: NextRequest) {
  const csrfRejection = rejectCrossOriginMutation(request);
  if (csrfRejection) return csrfRejection;

  try {
    const { user } = await requireUser(request);
    const { entitlements } = getUserEntitlementSummary(user);
    const body = await request.json();
    const parsed = CreatePipelineItemSchema.parse(body);

    const item = await createPipelineItem(
      user,
      parsed,
      entitlements.appealNavigatorEnabled
    );
    return NextResponse.json({ ok: true, item }, { status: 201 });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
