import { NextResponse, type NextRequest } from "next/server";
import {
  buildAuthRequestContext,
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { requireUser, AuthError } from "@/lib/auth/session";
import { CheckoutRequestSchema } from "@/lib/validation/billing-schemas";
import { isSelfServeBillingEnabled } from "@/services/billing/billing-provider";
import { startCheckoutOrActivatePlan } from "@/services/billing/subscription.service";

export async function POST(request: NextRequest) {
  const csrfRejection = rejectCrossOriginMutation(request);
  if (csrfRejection) return csrfRejection;

  try {
    if (!isSelfServeBillingEnabled()) {
      throw new AuthError(
        "Paid memberships are launching soon. Online checkout is disabled.",
        503
      );
    }

    const { user } = await requireUser(request);
    const ctx = buildAuthRequestContext(request);
    const body = await request.json();
    const parsed = CheckoutRequestSchema.parse(body);

    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL?.trim() ||
      ctx.originUrl ||
      "http://localhost:3000";

    const result = await startCheckoutOrActivatePlan({
      user,
      planTier: parsed.planTier,
      billingInterval: parsed.billingInterval,
      baseUrl,
      ipHash: ctx.ipHash,
      userAgentSummary: ctx.userAgentSummary,
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
