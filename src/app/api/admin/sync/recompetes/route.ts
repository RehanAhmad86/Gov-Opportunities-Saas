import { NextResponse, type NextRequest } from "next/server";
import {
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { requireAdmin } from "@/lib/auth/session";
import { runAdminRecompeteSync } from "@/services/admin/admin-sync.service";

export const maxDuration = 300;

export async function POST(request: NextRequest) {
  const csrfRejection = rejectCrossOriginMutation(request);
  if (csrfRejection) return csrfRejection;

  try {
    await requireAdmin(request);

    const body = (await request.json().catch(() => ({}))) as {
      dryRun?: boolean;
      minDaysOut?: number;
      maxDaysOut?: number;
      maxContracts?: number;
    };

    const result = await runAdminRecompeteSync({
      dryRun: Boolean(body.dryRun),
      minDaysOut:
        typeof body.minDaysOut === "number" ? body.minDaysOut : undefined,
      maxDaysOut:
        typeof body.maxDaysOut === "number" ? body.maxDaysOut : undefined,
      maxContracts:
        typeof body.maxContracts === "number" ? body.maxContracts : undefined,
    });

    if (result.skippedAlreadyRunning) {
      return NextResponse.json(
        {
          ok: false,
          error: "A USAspending Re-compete Radar sync job is already running.",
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
