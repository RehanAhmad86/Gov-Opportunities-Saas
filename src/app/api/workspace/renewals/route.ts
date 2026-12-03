import { NextResponse, type NextRequest } from "next/server";
import { getUserEntitlementSummary } from "@/lib/auth/entitlements";
import {
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { requireUser } from "@/lib/auth/session";
import { RenewalCreateSchema } from "@/lib/validation/phase4-schemas";
import {
  createRenewalTracker,
  listRenewalTrackers,
} from "@/services/workspace/renewals.service";

export async function GET(request: NextRequest) {
  try {
    const { user } = await requireUser(request);
    const { entitlements } = getUserEntitlementSummary(user);
    const items = await listRenewalTrackers(user.id);

    return NextResponse.json(
      { ok: true, items, limit: entitlements.renewalTrackersMax },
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
    const parsed = RenewalCreateSchema.parse(body);

    const item = await createRenewalTracker(user, parsed);
    return NextResponse.json({ ok: true, item }, { status: 201 });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
