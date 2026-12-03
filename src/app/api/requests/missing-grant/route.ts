import { NextResponse, type NextRequest } from "next/server";
import {
  getUserEntitlementSummary,
  refreshUsageWindowIfExpired,
} from "@/lib/auth/entitlements";
import {
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { getCurrentUser, requireUser } from "@/lib/auth/session";
import { CreateMissingGrantRequestSchema } from "@/lib/validation/phase6-schemas";
import {
  createMemberMissingGrantRequest,
  listMemberMissingGrantRequests,
} from "@/services/concierge/missing-grant-request.service";

export async function GET(request: NextRequest) {
  try {
    const { user: initial } = await requireUser(request);
    await refreshUsageWindowIfExpired(initial.id);
    const refreshed = (await getCurrentUser(request))?.user ?? initial;
    const { entitlements } = getUserEntitlementSummary(refreshed);
    const requests = await listMemberMissingGrantRequests(refreshed.id);

    return NextResponse.json({
      ok: true,
      quota: {
        used: refreshed.usage.conciergeRequestsUsedThisWindow,
        limit: entitlements.conciergeRequestsPerMonth,
        windowEndsAt: refreshed.usage.windowEndsAt,
      },
      requests,
    });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}

export async function POST(request: NextRequest) {
  const originRejection = rejectCrossOriginMutation(request);
  if (originRejection) return originRejection;

  try {
    const { user } = await requireUser(request);
    const body = (await request.json()) as unknown;
    const parsed = CreateMissingGrantRequestSchema.parse(body);

    const created = await createMemberMissingGrantRequest({
      initialUser: user,
      input: parsed,
    });

    return NextResponse.json({ ok: true, request: created }, { status: 201 });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
