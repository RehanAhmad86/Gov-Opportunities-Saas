import { NextResponse, type NextRequest } from "next/server";
import {
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { requireAdmin } from "@/lib/auth/session";
import { runAdminStateGrantsSync } from "@/services/admin/admin-sync.service";

export const maxDuration = 300;

export async function POST(request: NextRequest) {
  const csrfRejection = rejectCrossOriginMutation(request);
  if (csrfRejection) return csrfRejection;

  try {
    await requireAdmin(request);

    const body = (await request.json().catch(() => ({}))) as {
      dryRun?: boolean;
      scope?: "all" | "ca" | "open_data";
    };

    const scope =
      body.scope === "ca" || body.scope === "open_data" ? body.scope : "all";

    const result = await runAdminStateGrantsSync({
      dryRun: Boolean(body.dryRun),
      scope,
    });

    if (result.skippedAlreadyRunning) {
      return NextResponse.json(
        {
          ok: false,
          error: "A State Grants Portal sync job is already running.",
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
