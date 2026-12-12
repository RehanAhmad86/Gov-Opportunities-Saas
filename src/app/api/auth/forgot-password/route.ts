import { NextResponse, type NextRequest } from "next/server";
import { RATE_LIMIT_POLICIES } from "@/config/auth/security-policy";
import { checkRateLimit } from "@/lib/auth/csrf-and-ratelimit";
import {
  buildAuthRequestContext,
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { ForgotPasswordSchema } from "@/lib/validation/auth-schemas";
import { requestPasswordReset } from "@/services/auth/auth.service";

export async function POST(request: NextRequest) {
  const csrfRejection = rejectCrossOriginMutation(request);
  if (csrfRejection) return csrfRejection;

  try {
    const ctx = buildAuthRequestContext(request);
    const limit = await checkRateLimit({
      key: `forgot:ip:${ctx.ipHash}`,
      ...RATE_LIMIT_POLICIES.forgotPasswordPerIp,
    });
    if (!limit.allowed) {
      return NextResponse.json(
        { ok: false, error: "Too many reset requests. Please try again later." },
        {
          status: 429,
          headers: { "Retry-After": String(limit.retryAfterSeconds) },
        }
      );
    }

    const body = await request.json();
    const parsed = ForgotPasswordSchema.parse(body);

    await requestPasswordReset(parsed.email, ctx);

    return NextResponse.json({
      ok: true,
      message:
        "If an active account matches that email, a one-time reset link has been sent.",
    });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
