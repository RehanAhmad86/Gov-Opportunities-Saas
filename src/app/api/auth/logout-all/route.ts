import { NextResponse, type NextRequest } from "next/server";
import {
  buildAuthRequestContext,
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { clearSessionCookie, requireUser } from "@/lib/auth/session";
import { logoutAllSessions } from "@/services/auth/auth.service";

export async function POST(request: NextRequest) {
  const csrfRejection = rejectCrossOriginMutation(request);
  if (csrfRejection) return csrfRejection;

  try {
    const { user } = await requireUser(request);
    const ctx = buildAuthRequestContext(request);
    const revokedCount = await logoutAllSessions(user.id, ctx);

    const response = NextResponse.json({ ok: true, revokedCount });
    clearSessionCookie(response, request);
    return response;
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
