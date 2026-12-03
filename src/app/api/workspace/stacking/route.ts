import { NextResponse, type NextRequest } from "next/server";
import { getUserEntitlementSummary } from "@/lib/auth/entitlements";
import { handleAuthRouteError } from "@/lib/auth/route-helpers";
import { requireUser } from "@/lib/auth/session";
import { listSavedCalculations } from "@/services/workspace/calculators-history.service";
import { listPipelineItems } from "@/services/workspace/pipeline.service";
import { evaluateUserStackingReport } from "@/services/workspace/stacking-advisor.service";

export async function GET(request: NextRequest) {
  try {
    const { user } = await requireUser(request);
    const { entitlements } = getUserEntitlementSummary(user);
    const [calculations, pipelineItems] = await Promise.all([
      listSavedCalculations(user.id),
      listPipelineItems(user.id, entitlements.appealNavigatorEnabled),
    ]);

    const report = evaluateUserStackingReport(user, calculations, pipelineItems);
    return NextResponse.json(
      { ok: true, report },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
