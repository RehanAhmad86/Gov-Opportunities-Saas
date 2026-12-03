import { NextResponse, type NextRequest } from "next/server";
import { ZodError } from "zod";
import {
  assertSameOrigin,
  getClientIpHash,
  getUserAgentSummary,
} from "@/lib/auth/csrf-and-ratelimit";
import { AuthError } from "@/lib/auth/session";
import type { AuthRequestContext } from "@/services/auth/auth.service";

export function buildAuthRequestContext(request: NextRequest): AuthRequestContext {
  const host =
    request.headers.get("x-forwarded-host") || request.headers.get("host");
  const proto =
    request.headers.get("x-forwarded-proto") ||
    (request.nextUrl?.protocol === "https:" ? "https" : "http");
  const originUrl = host ? `${proto}://${host}` : undefined;

  return {
    ipHash: getClientIpHash(request),
    userAgentSummary: getUserAgentSummary(request),
    originUrl,
  };
}

export function rejectCrossOriginMutation(
  request: NextRequest
): NextResponse | null {
  if (!assertSameOrigin(request)) {
    return NextResponse.json(
      { ok: false, error: "Invalid request origin." },
      { status: 403 }
    );
  }
  return null;
}

export function handleAuthRouteError(error: unknown): NextResponse {
  if (error instanceof AuthError) {
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: error.status }
    );
  }
  if (error instanceof ZodError) {
    const firstIssue = error.issues[0];
    return NextResponse.json(
      {
        ok: false,
        error: firstIssue?.message || "Invalid input fields.",
        issues: error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 400 }
    );
  }
  if (error instanceof SyntaxError) {
    return NextResponse.json(
      { ok: false, error: "Malformed JSON request body." },
      { status: 400 }
    );
  }
  console.error("[AuthRouteError]", error);
  return NextResponse.json(
    { ok: false, error: "An unexpected authentication error occurred." },
    { status: 500 }
  );
}
