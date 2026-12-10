import { NextResponse, type NextRequest } from "next/server";
import {
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { requireAdmin } from "@/lib/auth/session";
import { runAdminFoundationsSync } from "@/services/admin/admin-sync.service";

export const maxDuration = 300;

export async function POST(request: NextRequest) {
  const csrfRejection = rejectCrossOriginMutation(request);
  if (csrfRejection) return csrfRejection;

  try {
    await requireAdmin(request);

    const body = (await request.json().catch(() => ({}))) as {
      dryRun?: boolean;
      perStateLimit?: number;
      enrichLimit?: number;
    };

    const result = await runAdminFoundationsSync({
      dryRun: Boolean(body.dryRun),
      perStateLimit:
        typeof body.perStateLimit === "number" ? body.perStateLimit : undefined,
      enrichLimit:
        typeof body.enrichLimit === "number" ? body.enrichLimit : undefined,
    });

    if (result.skippedAlreadyRunning) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "A ProPublica 50-State Foundations sync job is already running.",
          ...result,
        },
        { status: 409 }
      );
    }

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
