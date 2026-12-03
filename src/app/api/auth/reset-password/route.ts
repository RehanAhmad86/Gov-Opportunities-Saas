import { NextResponse, type NextRequest } from "next/server";
import {
  buildAuthRequestContext,
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { clearSessionCookie } from "@/lib/auth/session";
import { ResetPasswordSchema } from "@/lib/validation/auth-schemas";
import { resetPasswordWithToken } from "@/services/auth/auth.service";

export async function POST(request: NextRequest) {
  const csrfRejection = rejectCrossOriginMutation(request);
  if (csrfRejection) return csrfRejection;

  try {
    const ctx = buildAuthRequestContext(request);
    const body = await request.json();
    const parsed = ResetPasswordSchema.parse(body);

    await resetPasswordWithToken(parsed.token, parsed.newPassword, ctx);

    const response = NextResponse.json({
      ok: true,
      message: "Password updated cleanly. Sign in with your new password.",
    });
    clearSessionCookie(response, request);
    return response;
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
