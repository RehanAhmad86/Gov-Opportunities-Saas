import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import {
  buildAuthRequestContext,
  handleAuthRouteError,
} from "@/lib/auth/route-helpers";
import { requireAdmin } from "@/lib/auth/session";
import { runScheduledAlertDigestBatch } from "@/services/notifications/digest-matcher.service";

function matchesSecret(provided: string | undefined, expected: string | undefined): boolean {
  if (!provided || !expected || provided.length !== expected.length) {
    return false;
  }
  return timingSafeEqual(
    Buffer.from(provided, "utf8"),
    Buffer.from(expected, "utf8")
  );
}

function hasValidCronAuth(request: NextRequest): boolean {
  const cronExpected =
    process.env.CRON_SECRET?.trim() ||
    process.env.INGESTION_ADMIN_SECRET?.trim();
  const bearer = request.headers
    .get("authorization")
    ?.replace(/^Bearer\s+/i, "")
    .trim();
  const headerSecret = request.headers.get("x-cron-secret")?.trim();

  return (
    matchesSecret(bearer, cronExpected) ||
    matchesSecret(headerSecret, cronExpected)
  );
}

export async function POST(request: NextRequest) {
  try {
    if (!hasValidCronAuth(request)) {
      await requireAdmin(request);
    }

    const ctx = buildAuthRequestContext(request);
    const body = (await request.json().catch(() => ({}))) as {
      dryRun?: boolean;
      targetUserId?: string;
    };

    const result = await runScheduledAlertDigestBatch({
      dryRun: Boolean(body.dryRun),
      targetUserId:
        typeof body.targetUserId === "string" && body.targetUserId.trim()
          ? body.targetUserId.trim()
          : undefined,
      baseUrl:
        process.env.NEXT_PUBLIC_APP_URL?.trim() ||
        ctx.originUrl ||
        "http://localhost:3000",
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
