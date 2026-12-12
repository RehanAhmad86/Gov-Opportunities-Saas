import { NextResponse, type NextRequest } from "next/server";
import {
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { requireAdmin } from "@/lib/auth/session";
import { runAdminUniversalSweep } from "@/services/admin/admin-sync.service";

export const maxDuration = 300;

export async function POST(request: NextRequest) {
  const csrfRejection = rejectCrossOriginMutation(request);
  if (csrfRejection) return csrfRejection;

  try {
    await requireAdmin(request);

    const body = (await request.json().catch(() => ({}))) as {
      dryRun?: boolean;
      includeGrantsGov?: boolean;
      includeSamAln?: boolean;
    };

    const result = await runAdminUniversalSweep({
      dryRun: Boolean(body.dryRun),
      includeGrantsGov: body.includeGrantsGov !== false,
      includeSamAln: body.includeSamAln !== false,
    });

    if (result.skippedAlreadyRunning) {
      return NextResponse.json(
        {
          ok: false,
          error: "A Universal Catch-All Sweep job is already running.",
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
