import { createHmac, timingSafeEqual } from "node:crypto";
import { type NextRequest, type NextResponse } from "next/server";
import { hasPaidPlanAccess } from "@/lib/auth/content-access";
import { hmacIdentifier } from "@/lib/auth/crypto";
import { isHttpsEnvironment } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongodb";
import { RateLimitBucketModel } from "@/models/RateLimitBucket";
import { UserModel } from "@/models/User";
import type { AuthUserDTO } from "@/types/auth";

export const GUEST_SEARCH_COOKIE_NAME = "fga_gst_srch";
export const FREE_SEARCH_TRIAL_LIMIT = 1;
const GUEST_SEARCH_WINDOW_MS = 24 * 60 * 60 * 1000;
const GUEST_COOKIE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export interface SearchTrialStatusDTO {
  isUnlimited: boolean;
  limit: number;
  used: number;
  remaining: number;
  exhausted: boolean;
}

function getSearchCookieSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.INGESTION_ADMIN_SECRET ||
    "grabgrant-dev-search-gate-secret"
  );
}

export function getIpHashFromHeaders(headerSource: Headers): string {
  const forwarded = headerSource.get("x-forwarded-for");
  const realIp = headerSource.get("x-real-ip");
  const rawIp = forwarded?.split(",")[0]?.trim() || realIp?.trim() || "unknown";
  return hmacIdentifier(`search-ip:${rawIp}`).slice(0, 32);
}

function signGuestSearchPayload(used: number, ts: number): string {
  const payload = Buffer.from(JSON.stringify({ used, ts }), "utf8").toString(
    "base64url"
  );
  const sig = createHmac("sha256", getSearchCookieSecret())
    .update(payload, "utf8")
    .digest("base64url");
  return `${payload}.${sig}`;
}

function verifyGuestSearchCookie(rawCookie: string | undefined): number | null {
  if (!rawCookie || typeof rawCookie !== "string") return null;
  const parts = rawCookie.split(".");
  if (parts.length !== 2) return null;

  const [payload, providedSig] = parts;
  if (!payload || !providedSig) return null;

  const expectedSig = createHmac("sha256", getSearchCookieSecret())
    .update(payload, "utf8")
    .digest("base64url");

  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    // Tampered or malformed cookie: treat as exhausted so tampering cannot reset trials
    return FREE_SEARCH_TRIAL_LIMIT;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { used?: unknown };
    return typeof parsed.used === "number" && Number.isFinite(parsed.used)
      ? Math.max(0, Math.floor(parsed.used))
      : FREE_SEARCH_TRIAL_LIMIT;
  } catch {
    return FREE_SEARCH_TRIAL_LIMIT;
  }
}

export function attachGuestSearchCookie(
  response: NextResponse,
  usedCount: number,
  request?: NextRequest
): void {
  const value = signGuestSearchPayload(usedCount, Date.now());
  response.cookies.set({
    name: GUEST_SEARCH_COOKIE_NAME,
    value,
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsEnvironment(request),
    path: "/",
    expires: new Date(Date.now() + GUEST_COOKIE_TTL_MS),
  });
}

async function getGuestBucketUsedCount(ipHash: string): Promise<number> {
  await connectToDatabase();
  const key = `guest-search:${ipHash}`;
  const doc = await RateLimitBucketModel.findOne({ key }).lean();
  if (!doc || new Date(doc.windowExpiresAt) <= new Date()) {
    return 0;
  }
  return Math.max(0, Number(doc.count ?? 0));
}

async function incrementGuestBucketCount(ipHash: string): Promise<number> {
  await connectToDatabase();
  const now = new Date();
  const key = `guest-search:${ipHash}`;
  const nextExpiry = new Date(now.getTime() + GUEST_SEARCH_WINDOW_MS);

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

export async function getSearchTrialStatus(params: {
  user: AuthUserDTO | null;
  guestCookieValue?: string;
  headerSource?: Headers;
}): Promise<SearchTrialStatusDTO> {
  if (hasPaidPlanAccess(params.user)) {
    return {
      isUnlimited: true,
      limit: -1,
      used: 0,
      remaining: -1,
      exhausted: false,
    };
  }

  if (params.user) {
    const used = Math.max(0, Number(params.user.usage?.freeSearchesUsed ?? 0));
    const remaining = Math.max(0, FREE_SEARCH_TRIAL_LIMIT - used);
    return {
      isUnlimited: false,
      limit: FREE_SEARCH_TRIAL_LIMIT,
      used,
      remaining,
      exhausted: used >= FREE_SEARCH_TRIAL_LIMIT,
    };
  }

  const cookieUsed = verifyGuestSearchCookie(params.guestCookieValue) ?? 0;
  const ipUsed = params.headerSource
    ? await getGuestBucketUsedCount(getIpHashFromHeaders(params.headerSource))
    : 0;
  const used = Math.max(cookieUsed, ipUsed);
  const remaining = Math.max(0, FREE_SEARCH_TRIAL_LIMIT - used);

  return {
    isUnlimited: false,
    limit: FREE_SEARCH_TRIAL_LIMIT,
    used,
    remaining,
    exhausted: used >= FREE_SEARCH_TRIAL_LIMIT,
  };
}

export interface ConsumeSearchResult {
  allowed: boolean;
  consumedNow: boolean;
  status: SearchTrialStatusDTO;
}

export async function checkAndConsumeTrialSearch(params: {
  query: string;
  user: AuthUserDTO | null;
  guestCookieValue?: string;
  headerSource: Headers;
}): Promise<ConsumeSearchResult> {
  const normalizedQuery = params.query.trim();
  if (hasPaidPlanAccess(params.user)) {
    return {
      allowed: true,
      consumedNow: false,
      status: {
        isUnlimited: true,
        limit: -1,
        used: 0,
        remaining: -1,
        exhausted: false,
      },
    };
  }

  // Initial listing loads without a search term never consume the 1 free search
  if (!normalizedQuery) {
    const status = await getSearchTrialStatus({
      user: params.user,
      guestCookieValue: params.guestCookieValue,
      headerSource: params.headerSource,
    });
    return {
      allowed: true,
      consumedNow: false,
      status,
    };
  }

  if (params.user) {
    await connectToDatabase();
    const updated = await UserModel.findOneAndUpdate(
      {
        _id: params.user.id,
        "usage.freeSearchesUsed": { $lt: FREE_SEARCH_TRIAL_LIMIT },
      },
      {
        $inc: { "usage.freeSearchesUsed": 1 },
        $set: { "usage.lastFreeSearchAt": new Date() },
      },
      { returnDocument: "after" }
    )
      .select({ "usage.freeSearchesUsed": 1 })
      .lean();

    if (!updated) {
      const current = await UserModel.findById(params.user.id)
        .select({ "usage.freeSearchesUsed": 1 })
        .lean();
      const used = Math.max(
        FREE_SEARCH_TRIAL_LIMIT,
        Number(current?.usage?.freeSearchesUsed ?? FREE_SEARCH_TRIAL_LIMIT)
      );
      return {
        allowed: false,
        consumedNow: false,
        status: {
          isUnlimited: false,
          limit: FREE_SEARCH_TRIAL_LIMIT,
          used,
          remaining: 0,
          exhausted: true,
        },
      };
    }

    const used = Math.max(1, Number(updated.usage?.freeSearchesUsed ?? 1));
    const remaining = Math.max(0, FREE_SEARCH_TRIAL_LIMIT - used);
    return {
      allowed: true,
      consumedNow: true,
      status: {
        isUnlimited: false,
        limit: FREE_SEARCH_TRIAL_LIMIT,
        used,
        remaining,
        exhausted: remaining === 0,
      },
    };
  }

  // Unauthenticated guest: check both signed cookie and IP bucket before consuming
  const cookieUsed = verifyGuestSearchCookie(params.guestCookieValue) ?? 0;
  const ipHash = getIpHashFromHeaders(params.headerSource);
  const ipUsed = await getGuestBucketUsedCount(ipHash);

  if (
    cookieUsed >= FREE_SEARCH_TRIAL_LIMIT ||
    ipUsed >= FREE_SEARCH_TRIAL_LIMIT
  ) {
    const used = Math.max(cookieUsed, ipUsed, FREE_SEARCH_TRIAL_LIMIT);
    return {
      allowed: false,
      consumedNow: false,
      status: {
        isUnlimited: false,
        limit: FREE_SEARCH_TRIAL_LIMIT,
        used,
        remaining: 0,
        exhausted: true,
      },
    };
  }

  const nextUsed = await incrementGuestBucketCount(ipHash);
  const remaining = Math.max(0, FREE_SEARCH_TRIAL_LIMIT - nextUsed);

  return {
    allowed: true,
    consumedNow: true,
    status: {
      isUnlimited: false,
      limit: FREE_SEARCH_TRIAL_LIMIT,
      used: nextUsed,
      remaining,
      exhausted: remaining === 0,
    },
  };
}
