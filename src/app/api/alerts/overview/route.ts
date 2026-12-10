import { NextRequest, NextResponse } from "next/server";
import { hasPaidPlanAccess } from "@/lib/auth/content-access";
import { getSearchTrialStatus } from "@/lib/auth/search-gate";
import { getCurrentUser } from "@/lib/auth/session";
import { AlertsHubQuerySchema } from "@/lib/validation/platform-query-params";
import { queryAllAlertsDeadlinesAndFunding } from "@/services/platform/discovery-hub.service";

export async function GET(request: NextRequest) {
  try {
    const user = (await getCurrentUser(request))?.user ?? null;
    const isPaid = hasPaidPlanAccess(user);
    const raw = Object.fromEntries(request.nextUrl.searchParams.entries());
    const parsed = AlertsHubQuerySchema.parse(raw);

    const searchTrial = await getSearchTrialStatus();

    const data = await queryAllAlertsDeadlinesAndFunding(parsed);

    return NextResponse.json({
      ok: true,
      ...data,
      pagination: {
        ...data.pagination,
        isLockedPreview: false,
      },
      isLockedPreview: false,
      isPaid,
      searchTrial,
    });
  } catch (err) {
    console.error("[GET /api/alerts/overview]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to load deadlines and Federal Register notices." },
      { status: 500 }
    );
  }
}
