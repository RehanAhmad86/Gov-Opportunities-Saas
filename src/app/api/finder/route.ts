import { NextRequest, NextResponse } from "next/server";
import { hasPaidPlanAccess } from "@/lib/auth/content-access";
import { getSearchTrialStatus } from "@/lib/auth/search-gate";
import { getCurrentUser } from "@/lib/auth/session";
import { parseFinderQuery } from "@/lib/validation/platform-query-params";
import { queryCrossCategoryFinder } from "@/services/platform/discovery-hub.service";

export async function GET(request: NextRequest) {
  try {
    const user = (await getCurrentUser(request))?.user ?? null;
    const isPaid = hasPaidPlanAccess(user);
    const raw = Object.fromEntries(request.nextUrl.searchParams.entries());
    const filters = parseFinderQuery(raw);

    const searchTrial = await getSearchTrialStatus();

    const data = await queryCrossCategoryFinder(filters);

    return NextResponse.json({
      ok: true,
      filters,
      items: data.items,
      pagination: {
        ...data.pagination,
        isLockedPreview: false,
      },
      categoryCounts: data.categoryCounts,
      isLockedPreview: false,
      isPaid,
      searchTrial,
    });
  } catch (err) {
    console.error("[GET /api/finder]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query unified government opportunity finder." },
      { status: 500 }
    );
  }
}
