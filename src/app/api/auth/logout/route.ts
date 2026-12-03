import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE_NAME } from "@/config/auth/security-policy";
import {
  buildAuthRequestContext,
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { clearSessionCookie } from "@/lib/auth/session";
import { logoutCurrentSession } from "@/services/auth/auth.service";

export async function POST(request: NextRequest) {
  const csrfRejection = rejectCrossOriginMutation(request);
  if (csrfRejection) return csrfRejection;

  try {
    const rawToken = request.cookies.get(AUTH_COOKIE_NAME)?.value;
    const ctx = buildAuthRequestContext(request);
    await logoutCurrentSession(rawToken, ctx);

    const response = NextResponse.json({ ok: true });
    clearSessionCookie(response, request);
    return response;
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
