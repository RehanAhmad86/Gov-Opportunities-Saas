import { NextResponse, type NextRequest } from "next/server";
import { getUserEntitlementSummary } from "@/lib/auth/entitlements";
import {
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { requireUser } from "@/lib/auth/session";
import { SaveCalculationSchema } from "@/lib/validation/phase4-schemas";
import {
  listSavedCalculations,
  saveCalculationSnapshot,
} from "@/services/workspace/calculators-history.service";

export async function GET(request: NextRequest) {
  try {
    const { user } = await requireUser(request);
    const { entitlements } = getUserEntitlementSummary(user);
    const items = await listSavedCalculations(user.id);

    return NextResponse.json(
      { ok: true, items, limit: entitlements.savedCalculationsMax },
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
    const body = await request.json();
    const parsed = SaveCalculationSchema.parse(body);

    const item = await saveCalculationSnapshot(user, parsed);
    return NextResponse.json({ ok: true, item }, { status: 201 });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
