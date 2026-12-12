import { NextResponse, type NextRequest } from "next/server";
import { handleAuthRouteError } from "@/lib/auth/route-helpers";
import { getBillingProvider } from "@/services/billing/billing-provider";
import { processNormalizedBillingWebhook } from "@/services/billing/subscription.service";

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const provider = getBillingProvider();
    const event = await provider.verifyAndParseWebhook(rawBody, {
      "webhook-id": request.headers.get("webhook-id"),
      "webhook-timestamp": request.headers.get("webhook-timestamp"),
      "webhook-signature": request.headers.get("webhook-signature"),
      "stripe-signature": request.headers.get("stripe-signature"),
      "paddle-signature": request.headers.get("paddle-signature"),
    });
    const result = await processNormalizedBillingWebhook(event);

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
