import type { BillingInterval } from "@/config/billing/plan-entitlements";
import { AuthError } from "@/lib/auth/session";
import type { PlanTier } from "@/models/User";
import type { AuthUserDTO } from "@/types/auth";

export type BillingProviderKind = "manual" | "stripe" | "paddle";

export interface CheckoutSessionOutput {
  mode: "manual_activated" | "redirect";
  provider: BillingProviderKind;
  redirectUrl?: string;
}

export interface NormalizedWebhookEvent {
  provider: BillingProviderKind;
  providerEventId: string;
  eventType: string;
  userId?: string;
  externalCustomerId?: string;
  externalSubscriptionId?: string;
  planTier?: PlanTier;
  billingInterval?: BillingInterval;
  status?: "active" | "trialing" | "past_due" | "canceled" | "expired";
  currentPeriodStart?: Date;
  currentPeriodEnd?: Date;
  cancelAtPeriodEnd?: boolean;
  payloadSummary?: Record<string, unknown>;
}

export interface BillingProvider {
  kind: BillingProviderKind;
  createCheckoutSession(params: {
    user: AuthUserDTO;
    planTier: Exclude<PlanTier, "free">;
    billingInterval: BillingInterval;
    successUrl: string;
    cancelUrl: string;
  }): Promise<CheckoutSessionOutput>;
  verifyAndParseWebhook(
    rawBody: string,
    signatureHeader: string | null
  ): Promise<NormalizedWebhookEvent>;
}

export function getActiveBillingProviderKind(): BillingProviderKind {
  const configured = (process.env.BILLING_PROVIDER || "manual").toLowerCase();
  if (configured === "stripe" && process.env.STRIPE_SECRET_KEY) {
    return "stripe";
  }
  return "manual";
}

export function isManualActivationAllowed(): boolean {
  if (getActiveBillingProviderKind() !== "manual") return false;
  const flag = process.env.ENABLE_MANUAL_PLAN_ACTIVATION?.toLowerCase();
  if (flag === "false" || flag === "0") return false;
  return true;
}

class ManualBillingAdapter implements BillingProvider {
  kind: BillingProviderKind = "manual";

  async createCheckoutSession(): Promise<CheckoutSessionOutput> {
    if (!isManualActivationAllowed()) {
      throw new AuthError(
        "Self-serve plan activation is disabled while live billing is unconfigured.",
        503
      );
    }
    return { mode: "manual_activated", provider: "manual" };
  }

  async verifyAndParseWebhook(): Promise<NormalizedWebhookEvent> {
    throw new AuthError(
      "Manual billing adapter does not process external webhooks.",
      400
    );
  }
}

class StripeGatewayStubAdapter implements BillingProvider {
  kind: BillingProviderKind = "stripe";

  async createCheckoutSession(): Promise<CheckoutSessionOutput> {
    throw new AuthError(
      "Stripe gateway hook is ready—install the stripe SDK and configure Price IDs to enable live checkout.",
      501
    );
  }

  async verifyAndParseWebhook(
    _rawBody: string,
    signatureHeader: string | null
  ): Promise<NormalizedWebhookEvent> {
    if (!signatureHeader || !process.env.STRIPE_WEBHOOK_SECRET) {
      throw new AuthError("Missing payment webhook signature or secret.", 400);
    }
    throw new AuthError("Stripe webhook parser awaits live stripe SDK wiring.", 501);
  }
}

export function getBillingProvider(): BillingProvider {
  const kind = getActiveBillingProviderKind();
  if (kind === "stripe") return new StripeGatewayStubAdapter();
  return new ManualBillingAdapter();
}
