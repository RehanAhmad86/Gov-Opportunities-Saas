import { NextResponse, type NextRequest } from "next/server";
import {
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { requireAdmin } from "@/lib/auth/session";
import { runAdminChallengesSync } from "@/services/admin/admin-sync.service";

export const maxDuration = 300;

export async function POST(request: NextRequest) {
  const csrfRejection = rejectCrossOriginMutation(request);
  if (csrfRejection) return csrfRejection;

  try {
    await requireAdmin(request);

    const body = (await request.json().catch(() => ({}))) as {
      dryRun?: boolean;
    };

    const result = await runAdminChallengesSync({
      dryRun: Boolean(body.dryRun),
    });

    if (result.skippedAlreadyRunning) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "A Federal Prize Challenges sync job is already running.",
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
