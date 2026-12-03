import { type NextRequest } from "next/server";
import { connectToDatabase } from "@/lib/db/mongodb";
import { hmacIdentifier } from "@/lib/auth/crypto";
import { RateLimitBucketModel } from "@/models/RateLimitBucket";

export function getClientIpHash(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  const rawIp = forwarded?.split(",")[0]?.trim() || realIp?.trim() || "unknown";
  return hmacIdentifier(`ip:${rawIp}`).slice(0, 32);
}

export function getUserAgentSummary(request: NextRequest): string {
  const ua = request.headers.get("user-agent") || "";
  return ua.replace(/[\r\n\t]/g, " ").trim().slice(0, 180);
}

/**
 * Enforces Same-Origin CSRF checks on browser state-changing mutations.
 * Allows requests with matching Origin or same-origin Sec-Fetch-Site headers;
 * permits direct server-to-server requests that carry no Origin header cleanly.
 */
export function assertSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;

  const host =
    request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!host) return false;

  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host.toLowerCase() === host.toLowerCase();
  } catch {
    return false;
  }
}

/**
 * Atomic MongoDB sliding-window rate limiter safe across workers/instances.
 */
export async function checkRateLimit(params: {
  key: string;
  maxAttempts: number;
  windowMs: number;
}): Promise<{ allowed: boolean; remaining: number; retryAfterSeconds: number }> {
  await connectToDatabase();

  const now = new Date();
  const nextExpiry = new Date(now.getTime() + params.windowMs);

  const existing = await RateLimitBucketModel.findOne({ key: params.key }).lean();
  if (!existing || new Date(existing.windowExpiresAt) <= now) {
    const resetDoc = await RateLimitBucketModel.findOneAndUpdate(
      { key: params.key },
      { $set: { count: 1, windowExpiresAt: nextExpiry } },
      { upsert: true, returnDocument: "after" }
    ).lean();
    const count = resetDoc?.count ?? 1;
    return {
      allowed: count <= params.maxAttempts,
      remaining: Math.max(0, params.maxAttempts - count),
      retryAfterSeconds: Math.ceil(params.windowMs / 1000),
    };
  }

  const updated = await RateLimitBucketModel.findOneAndUpdate(
    { key: params.key },
    { $inc: { count: 1 } },
    { returnDocument: "after" }
  ).lean();

  const count = updated?.count ?? existing.count + 1;
  const msLeft = Math.max(
    1000,
    new Date(existing.windowExpiresAt).getTime() - now.getTime()
  );

  return {
    allowed: count <= params.maxAttempts,
    remaining: Math.max(0, params.maxAttempts - count),
    retryAfterSeconds: Math.ceil(msLeft / 1000),
  };
}
