import { NextRequest, NextResponse } from "next/server";
import {
  FREE_PREVIEW_LIMIT,
  hasPaidPlanAccess,
  redactOpportunityListItem,
  sanitizeDiscoveryParamsForTier,
} from "@/lib/auth/content-access";
import {
  attachGuestSearchCookie,
  checkAndConsumeTrialSearch,
  GUEST_SEARCH_COOKIE_NAME,
} from "@/lib/auth/search-gate";
import { getCurrentUser } from "@/lib/auth/session";
import { AlertsHubQuerySchema } from "@/lib/validation/platform-query-params";
import { queryAllAlertsDeadlinesAndFunding } from "@/services/platform/discovery-hub.service";

export async function GET(request: NextRequest) {
  try {
    const user = (await getCurrentUser(request))?.user ?? null;
    const isPaid = hasPaidPlanAccess(user);
    const raw = Object.fromEntries(request.nextUrl.searchParams.entries());
    const effectiveRaw = sanitizeDiscoveryParamsForTier(raw, user);
    const parsed = AlertsHubQuerySchema.parse(effectiveRaw);

    const effectiveParsed = isPaid
      ? parsed
      : {
          category: "",
          agencySlug: "",
          q: parsed.q,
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
            "Your 1 free trial search has already been used. Unlock a plan for unlimited deadline and policy alert searches.",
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

    const data = await queryAllAlertsDeadlinesAndFunding(effectiveParsed);
    const upcomingDeadlines = isPaid
      ? data.upcomingDeadlines
      : data.upcomingDeadlines
          .slice(0, FREE_PREVIEW_LIMIT)
          .map((item) => redactOpportunityListItem(item, user));

    const alerts = isPaid
      ? data.alerts
      : data.alerts.slice(0, FREE_PREVIEW_LIMIT).map((a) => ({
          ...a,
          abstractText: null,
          htmlUrl: "",
        }));

    const topAlnFunding = isPaid
      ? data.topAlnFunding
      : data.topAlnFunding.slice(0, FREE_PREVIEW_LIMIT);

    const pagination = isPaid
      ? data.pagination
      : {
          ...data.pagination,
          page: 1,
          limit: FREE_PREVIEW_LIMIT,
          totalPages: data.pagination.total > 0 ? 1 : 0,
          hasNextPage: false,
          hasPrevPage: false,
          isLockedPreview: true,
        };

    const response = NextResponse.json({
      ok: true,
      ...data,
      upcomingDeadlines,
      alerts,
      topAlnFunding,
      pagination,
      isLockedPreview: !isPaid,
      searchTrial: searchGate.status,
    });

    if (!user && searchGate.consumedNow) {
      attachGuestSearchCookie(response, searchGate.status.used, request);
    }

    return response;
  } catch (err) {
    console.error("[GET /api/alerts/overview]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to load deadlines and Federal Register notices." },
      { status: 500 }
    );
  }
}
