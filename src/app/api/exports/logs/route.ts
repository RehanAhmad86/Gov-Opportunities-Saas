import { NextResponse } from "next/server";
import {
  getUserEntitlementSummary,
  refreshUsageWindowIfExpired,
} from "@/lib/auth/entitlements";
import { AuthError, getCurrentUser } from "@/lib/auth/session";
import { handleAuthRouteError } from "@/lib/auth/route-helpers";
import { listUserExportLogs } from "@/services/exports/export-orchestrator.service";

export async function GET() {
  try {
    const initial = await getCurrentUser();
    if (!initial) {
      throw new AuthError("Please sign in to view export logs.", 401);
    }

    await refreshUsageWindowIfExpired(initial.user.id);
    const refreshed = (await getCurrentUser()) ?? initial;
    const { entitlements } = getUserEntitlementSummary(refreshed.user);
    const logs = await listUserExportLogs(refreshed.user.id, 25);

    return NextResponse.json({
      ok: true,
      quotas: {
        pdfBriefsUsed: refreshed.user.usage.pdfBriefsUsedThisWindow,
        pdfBriefsMax: entitlements.pdfBriefsPerMonth,
        pdfReportsUsed: refreshed.user.usage.pdfReportsUsedThisWindow,
        pdfReportsMax: entitlements.pdfReportsPerMonth,
        pdfComparesUsed: refreshed.user.usage.pdfComparesUsedThisWindow,
        pdfComparesMax: entitlements.pdfComparesPerMonth,
        windowEndsAt: refreshed.user.usage.windowEndsAt,
      },
      logs,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return handleAuthRouteError(error);
    }
    return NextResponse.json(
      { ok: false, error: "Unable to load export history." },
      { status: 500 }
    );
  }
}
