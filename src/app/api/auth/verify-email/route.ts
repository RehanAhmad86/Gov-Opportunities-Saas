import { NextResponse, type NextRequest } from "next/server";
import {
  isEmailVerificationEnabled,
  RATE_LIMIT_POLICIES,
} from "@/config/auth/security-policy";
import { checkRateLimit } from "@/lib/auth/csrf-and-ratelimit";
import {
  buildAuthRequestContext,
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { requireUser } from "@/lib/auth/session";
import { VerifyEmailSchema } from "@/lib/validation/auth-schemas";
import {
  resendEmailVerification,
  verifyEmailWithToken,
} from "@/services/auth/auth.service";

export async function POST(request: NextRequest) {
  const csrfRejection = rejectCrossOriginMutation(request);
  if (csrfRejection) return csrfRejection;

  try {
    const ctx = buildAuthRequestContext(request);
    const body = await request.json();

    if (body && body.action === "resend") {
      if (!isEmailVerificationEnabled()) {
        return NextResponse.json(
          { ok: false, error: "Email verification is currently disabled." },
          { status: 400 }
        );
      }
      const { user } = await requireUser(request);
      const limit = await checkRateLimit({
        key: `verify-resend:user:${user.id}`,
        ...RATE_LIMIT_POLICIES.verifyResendPerUser,
      });
      if (!limit.allowed) {
        return NextResponse.json(
          {
            ok: false,
            error: "Please wait before requesting another verification email.",
          },
          {
            status: 429,
            headers: { "Retry-After": String(limit.retryAfterSeconds) },
          }
        );
      }

      await resendEmailVerification(user.id, ctx);
      return NextResponse.json({
        ok: true,
        message: "Verification email sent.",
      });
    }

    const parsed = VerifyEmailSchema.parse(body);
    const verifiedEmail = await verifyEmailWithToken(parsed.token, ctx);

    return NextResponse.json({
      ok: true,
      email: verifiedEmail,
      message: "Email verified successfully.",
    });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
