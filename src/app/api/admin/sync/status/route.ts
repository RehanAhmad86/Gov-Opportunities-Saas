import { NextResponse, type NextRequest } from "next/server";
import { handleAuthRouteError } from "@/lib/auth/route-helpers";
import { requireAdmin } from "@/lib/auth/session";
import { getAdminSyncOverview } from "@/services/admin/admin-sync.service";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const overview = await getAdminSyncOverview();
    return NextResponse.json({ ok: true, ...overview });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
