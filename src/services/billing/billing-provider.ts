import { createHmac, timingSafeEqual } from "node:crypto";
import type { BillingInterval } from "@/config/billing/plan-entitlements";
import { AuthError } from "@/lib/auth/session";
import type { PlanTier } from "@/models/User";
import type { AuthUserDTO } from "@/types/auth";

export type BillingProviderKind = "manual" | "stripe" | "paddle" | "polar";

export interface CheckoutSessionOutput {
  mode: "manual_activated" | "redirect";
  provider: BillingProviderKind;
  redirectUrl?: string;
}

export interface WebhookHeaderMap {
  "webhook-id"?: string | null;
  "webhook-timestamp"?: string | null;
  "webhook-signature"?: string | null;
  "stripe-signature"?: string | null;
  "paddle-signature"?: string | null;
}

export interface NormalizedWebhookEvent {
  provider: BillingProviderKind;
  providerEventId: string;
  eventType: string;
  userId?: string;
  customerEmail?: string;
  externalCustomerId?: string;
  externalSubscriptionId?: string;
  planTier?: PlanTier;
  billingInterval?: BillingInterval;
  amountCents?: number;
  currency?: string;
  status?: "active" | "trialing" | "past_due" | "canceled" | "expired";
  currentPeriodStart?: Date;
  currentPeriodEnd?: Date;
  cancelAtPeriodEnd?: boolean;
  canceledAt?: Date | null;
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
    signatureOrHeaders: string | null | WebhookHeaderMap
  ): Promise<NormalizedWebhookEvent>;
}

const POLAR_PRODUCT_ENV_KEYS: Array<{
  envKey: string;
  planTier: Exclude<PlanTier, "free">;
  billingInterval: BillingInterval;
}> = [
  {
    envKey: "POLAR_PRODUCT_ID_BASIC_MONTHLY",
    planTier: "basic",
    billingInterval: "monthly",
  },
  {
    envKey: "POLAR_PRODUCT_ID_BASIC_ANNUAL",
    planTier: "basic",
    billingInterval: "annual",
  },
  {
    envKey: "POLAR_PRODUCT_ID_PROFESSIONAL_MONTHLY",
    planTier: "professional",
    billingInterval: "monthly",
  },
  {
    envKey: "POLAR_PRODUCT_ID_PROFESSIONAL_ANNUAL",
    planTier: "professional",
    billingInterval: "annual",
  },
  {
    envKey: "POLAR_PRODUCT_ID_PREMIUM_MONTHLY",
    planTier: "premium",
    billingInterval: "monthly",
  },
  {
    envKey: "POLAR_PRODUCT_ID_PREMIUM_ANNUAL",
    planTier: "premium",
    billingInterval: "annual",
  },
];

function getPolarApiBaseUrl(): string {
  const custom = process.env.POLAR_API_BASE_URL?.trim();
  if (custom) return custom.replace(/\/+$/, "");
  return "https://api.polar.sh/v1";
}

function getPolarAccessToken(): string {
  const tok = process.env.POLAR_ACCESS_TOKEN?.trim();
  if (!tok) {
    throw new AuthError(
      "POLAR_ACCESS_TOKEN is not configured on the server.",
      503
    );
  }
  return tok;
}

export function resolvePolarProductId(
  planTier: Exclude<PlanTier, "free">,
  billingInterval: BillingInterval
): string | null {
  const match = POLAR_PRODUCT_ENV_KEYS.find(
    (item) =>
      item.planTier === planTier && item.billingInterval === billingInterval
  );
  if (!match) return null;
  const val = process.env[match.envKey]?.trim();
  return val || null;
}

export function resolvePlanFromPolarProductId(productId: string | null | undefined): {
  planTier: Exclude<PlanTier, "free">;
  billingInterval: BillingInterval;
} | null {
  if (!productId) return null;
  const trimmed = productId.trim();
  for (const item of POLAR_PRODUCT_ENV_KEYS) {
    if (process.env[item.envKey]?.trim() === trimmed) {
      return {
        planTier: item.planTier,
        billingInterval: item.billingInterval,
      };
    }
  }
  return null;
}

function hasAnyPolarProductConfigured(): boolean {
  return POLAR_PRODUCT_ENV_KEYS.some((item) =>
    Boolean(process.env[item.envKey]?.trim())
  );
}

export function getActiveBillingProviderKind(): BillingProviderKind {
  const configured = (process.env.BILLING_PROVIDER || "manual")
    .trim()
    .toLowerCase();
  if (configured === "polar" && process.env.POLAR_ACCESS_TOKEN?.trim()) {
    return "polar";
  }
  if (configured === "stripe" && process.env.STRIPE_SECRET_KEY?.trim()) {
    return "stripe";
  }
  return "manual";
}

export function isManualActivationAllowed(): boolean {
  if (process.env.NODE_ENV === "production") return false;
  if (getActiveBillingProviderKind() !== "manual") return false;
  const flag = process.env.ENABLE_MANUAL_PLAN_ACTIVATION?.trim().toLowerCase();
  return flag === "true" || flag === "1";
}

export function isSelfServeBillingEnabled(): boolean {
  const kind = getActiveBillingProviderKind();
  if (kind === "polar") {
    return Boolean(
      process.env.POLAR_ACCESS_TOKEN?.trim() && hasAnyPolarProductConfigured()
    );
  }
  return isManualActivationAllowed();
}

function parseIsoDate(raw: unknown): Date | undefined {
  if (typeof raw !== "string" || !raw.trim()) return undefined;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

function mapPolarSubscriptionStatus(
  polarStatus: string | undefined,
  eventType?: string
): "active" | "trialing" | "past_due" | "canceled" | "expired" | undefined {
  const s = (polarStatus ?? "").toLowerCase();
  if (eventType === "subscription.revoked") return "expired";
  if (s === "active") return "active";
  if (s === "trialing") return "trialing";
  if (s === "past_due" || s === "unpaid") return "past_due";
  if (s === "canceled") return "canceled";
  if (s === "incomplete_expired" || s === "revoked") return "expired";
  // Do not grant entitlements on pending "incomplete" subscriptions
  return undefined;
}

function verifyPolarStandardWebhookSignature(params: {
  rawBody: string;
  headers: WebhookHeaderMap;
  secret: string;
}): { webhookId: string } {
  const webhookId = params.headers["webhook-id"]?.trim() ?? "";
  const webhookTimestamp = params.headers["webhook-timestamp"]?.trim() ?? "";
  const webhookSignature = params.headers["webhook-signature"]?.trim() ?? "";

  if (!webhookId || !webhookTimestamp || !webhookSignature) {
    throw new AuthError("Missing Polar Standard Webhook signature headers.", 400);
  }

  const tsSec = Number(webhookTimestamp);
  const nowSec = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(tsSec) || Math.abs(nowSec - tsSec) > 300) {
    throw new AuthError("Polar webhook timestamp outside 5-minute window.", 400);
  }

  const signedContent = `${webhookId}.${webhookTimestamp}.${params.rawBody}`;
  const stripped = params.secret.startsWith("whsec_")
    ? params.secret.slice(6)
    : params.secret;

  // Support both Standard Webhooks base64 key material and literal UTF-8 secret fallback
  const candidateKeys: Buffer[] = [];
  const base64Buf = Buffer.from(stripped, "base64");
  if (base64Buf.length > 0) {
    candidateKeys.push(base64Buf);
  }
  candidateKeys.push(Buffer.from(params.secret, "utf8"));
  if (stripped !== params.secret) {
    candidateKeys.push(Buffer.from(stripped, "utf8"));
  }

  const sigPairs = webhookSignature.split(/\s+/).filter(Boolean);
  for (const keyBuf of candidateKeys) {
    const expectedB64 = createHmac("sha256", keyBuf)
      .update(signedContent, "utf8")
      .digest("base64");
    const expectedBuf = Buffer.from(expectedB64, "utf8");

    for (const pair of sigPairs) {
      const [version, receivedB64] = pair.split(",", 2);
      if (version !== "v1" || !receivedB64) continue;
      const receivedBuf = Buffer.from(receivedB64, "utf8");
      if (
        expectedBuf.length === receivedBuf.length &&
        timingSafeEqual(expectedBuf, receivedBuf)
      ) {
        return { webhookId };
      }
    }
  }

  throw new AuthError("Invalid Polar webhook signature.", 403);
}

interface PolarSubscriptionPayload {
  id?: string;
  status?: string;
  amount?: number;
  currency?: string;
  recurring_interval?: string;
  current_period_start?: string;
  current_period_end?: string;
  cancel_at_period_end?: boolean;
  canceled_at?: string | null;
  customer_id?: string;
  product_id?: string;
  metadata?: Record<string, unknown>;
  customer?: {
    id?: string;
    email?: string;
    external_id?: string | null;
  };
  product?: {
    id?: string;
    name?: string;
    recurring_interval?: string;
  };
}

export interface PolarCheckoutDetails {
  id: string;
  status: string;
  url?: string;
  subscription_id?: string | null;
  customer_id?: string | null;
  external_customer_id?: string | null;
  customer_email?: string | null;
  product_id?: string | null;
  metadata?: Record<string, unknown>;
}

function parsePolarErrorDetail(errText: string): {
  message: string;
  fields: string[];
} {
  try {
    const parsed = JSON.parse(errText) as {
      error?: string;
      error_description?: string;
      detail?: Array<{ msg?: string; loc?: Array<string | number> }> | string;
    };
    if (Array.isArray(parsed.detail) && parsed.detail.length > 0) {
      const first = parsed.detail[0];
      const fields = parsed.detail
        .flatMap((d) => (Array.isArray(d.loc) ? d.loc.map(String) : []))
        .filter(Boolean);
      const msg = first?.msg || parsed.error_description || parsed.error || "";
      if (msg) return { message: msg, fields };
    }
    if (typeof parsed.detail === "string" && parsed.detail) {
      return { message: parsed.detail, fields: [] };
    }
    if (parsed.error_description || parsed.error) {
      return {
        message: String(parsed.error_description || parsed.error),
        fields: [],
      };
    }
  } catch {
    // Non-JSON response body
  }
  return { message: "", fields: [] };
}

class PolarApiHttpError extends AuthError {
  polarStatus: number;
  fields: string[];

  constructor(message: string, httpStatus: number, polarStatus: number, fields: string[] = []) {
    super(message, httpStatus);
    this.polarStatus = polarStatus;
    this.fields = fields;
  }
}

async function polarApiFetch<T>(
  path: string,
  init: RequestInit & { token?: string } = {}
): Promise<T> {
  const token = init.token ?? getPolarAccessToken();
  let res: Response;
  try {
    res = await fetch(`${getPolarApiBaseUrl()}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...(init.headers ?? {}),
      },
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
  } catch (err) {
    console.error("[Polar API Network Error]", path, err);
    throw new AuthError(
      "Could not reach Polar billing servers. Please try again in a moment.",
      502
    );
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    console.error("[Polar API Error]", path, res.status, errText.slice(0, 400));
    const parsed = parsePolarErrorDetail(errText);
    const mappedStatus =
      res.status === 404
        ? 404
        : res.status === 401 || res.status === 403
          ? 502
          : res.status >= 400 && res.status < 500
            ? 400
            : 502;
    const msg = parsed.message
      ? `Polar billing error (${res.status}): ${parsed.message}`
      : `Polar billing request failed (${res.status}).`;
    throw new PolarApiHttpError(msg, mappedStatus, res.status, parsed.fields);
  }

  return (await res.json()) as T;
}

export async function fetchPolarCheckoutSession(
  checkoutId: string
): Promise<PolarCheckoutDetails> {
  return polarApiFetch<PolarCheckoutDetails>(
    `/checkouts/${encodeURIComponent(checkoutId)}`,
    { method: "GET" }
  );
}

export async function fetchPolarSubscription(
  subscriptionId: string
): Promise<PolarSubscriptionPayload> {
  return polarApiFetch<PolarSubscriptionPayload>(
    `/subscriptions/${encodeURIComponent(subscriptionId)}`,
    { method: "GET" }
  );
}

export async function updatePolarSubscriptionCancelAtPeriodEnd(
  subscriptionId: string,
  cancelAtPeriodEnd: boolean
): Promise<PolarSubscriptionPayload> {
  return polarApiFetch<PolarSubscriptionPayload>(
    `/subscriptions/${encodeURIComponent(subscriptionId)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ cancel_at_period_end: cancelAtPeriodEnd }),
    }
  );
}

export async function revokePolarSubscription(
  subscriptionId: string
): Promise<void> {
  await polarApiFetch<unknown>(
    `/subscriptions/${encodeURIComponent(subscriptionId)}`,
    { method: "DELETE" }
  );
}

export async function createPolarCustomerPortalUrl(params: {
  customerId?: string;
  externalCustomerId: string;
}): Promise<string> {
  const requestBody = params.customerId
    ? { customer_id: params.customerId }
    : { external_customer_id: params.externalCustomerId };

  let res: { customer_portal_url?: string };
  try {
    res = await polarApiFetch<{ customer_portal_url?: string }>(
      "/customer-sessions/",
      {
        method: "POST",
        body: JSON.stringify(requestBody),
      }
    );
  } catch (err) {
    if (
      params.customerId &&
      err instanceof PolarApiHttpError &&
      (err.polarStatus === 404 || err.polarStatus === 422)
    ) {
      try {
        res = await polarApiFetch<{ customer_portal_url?: string }>(
          "/customer-sessions/",
          {
            method: "POST",
            body: JSON.stringify({ external_customer_id: params.externalCustomerId }),
          }
        );
      } catch (fallbackErr) {
        if (
          fallbackErr instanceof PolarApiHttpError &&
          (fallbackErr.polarStatus === 404 || fallbackErr.polarStatus === 422)
        ) {
          throw new AuthError(
            "No Polar customer billing profile exists for this account yet. Complete a plan checkout first to manage invoices and payment methods.",
            404
          );
        }
        throw fallbackErr;
      }
    } else if (
      err instanceof PolarApiHttpError &&
      (err.polarStatus === 404 || err.polarStatus === 422)
    ) {
      throw new AuthError(
        "No Polar customer billing profile exists for this account yet. Complete a plan checkout first to manage invoices and payment methods.",
        404
      );
    } else {
      throw err;
    }
  }

  if (!res.customer_portal_url) {
    throw new AuthError("Polar did not return a customer portal URL.", 502);
  }
  return res.customer_portal_url;
}

function parsePlanTierAndIntervalFromPolar(data: PolarSubscriptionPayload): {
  planTier?: PlanTier;
  billingInterval?: BillingInterval;
} {
  const productId = data.product_id || data.product?.id;
  const fromProduct = resolvePlanFromPolarProductId(productId);
  if (fromProduct) return fromProduct;

  const metaTier = String(data.metadata?.planTier ?? "").toLowerCase();
  const metaInterval = String(data.metadata?.billingInterval ?? "").toLowerCase();
  const rawInterval = (
    data.recurring_interval ||
    data.product?.recurring_interval ||
    metaInterval
  ).toLowerCase();

  const billingInterval: BillingInterval | undefined =
    rawInterval === "year" || rawInterval === "annual"
      ? "annual"
      : rawInterval === "month" || rawInterval === "monthly"
        ? "monthly"
        : undefined;

  if (
    metaTier === "basic" ||
    metaTier === "professional" ||
    metaTier === "premium"
  ) {
    return { planTier: metaTier, billingInterval };
  }

  return { billingInterval };
}

class PolarBillingAdapter implements BillingProvider {
  kind: BillingProviderKind = "polar";

  async createCheckoutSession(params: {
    user: AuthUserDTO;
    planTier: Exclude<PlanTier, "free">;
    billingInterval: BillingInterval;
    successUrl: string;
    cancelUrl: string;
  }): Promise<CheckoutSessionOutput> {
    const productId = resolvePolarProductId(
      params.planTier,
      params.billingInterval
    );
    if (!productId) {
      throw new AuthError(
        `Polar product ID is not configured for ${params.planTier} (${params.billingInterval}).`,
        503
      );
    }

    const separator = params.successUrl.includes("?") ? "&" : "?";
    const fullSuccessUrl = `${params.successUrl}${separator}checkout_id={CHECKOUT_ID}`;

    const basePayload = {
      products: [productId],
      success_url: fullSuccessUrl,
      return_url: params.cancelUrl,
      external_customer_id: params.user.id,
      metadata: {
        userId: params.user.id,
        planTier: params.planTier,
        billingInterval: params.billingInterval,
      },
    };

    let session: { id?: string; url?: string };
    try {
      session = await polarApiFetch<{ id?: string; url?: string }>("/checkouts/", {
        method: "POST",
        body: JSON.stringify({
          ...basePayload,
          ...(params.user.email ? { customer_email: params.user.email } : {}),
        }),
      });
    } catch (err) {
      // Polar rejects disposable/test emails on customer_email with 422; retry without pre-filling email so checkout still opens
      if (
        params.user.email &&
        err instanceof PolarApiHttpError &&
        err.polarStatus === 422 &&
        err.fields.includes("customer_email")
      ) {
        session = await polarApiFetch<{ id?: string; url?: string }>("/checkouts/", {
          method: "POST",
          body: JSON.stringify(basePayload),
        });
      } else {
        throw err;
      }
    }

    if (!session.url) {
      throw new AuthError("Polar checkout session did not return a redirect URL.", 502);
    }

    return {
      mode: "redirect",
      provider: "polar",
      redirectUrl: session.url,
    };
  }

  async verifyAndParseWebhook(
    rawBody: string,
    signatureOrHeaders: string | null | WebhookHeaderMap
  ): Promise<NormalizedWebhookEvent> {
    const secret = process.env.POLAR_WEBHOOK_SECRET?.trim();
    if (!secret) {
      throw new AuthError("POLAR_WEBHOOK_SECRET is not configured.", 503);
    }

    const headers: WebhookHeaderMap =
      typeof signatureOrHeaders === "object" && signatureOrHeaders !== null
        ? signatureOrHeaders
        : { "webhook-signature": signatureOrHeaders };

    const { webhookId } = verifyPolarStandardWebhookSignature({
      rawBody,
      headers,
      secret,
    });

    let payload: {
      type?: string;
      timestamp?: string;
      data?: Record<string, unknown>;
    };
    try {
      payload = JSON.parse(rawBody) as {
        type?: string;
        timestamp?: string;
        data?: Record<string, unknown>;
      };
    } catch {
      throw new AuthError("Invalid JSON payload in Polar webhook.", 400);
    }

    const eventType = String(payload.type ?? "unknown");
    const data = (payload.data ?? {}) as PolarSubscriptionPayload & {
      subscription?: PolarSubscriptionPayload;
      subscription_id?: string | null;
      external_customer_id?: string | null;
      customer_email?: string | null;
    };

    const isSubscriptionEvent = eventType.startsWith("subscription.");
    const subData: PolarSubscriptionPayload = isSubscriptionEvent
      ? data
      : data.subscription ?? data;

    const userId =
      (typeof subData.metadata?.userId === "string" && subData.metadata.userId) ||
      (typeof data.metadata?.userId === "string" && data.metadata.userId) ||
      (typeof subData.customer?.external_id === "string" &&
        subData.customer.external_id) ||
      (typeof data.external_customer_id === "string" &&
        data.external_customer_id) ||
      undefined;

    const customerEmail =
      subData.customer?.email || data.customer_email || undefined;
    const externalCustomerId =
      subData.customer_id || subData.customer?.id || undefined;
    const externalSubscriptionId = isSubscriptionEvent
      ? subData.id
      : data.subscription_id || subData.id || undefined;

    const { planTier: resolvedTier, billingInterval } =
      parsePlanTierAndIntervalFromPolar(subData);

    let normalizedStatus: NormalizedWebhookEvent["status"];
    let effectiveTier: PlanTier | undefined = resolvedTier;

    if (isSubscriptionEvent) {
      normalizedStatus = mapPolarSubscriptionStatus(subData.status, eventType);
      if (eventType === "subscription.revoked" || normalizedStatus === "expired") {
        effectiveTier = "free";
        normalizedStatus = "expired";
      } else if (!normalizedStatus) {
        // Pending/incomplete subscription should not activate paid access yet
        effectiveTier = undefined;
      }
    }

    return {
      provider: "polar",
      providerEventId: webhookId,
      eventType,
      userId,
      customerEmail,
      externalCustomerId,
      externalSubscriptionId,
      planTier: effectiveTier,
      billingInterval,
      amountCents:
        typeof subData.amount === "number" ? subData.amount : undefined,
      currency:
        typeof subData.currency === "string"
          ? subData.currency.toLowerCase()
          : "usd",
      status: normalizedStatus,
      currentPeriodStart: parseIsoDate(subData.current_period_start),
      currentPeriodEnd: parseIsoDate(subData.current_period_end),
      cancelAtPeriodEnd:
        typeof subData.cancel_at_period_end === "boolean"
          ? subData.cancel_at_period_end
          : undefined,
      canceledAt:
        subData.canceled_at !== undefined
          ? parseIsoDate(subData.canceled_at) ?? null
          : undefined,
      payloadSummary: {
        type: eventType,
        subscriptionId: externalSubscriptionId ?? null,
        productId: subData.product_id ?? subData.product?.id ?? null,
        status: subData.status ?? null,
      },
    };
  }
}

class ManualBillingAdapter implements BillingProvider {
  kind: BillingProviderKind = "manual";

  async createCheckoutSession(): Promise<CheckoutSessionOutput> {
    if (!isManualActivationAllowed()) {
      throw new AuthError(
        "Paid memberships are launching soon. Online checkout is currently disabled.",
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
    signatureOrHeaders: string | null | WebhookHeaderMap
  ): Promise<NormalizedWebhookEvent> {
    const sig =
      typeof signatureOrHeaders === "string"
        ? signatureOrHeaders
        : signatureOrHeaders?.["stripe-signature"] ?? null;
    if (!sig || !process.env.STRIPE_WEBHOOK_SECRET) {
      throw new AuthError("Missing payment webhook signature or secret.", 400);
    }
    throw new AuthError("Stripe webhook parser awaits live stripe SDK wiring.", 501);
  }
}

export function getBillingProvider(): BillingProvider {
  const kind = getActiveBillingProviderKind();
  if (kind === "polar") return new PolarBillingAdapter();
  if (kind === "stripe") return new StripeGatewayStubAdapter();
  return new ManualBillingAdapter();
}
