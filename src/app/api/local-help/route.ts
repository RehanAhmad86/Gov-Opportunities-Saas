import { NextRequest, NextResponse } from "next/server";
import {
  buildLockedPreviewPagination,
  FREE_PREVIEW_LIMIT,
  hasPaidPlanAccess,
  redactServiceProvider,
  resolvePreviewWindow,
  sanitizeDiscoveryParamsForTier,
} from "@/lib/auth/content-access";
import {
  attachGuestSearchCookie,
  checkAndConsumeTrialSearch,
  GUEST_SEARCH_COOKIE_NAME,
} from "@/lib/auth/search-gate";
import { getCurrentUser } from "@/lib/auth/session";
import { LocalHelpQuerySchema } from "@/lib/validation/platform-query-params";
import { queryAllServiceProviders } from "@/services/platform/discovery-hub.service";

export async function GET(request: NextRequest) {
  try {
    const user = (await getCurrentUser(request))?.user ?? null;
    const isPaid = hasPaidPlanAccess(user);
    const raw = Object.fromEntries(request.nextUrl.searchParams.entries());
    const effectiveRaw = sanitizeDiscoveryParamsForTier(raw, user);
    const parsed = LocalHelpQuerySchema.parse(effectiveRaw);

    const win = resolvePreviewWindow({
      requestedPage: parsed.page,
      requestedLimit: parsed.limit,
      user,
      kind: "localHelp",
    });

    const effectiveParsed = isPaid
      ? { ...parsed, page: win.page, limit: win.limit }
      : {
          q: parsed.q,
          state: "",
          category: "",
          sourceClassification: "" as const,
          openOnly: false,
          page: 1,
          limit: FREE_PREVIEW_LIMIT,
        };

    const searchGate = await checkAndConsumeTrialSearch({
      query: effectiveParsed.q,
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
            "Your 1 free trial search has already been used. Unlock a plan for unlimited local help directory searches.",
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

    const data = await queryAllServiceProviders(effectiveParsed);
    const items = data.items
      .slice(0, isPaid ? data.items.length : FREE_PREVIEW_LIMIT)
      .map((item) => redactServiceProvider(item, user));

    const pagination = buildLockedPreviewPagination({
      page: effectiveParsed.page,
      limit: effectiveParsed.limit,
      total: data.pagination.total,
      totalPages: data.pagination.totalPages,
      user,
    });

    const response = NextResponse.json({
      ok: true,
      filters: effectiveParsed,
      items,
      pagination,
      facets: data.facets,
      isLockedPreview: !isPaid,
      searchTrial: searchGate.status,
    });

    if (!user && searchGate.consumedNow) {
      attachGuestSearchCookie(response, searchGate.status.used, request);
    }

    return response;
  } catch (err) {
    console.error("[GET /api/local-help]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query local help & community providers." },
      { status: 500 }
    );
  }
}
