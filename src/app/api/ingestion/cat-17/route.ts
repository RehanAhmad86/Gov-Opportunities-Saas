import { NextRequest, NextResponse } from "next/server";
import { runCategory17Sync } from "@/services/ingestion/connectors/cat-17/run-cat17-sync";
import type { BatchNumber } from "@/services/ingestion/lib/run-category-sync";

export async function POST(request: NextRequest) {
  const expectedSecret = process.env.INGESTION_ADMIN_SECRET?.trim();
  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!expectedSecret || token !== expectedSecret) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  let body: { dryRun?: boolean; source?: string; batch?: number } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    body = {};
  }

  const batchFilter =
    body.batch === 1 || body.batch === 2 || body.batch === 3 || body.batch === 4
      ? (body.batch as BatchNumber)
      : undefined;

  const results = await runCategory17Sync({
    dryRun: Boolean(body.dryRun),
    sourceFilter: typeof body.source === "string" ? body.source : undefined,
    batchFilter,
  });

  return NextResponse.json({ ok: true, results });
}

