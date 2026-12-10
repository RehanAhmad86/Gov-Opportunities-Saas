import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { handleAuthRouteError } from "@/lib/auth/route-helpers";
import { requireAdmin } from "@/lib/auth/session";
import {
  syncSamRfpsFromFeed,
  syncSamRfpsViaApi,
} from "@/services/rfps/sam-rfp-sync.service";

export const maxDuration = 300;

function matchesSecret(
  provided: string | undefined,
  expected: string | undefined
): boolean {
  if (!provided || !expected || provided.length !== expected.length) {
    return false;
  }
  return timingSafeEqual(
    Buffer.from(provided, "utf8"),
    Buffer.from(expected, "utf8")
  );
}

function hasValidCronAuth(request: NextRequest): boolean {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const ingestionSecret = process.env.INGESTION_ADMIN_SECRET?.trim();
  const bearer = request.headers
    .get("authorization")
    ?.replace(/^Bearer\s+/i, "")
    .trim();
  const headerSecret = request.headers.get("x-cron-secret")?.trim();

  return (
    matchesSecret(bearer, cronSecret) ||
    matchesSecret(headerSecret, cronSecret) ||
    matchesSecret(bearer, ingestionSecret) ||
    matchesSecret(headerSecret, ingestionSecret)
  );
}

async function handleSyncRequest(
  request: NextRequest,
  dryRun: boolean,
  mode: "api" | "csv",
  lookbackDays?: number
) {
  try {
    if (!hasValidCronAuth(request)) {
      await requireAdmin(request);
    }

    const result =
      mode === "api"
        ? await syncSamRfpsViaApi({ dryRun, lookbackDays })
        : await syncSamRfpsFromFeed({ dryRun });
    if (result.skippedAlreadyRunning) {
      return NextResponse.json(
        {
          ok: false,
          error: "A SAM.gov RFP sync job is already running.",
          ...result,
        },
        { status: 409 }
      );
    }

    return NextResponse.json({ ok: true, mode, ...result });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as {
    dryRun?: boolean;
    mode?: "api" | "csv";
    lookbackDays?: number;
  };
  const mode = body.mode === "api" ? "api" : "csv";
  return handleSyncRequest(request, Boolean(body.dryRun), mode, body.lookbackDays);
}

export async function GET(request: NextRequest) {
  const dryRun = request.nextUrl.searchParams.get("dryRun") === "true";
  const mode =
    request.nextUrl.searchParams.get("mode") === "api" ? "api" : "csv";
  const lookbackRaw = Number(request.nextUrl.searchParams.get("days"));
  const lookbackDays = Number.isFinite(lookbackRaw) && lookbackRaw > 0 ? lookbackRaw : undefined;
  return handleSyncRequest(request, dryRun, mode, lookbackDays);
}
