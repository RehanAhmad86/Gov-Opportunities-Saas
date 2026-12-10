import { NextResponse, type NextRequest } from "next/server";
import {
  buildAuthRequestContext,
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { requireAdmin } from "@/lib/auth/session";
import { runScheduledAlertDigestBatch } from "@/services/notifications/digest-matcher.service";

export const maxDuration = 120;

export async function POST(request: NextRequest) {
  const csrfRejection = rejectCrossOriginMutation(request);
  if (csrfRejection) return csrfRejection;

  try {
    await requireAdmin(request);
    const ctx = buildAuthRequestContext(request);

    const body = (await request.json().catch(() => ({}))) as {
      dryRun?: boolean;
    };

    const result = await runScheduledAlertDigestBatch({
      dryRun: Boolean(body.dryRun),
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
