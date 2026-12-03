import { NextRequest, NextResponse } from "next/server";
import {
  buildGuestAwarePagination,
  resolveDiscoveryWindow,
} from "@/lib/auth/guest-limits";
import { getCurrentUser } from "@/lib/auth/session";
import { parseFinderQuery } from "@/lib/validation/platform-query-params";
import { queryCrossCategoryFinder } from "@/services/platform/discovery-hub.service";

export async function GET(request: NextRequest) {
  try {
    const raw = Object.fromEntries(request.nextUrl.searchParams.entries());
    const parsedFilters = parseFinderQuery(raw);
    const session = await getCurrentUser(request);

    const { isGuest, effectiveLimit, effectivePage } = resolveDiscoveryWindow(
      session?.user ?? null,
      "finder",
      parsedFilters.page,
      parsedFilters.limit
    );

    const effectiveFilters = {
      ...parsedFilters,
      page: effectivePage,
      limit: effectiveLimit,
    };

    const data = await queryCrossCategoryFinder(effectiveFilters);
    const gated = buildGuestAwarePagination(
      data.pagination,
      isGuest,
      data.items.length
    );

    return NextResponse.json(
      {
        ok: true,
        filters: effectiveFilters,
        items: data.items,
        pagination: gated.pagination,
        categoryCounts: data.categoryCounts,
        guestLimited: gated.guestLimited,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[GET /api/finder]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to run cross-category aid matcher." },
      { status: 500 }
    );
  }
}
