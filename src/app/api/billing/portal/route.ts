import { NextResponse, type NextRequest } from "next/server";
import {
  buildAuthRequestContext,
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { requireUser } from "@/lib/auth/session";
import { PortalActionSchema } from "@/lib/validation/billing-schemas";
import { handleBillingPortalAction } from "@/services/billing/subscription.service";

export async function POST(request: NextRequest) {
  const csrfRejection = rejectCrossOriginMutation(request);
  if (csrfRejection) return csrfRejection;

  try {
    const { user } = await requireUser(request);
    const ctx = buildAuthRequestContext(request);
    const body = await request.json();
    const parsed = PortalActionSchema.parse(body);

    const result = await handleBillingPortalAction({
      user,
      action: parsed.action,
      ipHash: ctx.ipHash,
      userAgentSummary: ctx.userAgentSummary,
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
