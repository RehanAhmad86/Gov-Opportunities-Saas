import { cookies } from "next/headers";
import { type NextRequest, type NextResponse } from "next/server";
import { AUTH_COOKIE_NAME } from "@/config/auth/security-policy";
import { isGrabGrantDomainEmail } from "@/lib/auth/admin-policy";
import { sha256Hex } from "@/lib/auth/crypto";
import { serializeAuthUser } from "@/lib/auth/serialize-user";
import { connectToDatabase } from "@/lib/db/mongodb";
import { UserModel } from "@/models/User";
import { UserSessionModel } from "@/models/UserSession";
import type { AuthUserDTO } from "@/types/auth";

export function isHttpsEnvironment(request?: NextRequest): boolean {
  if (request) {
    const proto = request.headers.get("x-forwarded-proto");
    if (proto === "https") return true;
    if (request.nextUrl?.protocol === "https:") return true;
  }
  return Boolean(process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://"));
}

export function attachSessionCookie(
  response: NextResponse,
  rawToken: string,
  expiresAt: Date,
  request?: NextRequest
): void {
  response.cookies.set({
    name: AUTH_COOKIE_NAME,
    value: rawToken,
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsEnvironment(request),
    path: "/",
    expires: expiresAt,
  });
}

export function clearSessionCookie(
  response: NextResponse,
  request?: NextRequest
): void {
  response.cookies.set({
    name: AUTH_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsEnvironment(request),
    path: "/",
    maxAge: 0,
  });
}

export async function resolveSessionFromRawToken(rawToken: string | undefined): Promise<{
  user: AuthUserDTO;
  sessionId: string;
} | null> {
  if (!rawToken || rawToken.length < 20) return null;

  await connectToDatabase();
  const tokenHash = sha256Hex(rawToken);
  const now = new Date();

  const sessionDoc = await UserSessionModel.findOne({
    tokenHash,
    revokedAt: null,
    expiresAt: { $gt: now },
  }).lean();

  if (!sessionDoc) return null;

  const userDoc = await UserModel.findById(sessionDoc.userId).lean();
  if (!userDoc) return null;

  // Enforce active account & reject sessions minted before password changes
  if (userDoc.accountStatus !== "active") {
    return null;
  }

  const sessionCreatedAt = sessionDoc.createdAt
    ? new Date(sessionDoc.createdAt).getTime()
    : 0;
  const pwdChangedAt = userDoc.passwordChangedAt
    ? new Date(userDoc.passwordChangedAt).getTime()
    : 0;
  if (pwdChangedAt > sessionCreatedAt + 1000) {
    return null;
  }

  // Throttled touch of lastActiveAt (only write if > 5 minutes stale)
  const lastActiveMs = sessionDoc.lastActiveAt
    ? new Date(sessionDoc.lastActiveAt).getTime()
    : 0;
  if (now.getTime() - lastActiveMs > 5 * 60 * 1000) {
    void UserSessionModel.updateOne(
      { _id: sessionDoc._id },
      { $set: { lastActiveAt: now } }
    );
    void UserModel.updateOne(
      { _id: userDoc._id },
      { $set: { lastActiveAt: now } }
    );
  }

  return {
    user: serializeAuthUser(userDoc as unknown as Record<string, unknown>),
    sessionId: String(sessionDoc._id),
  };
}

/**
 * Reads authenticated user from Next.js cookies cleanly in Server Components & Route Handlers.
 */
export async function getCurrentUser(
  request?: NextRequest
): Promise<{ user: AuthUserDTO; sessionId: string } | null> {
  const rawToken = request
    ? request.cookies.get(AUTH_COOKIE_NAME)?.value
    : (await cookies()).get(AUTH_COOKIE_NAME)?.value;
  return resolveSessionFromRawToken(rawToken);
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "AuthError";
    this.status = status;
  }
}

export async function requireUser(request?: NextRequest): Promise<{
  user: AuthUserDTO;
  sessionId: string;
}> {
  const resolved = await getCurrentUser(request);
  if (!resolved) {
    throw new AuthError("Authentication required.", 401);
  }
  return resolved;
}

function matchesAdminAllowlist(email: string | null | undefined): boolean {
  const allowlistRaw = process.env.ADMIN_EMAIL_ALLOWLIST?.trim();
  if (!allowlistRaw) return true;
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  const allowed = allowlistRaw
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
  return allowed.length === 0 || allowed.includes(normalized);
}

/**
 * Enforces strict multi-layer admin authorization:
 * 1) Active authenticated user with role === "admin"
 * 2) Email ending strictly with "@grabgrant.com"
 * 3) Optional ADMIN_EMAIL_ALLOWLIST match when configured in server env
 */
export function isAuthorizedAdminUser(
  user: Pick<AuthUserDTO, "role" | "email"> | null | undefined
): boolean {
  if (!user) return false;
  if (user.role !== "admin") return false;
  if (!isGrabGrantDomainEmail(user.email)) return false;
  return matchesAdminAllowlist(user.email);
}

export async function requireAdmin(request?: NextRequest): Promise<{
  user: AuthUserDTO;
  sessionId: string;
}> {
  const resolved = await requireUser(request);
  if (!isAuthorizedAdminUser(resolved.user)) {
    throw new AuthError(
      "Administrator access requires an authorized @grabgrant.com staff account.",
      403
    );
  }
  return resolved;
}
