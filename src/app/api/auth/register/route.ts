import { NextResponse, type NextRequest } from "next/server";
import { RATE_LIMIT_POLICIES } from "@/config/auth/security-policy";
import { checkRateLimit } from "@/lib/auth/csrf-and-ratelimit";
import {
  buildAuthRequestContext,
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { attachSessionCookie } from "@/lib/auth/session";
import { RegisterSchema } from "@/lib/validation/auth-schemas";
import { registerUser } from "@/services/auth/auth.service";

export async function POST(request: NextRequest) {
  const csrfRejection = rejectCrossOriginMutation(request);
  if (csrfRejection) return csrfRejection;

  try {
    const ctx = buildAuthRequestContext(request);
    const limit = await checkRateLimit({
      key: `register:ip:${ctx.ipHash}`,
      ...RATE_LIMIT_POLICIES.registerPerIp,
    });
    if (!limit.allowed) {
      return NextResponse.json(
        {
          ok: false,
          error: "Too many registration attempts. Please try again later.",
        },
        {
          status: 429,
          headers: { "Retry-After": String(limit.retryAfterSeconds) },
        }
      );
    }

    const body = (await request.json()) as Record<string, unknown>;
    const parsed = RegisterSchema.parse(body);

    const { user, rawSessionToken, expiresAt } = await registerUser(parsed, ctx);
    const response = NextResponse.json({ ok: true, user }, { status: 201 });
    attachSessionCookie(response, rawSessionToken, expiresAt, request);
    return response;
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
