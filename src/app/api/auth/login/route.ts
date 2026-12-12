import { NextResponse, type NextRequest } from "next/server";
import { RATE_LIMIT_POLICIES } from "@/config/auth/security-policy";
import { hmacIdentifier } from "@/lib/auth/crypto";
import { checkRateLimit } from "@/lib/auth/csrf-and-ratelimit";
import { parseLoginIdentifier } from "@/lib/auth/identifiers";
import {
  buildAuthRequestContext,
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { attachSessionCookie } from "@/lib/auth/session";
import { LoginSchema } from "@/lib/validation/auth-schemas";
import { loginUser } from "@/services/auth/auth.service";

export async function POST(request: NextRequest) {
  const csrfRejection = rejectCrossOriginMutation(request);
  if (csrfRejection) return csrfRejection;

  try {
    const ctx = buildAuthRequestContext(request);
    const ipLimit = await checkRateLimit({
      key: `login:ip:${ctx.ipHash}`,
      ...RATE_LIMIT_POLICIES.loginPerIp,
    });
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { ok: false, error: "Too many sign-in attempts. Try again shortly." },
        {
          status: 429,
          headers: { "Retry-After": String(ipLimit.retryAfterSeconds) },
        }
      );
    }

    const body = await request.json();
    const parsed = LoginSchema.parse(body);

    const normalizedId = parseLoginIdentifier(parsed.identifier);
    if (normalizedId.normalized) {
      const idLimit = await checkRateLimit({
        key: `login:id:${hmacIdentifier(normalizedId.normalized).slice(0, 24)}`,
        ...RATE_LIMIT_POLICIES.loginPerIdentifier,
      });
      if (!idLimit.allowed) {
        return NextResponse.json(
          {
            ok: false,
            error: "Too many sign-in attempts for this account. Try again later.",
          },
          {
            status: 429,
            headers: { "Retry-After": String(idLimit.retryAfterSeconds) },
          }
        );
      }
    }

    const { user, rawSessionToken, expiresAt } = await loginUser(parsed, ctx);
    const response = NextResponse.json({ ok: true, user });
    attachSessionCookie(response, rawSessionToken, expiresAt, request);
    return response;
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
