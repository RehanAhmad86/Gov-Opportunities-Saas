import { NextResponse, type NextRequest } from "next/server";
import { getUserEntitlementSummary } from "@/lib/auth/entitlements";
import {
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { requireUser } from "@/lib/auth/session";
import { ImportCuratedOptionSchema } from "@/lib/validation/phase6-schemas";
import { importCuratedOptionToPipeline } from "@/services/concierge/missing-grant-request.service";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originRejection = rejectCrossOriginMutation(request);
  if (originRejection) return originRejection;

  try {
    const { user } = await requireUser(request);
    const { id } = await context.params;
    const body = (await request.json()) as unknown;
    const parsed = ImportCuratedOptionSchema.parse(body);
    const { entitlements } = getUserEntitlementSummary(user);

    const pipelineItem = await importCuratedOptionToPipeline({
      user,
      requestId: id,
      optionId: parsed.optionId,
      priority: parsed.priority,
      appealNavigatorEnabled: entitlements.appealNavigatorEnabled,
    });

    return NextResponse.json({ ok: true, pipelineItem }, { status: 201 });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
