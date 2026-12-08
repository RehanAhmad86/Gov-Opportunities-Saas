import { NextRequest, NextResponse } from "next/server";
import {
  buildLockedPreviewPagination,
  FREE_PREVIEW_LIMIT,
  hasPaidPlanAccess,
  redactOpportunityListItem,
  resolvePreviewWindow,
  sanitizeDiscoveryParamsForTier,
} from "@/lib/auth/content-access";
import {
  attachGuestSearchCookie,
  checkAndConsumeTrialSearch,
  GUEST_SEARCH_COOKIE_NAME,
} from "@/lib/auth/search-gate";
import { getCurrentUser } from "@/lib/auth/session";
import { parseFinderQuery } from "@/lib/validation/platform-query-params";
import { queryCrossCategoryFinder } from "@/services/platform/discovery-hub.service";

export async function GET(request: NextRequest) {
  try {
    const user = (await getCurrentUser(request))?.user ?? null;
    const isPaid = hasPaidPlanAccess(user);
    const raw = Object.fromEntries(request.nextUrl.searchParams.entries());
    const effectiveRaw = sanitizeDiscoveryParamsForTier(raw, user);
    const filters = parseFinderQuery(effectiveRaw);

    const win = resolvePreviewWindow({
      requestedPage: filters.page,
      requestedLimit: filters.limit,
      user,
      kind: "finder",
    });

    const effectiveFilters = isPaid
      ? { ...filters, page: win.page, limit: win.limit }
      : {
          q: filters.q,
          state: "",
          stateOnly: false,
          audience: "" as const,
          goal: "all" as const,
          level: "" as const,
          grantsOnly: false,
          govOnly: false,
          page: 1,
          limit: FREE_PREVIEW_LIMIT,
        };

    const searchGate = await checkAndConsumeTrialSearch({
      query: effectiveFilters.q,
      user,
      guestCookieValue: request.cookies.get(GUEST_SEARCH_COOKIE_NAME)?.value,
      headerSource: request.headers,
    });

    if (!searchGate.allowed) {
      const blockedRes = NextResponse.json(
        {
          ok: false,
          code: "SEARCH_TRIAL_USED",
          error:
            "Your 1 free trial search has already been used. Unlock a plan for unlimited searches and comprehensive filters.",
          searchTrial: searchGate.status,
          isLockedPreview: true,
        },
        { status: 403 }
      );
      if (!user) {
        attachGuestSearchCookie(blockedRes, searchGate.status.used, request);
      }
      return blockedRes;
    }

    const data = await queryCrossCategoryFinder(effectiveFilters);
    const items = data.items
      .slice(0, isPaid ? data.items.length : FREE_PREVIEW_LIMIT)
      .map((item) => redactOpportunityListItem(item, user));

    const pagination = buildLockedPreviewPagination({
      page: effectiveFilters.page,
      limit: effectiveFilters.limit,
      total: data.pagination.total,
      totalPages: data.pagination.totalPages,
      user,
    });

    const response = NextResponse.json({
      ok: true,
      filters: effectiveFilters,
      items,
      pagination,
      categoryCounts: data.categoryCounts,
      isLockedPreview: !isPaid,
      searchTrial: searchGate.status,
    });

    if (!user && searchGate.consumedNow) {
      attachGuestSearchCookie(response, searchGate.status.used, request);
    }

    return response;
  } catch (err) {
    console.error("[GET /api/finder]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query unified government opportunity finder." },
      { status: 500 }
    );
  }
}
