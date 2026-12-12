import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import {
  getPlanEntitlements,
  type EffectiveTier,
} from "@/config/billing/plan-entitlements";
import { hmacIdentifier } from "@/lib/auth/crypto";
import {
  getEffectivePlanTier,
  refreshUsageWindowIfExpired,
} from "@/lib/auth/entitlements";
import { getCurrentUser, isHttpsEnvironment } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongodb";
import { RateLimitBucketModel } from "@/models/RateLimitBucket";
import { UserModel } from "@/models/User";
import type { AuthUserDTO } from "@/types/auth";

export const GUEST_CALC_COOKIE_NAME = "fga_gst_calc";
export const GUEST_CALC_RUN_LIMIT = 1;
const GUEST_CALC_WINDOW_MS = 24 * 60 * 60 * 1000;
const GUEST_COOKIE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export interface CalculatorRunStatusDTO {
  tier: EffectiveTier;
  isUnlimited: boolean;
  limit: number;
  used: number;
  remaining: number;
  exhausted: boolean;
}

export interface ConsumeCalculatorResult {
  allowed: boolean;
  consumedNow: boolean;
  user: AuthUserDTO | null;
  status: CalculatorRunStatusDTO;
}

function getCalculatorCookieSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.INGESTION_ADMIN_SECRET ||
    "grabgrant-dev-calc-gate-secret"
  );
}

function getCalcIpHashFromHeaders(headerSource: Headers): string {
  const forwarded = headerSource.get("x-forwarded-for");
  const realIp = headerSource.get("x-real-ip");
  const rawIp = forwarded?.split(",")[0]?.trim() || realIp?.trim() || "unknown";
  return hmacIdentifier(`calc-ip:${rawIp}`).slice(0, 32);
}

function signGuestCalcPayload(used: number, ts: number): string {
  const payload = Buffer.from(JSON.stringify({ used, ts }), "utf8").toString(
    "base64url"
  );
  const sig = createHmac("sha256", getCalculatorCookieSecret())
    .update(payload, "utf8")
    .digest("base64url");
  return `${payload}.${sig}`;
}

function verifyGuestCalcCookie(rawCookie: string | undefined): number | null {
  if (!rawCookie || typeof rawCookie !== "string") return null;
  const parts = rawCookie.split(".");
  if (parts.length !== 2) return null;

  const [payload, providedSig] = parts;
  if (!payload || !providedSig) return null;

  const expectedSig = createHmac("sha256", getCalculatorCookieSecret())
    .update(payload, "utf8")
    .digest("base64url");

  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return GUEST_CALC_RUN_LIMIT;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { used?: unknown };
    return typeof parsed.used === "number" && Number.isFinite(parsed.used)
      ? Math.max(0, Math.floor(parsed.used))
      : GUEST_CALC_RUN_LIMIT;
  } catch {
    return GUEST_CALC_RUN_LIMIT;
  }
}

export function attachGuestCalculatorCookie(
  response: NextResponse,
  usedCount: number,
  request?: NextRequest
): void {
  const value = signGuestCalcPayload(usedCount, Date.now());
  response.cookies.set({
    name: GUEST_CALC_COOKIE_NAME,
    value,
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsEnvironment(request),
    path: "/",
    expires: new Date(Date.now() + GUEST_COOKIE_TTL_MS),
  });
}

async function getGuestCalcBucketUsed(ipHash: string): Promise<number> {
  await connectToDatabase();
  const key = `guest-calc:${ipHash}`;
  const doc = await RateLimitBucketModel.findOne({ key }).lean();
  if (!doc || new Date(doc.windowExpiresAt) <= new Date()) {
    return 0;
  }
  return Math.max(0, Number(doc.count ?? 0));
}

async function incrementGuestCalcBucket(ipHash: string): Promise<number> {
  await connectToDatabase();
  const now = new Date();
  const key = `guest-calc:${ipHash}`;
  const nextExpiry = new Date(now.getTime() + GUEST_CALC_WINDOW_MS);

  const existing = await RateLimitBucketModel.findOne({ key }).lean();
  if (!existing || new Date(existing.windowExpiresAt) <= now) {
    const resetDoc = await RateLimitBucketModel.findOneAndUpdate(
      { key },
      { $set: { count: 1, windowExpiresAt: nextExpiry } },
      { upsert: true, returnDocument: "after" }
    ).lean();
    return Number(resetDoc?.count ?? 1);
  }

  const incremented = await RateLimitBucketModel.findOneAndUpdate(
    { key },
    { $inc: { count: 1 } },
    { returnDocument: "after" }
  ).lean();
  return Number(incremented?.count ?? existing.count + 1);
}

function buildStatus(
  tier: EffectiveTier,
  limit: number,
  used: number
): CalculatorRunStatusDTO {
  if (limit === -1) {
    return {
      tier,
      isUnlimited: true,
      limit: -1,
      used: 0,
      remaining: -1,
      exhausted: false,
    };
  }
  const safeUsed = Math.max(0, used);
  const remaining = Math.max(0, limit - safeUsed);
  return {
    tier,
    isUnlimited: false,
    limit,
    used: safeUsed,
    remaining,
    exhausted: safeUsed >= limit,
  };
}

export async function getCalculatorRunStatus(params: {
  user: AuthUserDTO | null;
  guestCookieValue?: string;
  headerSource?: Headers;
}): Promise<CalculatorRunStatusDTO> {
  const tier = getEffectivePlanTier(params.user);
  const limit = getPlanEntitlements(tier).calculatorRunsLimit;

  if (limit === -1) {
    return buildStatus(tier, -1, 0);
  }

  if (params.user) {
    if (tier === "free") {
      const used = Number(params.user.usage?.freeCalculatorRunsUsed ?? 0);
      return buildStatus(tier, limit, used);
    }
    const windowExpired =
      params.user.usage?.windowEndsAt &&
      new Date(params.user.usage.windowEndsAt) <= new Date();
    const used = windowExpired
      ? 0
      : Number(params.user.usage?.calculatorRunsUsedThisWindow ?? 0);
    return buildStatus(tier, limit, used);
  }

  const cookieUsed = verifyGuestCalcCookie(params.guestCookieValue) ?? 0;
  const ipUsed = params.headerSource
    ? await getGuestCalcBucketUsed(getCalcIpHashFromHeaders(params.headerSource))
    : 0;
  return buildStatus("guest", limit, Math.max(cookieUsed, ipUsed));
}

export async function checkAndConsumeCalculatorRun(
  request: NextRequest
): Promise<ConsumeCalculatorResult> {
  const user = (await getCurrentUser(request))?.user ?? null;
  const tier = getEffectivePlanTier(user);
  const limit = getPlanEntitlements(tier).calculatorRunsLimit;

  if (limit === -1) {
    return {
      allowed: true,
      consumedNow: false,
      user,
      status: buildStatus(tier, -1, 0),
    };
  }

  if (user) {
    await connectToDatabase();
    if (tier !== "free") {
      await refreshUsageWindowIfExpired(user.id);
    }

    const fieldPath =
      tier === "free"
        ? "usage.freeCalculatorRunsUsed"
        : "usage.calculatorRunsUsedThisWindow";
    const usageKey =
      tier === "free"
        ? "freeCalculatorRunsUsed"
        : "calculatorRunsUsedThisWindow";

    const updated = await UserModel.findOneAndUpdate(
      {
        _id: user.id,
        $or: [
          { [fieldPath]: { $lt: limit } },
          { [fieldPath]: { $exists: false } },
          { [fieldPath]: null },
        ],
      },
      {
        $inc: { [fieldPath]: 1 },
        $set: { "usage.lastCalculatorRunAt": new Date() },
      },
      { returnDocument: "after" }
    )
      .select({ [fieldPath]: 1 })
      .lean();

    if (!updated) {
      const current = await UserModel.findById(user.id)
        .select({ [fieldPath]: 1 })
        .lean();
      const currentUsed = Math.max(
        limit,
        Number(
          (current?.usage as Record<string, unknown> | undefined)?.[usageKey] ??
            limit
        )
      );
      return {
        allowed: false,
        consumedNow: false,
        user,
        status: buildStatus(tier, limit, currentUsed),
      };
    }

    const used = Math.max(
      1,
      Number(
        (updated.usage as Record<string, unknown> | undefined)?.[usageKey] ?? 1
      )
    );
    return {
      allowed: true,
      consumedNow: true,
      user,
      status: buildStatus(tier, limit, used),
    };
  }

  // Unauthenticated guest: check both signed cookie and IP bucket before consuming
  const guestCookieValue = request.cookies.get(GUEST_CALC_COOKIE_NAME)?.value;
  const cookieUsed = verifyGuestCalcCookie(guestCookieValue) ?? 0;
  const ipHash = getCalcIpHashFromHeaders(request.headers);
  const ipUsed = await getGuestCalcBucketUsed(ipHash);

  if (cookieUsed >= limit || ipUsed >= limit) {
    return {
      allowed: false,
      consumedNow: false,
      user: null,
      status: buildStatus("guest", limit, Math.max(cookieUsed, ipUsed, limit)),
    };
  }

  const nextUsed = await incrementGuestCalcBucket(ipHash);
  return {
    allowed: true,
    consumedNow: true,
    user: null,
    status: buildStatus("guest", limit, nextUsed),
  };
}

export function buildCalculatorLimitResponse(
  gate: ConsumeCalculatorResult,
  request: NextRequest
): NextResponse {
  const { tier, used, limit } = gate.status;
  const message =
    tier === "guest"
      ? "You have used your 1 free guest calculator run. Sign up for a free account (3 runs) or choose a plan for higher monthly limits."
      : tier === "free"
        ? `You have used all ${limit} free calculator runs. Upgrade on /grants/pricing for 25–unlimited monthly calculator runs.`
        : `Monthly calculator run limit reached (${used}/${limit}). Upgrade your plan on /grants/pricing for higher limits.`;

  const response = NextResponse.json(
    {
      ok: false,
      code: "CALCULATOR_LIMIT_REACHED",
      error: message,
      calculatorRuns: gate.status,
    },
    { status: 403 }
  );

  if (!gate.user) {
    attachGuestCalculatorCookie(response, gate.status.used, request);
  }
  return response;
}

export function attachCalculatorCookieIfNeeded(
  response: NextResponse,
  gate: ConsumeCalculatorResult,
  request: NextRequest
): NextResponse {
  if (!gate.user && gate.consumedNow) {
    attachGuestCalculatorCookie(response, gate.status.used, request);
  }
  return response;
}
