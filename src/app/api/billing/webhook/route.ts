import { NextResponse, type NextRequest } from "next/server";
import { handleAuthRouteError } from "@/lib/auth/route-helpers";
import { getBillingProvider } from "@/services/billing/billing-provider";
import { processNormalizedBillingWebhook } from "@/services/billing/subscription.service";

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const signature =
      request.headers.get("stripe-signature") ||
      request.headers.get("paddle-signature");

    const provider = getBillingProvider();
    const event = await provider.verifyAndParseWebhook(rawBody, signature);
    const result = await processNormalizedBillingWebhook(event);

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
