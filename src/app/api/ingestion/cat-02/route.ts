import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { connectToDatabase } from "@/lib/db/mongodb";
import { IngestionRunModel } from "@/models/IngestionRun";
import { runCategory02Sync } from "@/services/ingestion/connectors/cat-02/run-cat02-sync";

function isAuthorized(request: NextRequest): boolean {
  const configuredSecret = process.env.INGESTION_ADMIN_SECRET;
  if (!configuredSecret) return false;

  const bearer = request.headers.get("authorization");
  const headerSecret = request.headers.get("x-ingestion-secret");
  const candidate = bearer?.startsWith("Bearer ")
    ? bearer.slice(7).trim()
    : headerSecret?.trim();

  if (!candidate || candidate.length !== configuredSecret.length) {
    return false;
  }

  return timingSafeEqual(
    Buffer.from(candidate, "utf8"),
    Buffer.from(configuredSecret, "utf8")
  );
}

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectToDatabase();
  const recentRuns = await IngestionRunModel.find({ category: "02" })
    .sort({ startedAt: -1 })
    .limit(15)
    .lean();

  return NextResponse.json({ ok: true, recentRuns });
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    dryRun?: boolean;
    source?: string;
    batch?: 1 | 2 | 3 | 4;
  };

  await connectToDatabase();
  const results = await runCategory02Sync({
    dryRun: Boolean(body.dryRun),
    sourceFilter: body.source,
    batchFilter: body.batch,
  });

  return NextResponse.json({ ok: true, results });
}
