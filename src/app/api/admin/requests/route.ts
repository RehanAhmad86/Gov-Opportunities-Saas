import { NextResponse, type NextRequest } from "next/server";
import { handleAuthRouteError } from "@/lib/auth/route-helpers";
import { requireAdmin } from "@/lib/auth/session";
import {
  CONCIERGE_REQUEST_STATUSES,
  type ConciergeRequestStatus,
} from "@/models/MissingGrantRequest";
import { listAdminMissingGrantRequests } from "@/services/concierge/missing-grant-request.service";

const VALID_STATUSES = new Set<string>(CONCIERGE_REQUEST_STATUSES);

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const statusParam = request.nextUrl.searchParams.get("status") ?? "all";
    const status: ConciergeRequestStatus | "all" =
      statusParam !== "all" && VALID_STATUSES.has(statusParam)
        ? (statusParam as ConciergeRequestStatus)
        : "all";

    const requests = await listAdminMissingGrantRequests({ status });
    return NextResponse.json({ ok: true, requests });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
