import { NextResponse, type NextRequest } from "next/server";
import {
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { requireAdmin } from "@/lib/auth/session";
import {
  isValidCategoryCode,
  runAdminCategorySync,
} from "@/services/admin/admin-sync.service";
import type { BatchNumber } from "@/services/ingestion/lib/run-category-sync";

export const maxDuration = 300;

export async function POST(request: NextRequest) {
  const csrfRejection = rejectCrossOriginMutation(request);
  if (csrfRejection) return csrfRejection;

  try {
    await requireAdmin(request);

    const body = (await request.json().catch(() => ({}))) as {
      categoryCode?: string;
      batch?: number;
      dryRun?: boolean;
      source?: string;
    };

    const categoryCode = String(body.categoryCode ?? "").trim();
    if (!isValidCategoryCode(categoryCode)) {
      return NextResponse.json(
        { ok: false, error: "Invalid category code (expected 01-17)." },
        { status: 400 }
      );
    }

    const batch: BatchNumber | undefined =
      body.batch === 1 ||
      body.batch === 2 ||
      body.batch === 3 ||
      body.batch === 4
        ? body.batch
        : undefined;

    const results = await runAdminCategorySync({
      categoryCode,
      batch,
      dryRun: Boolean(body.dryRun),
      sourceFilter:
        typeof body.source === "string" && body.source.trim()
          ? body.source.trim()
          : undefined,
    });

    return NextResponse.json({
      ok: true,
      categoryCode,
      batch: batch ?? "all",
      dryRun: Boolean(body.dryRun),
      results,
    });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
