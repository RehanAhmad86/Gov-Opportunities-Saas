import { cookies, headers } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import {
  FREE_PREVIEW_LIMIT,
  hasPaidPlanAccess,
  redactCategoryListingData,
  redactProviderListingData,
  sanitizeDiscoveryParamsForTier,
} from "@/lib/auth/content-access";
import {
  attachGuestSearchCookie,
  checkAndConsumeTrialSearch,
  GUEST_SEARCH_COOKIE_NAME,
  type SearchTrialStatusDTO,
} from "@/lib/auth/search-gate";
import { getCurrentUser } from "@/lib/auth/session";
import type {
  OpportunityListItemDTO,
  PaginationMeta,
  ServiceProviderDTO,
} from "@/types/cat01-discovery";

type RawQueryRecord = Record<string, string | undefined>;

export function searchParamsToRecord(
  sp: URLSearchParams | Record<string, string | string[] | undefined>
): RawQueryRecord {
  if (sp instanceof URLSearchParams) {
    const out: RawQueryRecord = {};
    sp.forEach((value, key) => {
      out[key] = value;
    });
    return out;
  }

  const out: RawQueryRecord = {};
  for (const [key, value] of Object.entries(sp)) {
    if (typeof value === "string") {
      out[key] = value;
    } else if (Array.isArray(value) && typeof value[0] === "string") {
      out[key] = value[0];
    }
  }
  return out;
}

export async function handleGatedCategoryOpportunitiesRequest<
  TFilters extends { q?: string; page: number; limit: number },
  TItem extends OpportunityListItemDTO,
  TData extends {
    items: TItem[];
    pagination: PaginationMeta;
  }
>(params: {
  request: NextRequest;
  parseFilters: (raw: RawQueryRecord) => TFilters;
  queryFn: (filters: TFilters) => Promise<TData>;
  errorLabel: string;
}): Promise<NextResponse> {
  try {
    const user = (await getCurrentUser(params.request))?.user ?? null;
    const isPaid = hasPaidPlanAccess(user);
    const raw = searchParamsToRecord(params.request.nextUrl.searchParams);
    const effectiveRaw = sanitizeDiscoveryParamsForTier(raw, user);
    if (!isPaid && raw.page) {
      const parsedPage = Number.parseInt(raw.page, 10);
      if (Number.isFinite(parsedPage) && parsedPage > 1) {
        effectiveRaw.page = String(Math.min(parsedPage, 500));
      }
    }
    const filters = params.parseFilters(effectiveRaw);

    if (!isPaid) {
      filters.limit = FREE_PREVIEW_LIMIT;
      filters.page = Math.min(Math.max(1, filters.page), 500);
    }

    const searchGate = await checkAndConsumeTrialSearch({
      query: filters.q ?? "",
      user,
      guestCookieValue: params.request.cookies.get(GUEST_SEARCH_COOKIE_NAME)?.value,
      headerSource: params.request.headers,
    });

    if (!searchGate.allowed) {
      const blockedRes = NextResponse.json(
        {
          ok: false,
          code: "SEARCH_TRIAL_USED",
          error:
            "Your 1 free trial search has already been used. Unlock a plan for unlimited searches and full program filters.",
          searchTrial: searchGate.status,
          isLockedPreview: true,
        },
        { status: 403 }
      );
      if (!user) {
        attachGuestSearchCookie(
          blockedRes,
          searchGate.status.used,
          params.request
        );
      }
      return blockedRes;
    }

    const rawResult = await params.queryFn(filters);
    const result = redactCategoryListingData(rawResult, user);

    const response = NextResponse.json({
      ok: true,
      filters,
      ...result,
      isLockedPreview: !isPaid,
      searchTrial: searchGate.status,
    });

    if (!user && searchGate.consumedNow) {
      attachGuestSearchCookie(response, searchGate.status.used, params.request);
    }

    return response;
  } catch (err) {
    console.error(`[GET ${params.errorLabel}]`, err);
    return NextResponse.json(
      { ok: false, error: `Failed to query ${params.errorLabel}.` },
      { status: 500 }
    );
  }
}

export async function handleGatedCategoryProvidersRequest<
  TParsed extends { q?: string; page: number; limit: number },
  TProvider extends ServiceProviderDTO,
  TData extends {
    items: TProvider[];
    pagination: PaginationMeta;
  }
>(params: {
  request: NextRequest;
  parseQuery: (raw: RawQueryRecord) => TParsed;
  queryFn: (parsed: TParsed) => Promise<TData>;
  errorLabel: string;
}): Promise<NextResponse> {
  try {
    const user = (await getCurrentUser(params.request))?.user ?? null;
    const isPaid = hasPaidPlanAccess(user);
    const raw = searchParamsToRecord(params.request.nextUrl.searchParams);
    const effectiveRaw = sanitizeDiscoveryParamsForTier(raw, user);
    const parsed = params.parseQuery(effectiveRaw);

    if (!isPaid) {
      parsed.page = 1;
      parsed.limit = FREE_PREVIEW_LIMIT;
    }

    const searchGate = await checkAndConsumeTrialSearch({
      query: parsed.q ?? "",
      user,
      guestCookieValue: params.request.cookies.get(GUEST_SEARCH_COOKIE_NAME)?.value,
      headerSource: params.request.headers,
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
        attachGuestSearchCookie(
          blockedRes,
          searchGate.status.used,
          params.request
        );
      }
      return blockedRes;
    }

    const rawResult = await params.queryFn(parsed);
    const result = redactProviderListingData(rawResult, user);

    const response = NextResponse.json({
      ok: true,
      ...result,
      isLockedPreview: !isPaid,
      searchTrial: searchGate.status,
    });

    if (!user && searchGate.consumedNow) {
      attachGuestSearchCookie(response, searchGate.status.used, params.request);
    }

    return response;
  } catch (err) {
    console.error(`[GET ${params.errorLabel}]`, err);
    return NextResponse.json(
      { ok: false, error: `Failed to query ${params.errorLabel}.` },
      { status: 500 }
    );
  }
}

export async function prepareGatedCategorySsrContext<
  TFilters extends { q?: string; page: number; limit: number }
>(params: {
  searchParams: Record<string, string | string[] | undefined>;
  parseFilters: (raw: RawQueryRecord) => TFilters;
}): Promise<{
  user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>["user"] | null;
  isPaid: boolean;
  isGuest: boolean;
  filters: TFilters;
  providerLimit: number;
  searchTrial: SearchTrialStatusDTO;
  searchBlocked: boolean;
}> {
  const user = (await getCurrentUser())?.user ?? null;
  const isPaid = hasPaidPlanAccess(user);
  const cookieStore = await cookies();
  const headerStore = await headers();

  const raw = searchParamsToRecord(params.searchParams);
  const effectiveRaw = sanitizeDiscoveryParamsForTier(raw, user);
  if (!isPaid && raw.page) {
    const parsedPage = Number.parseInt(raw.page, 10);
    if (Number.isFinite(parsedPage) && parsedPage > 1) {
      effectiveRaw.page = String(Math.min(parsedPage, 500));
    }
  }
  const filters = params.parseFilters(effectiveRaw);

  if (!isPaid) {
    filters.limit = FREE_PREVIEW_LIMIT;
    filters.page = Math.min(Math.max(1, filters.page), 500);
  }

  const searchGate = await checkAndConsumeTrialSearch({
    query: filters.q ?? "",
    user,
    guestCookieValue: cookieStore.get(GUEST_SEARCH_COOKIE_NAME)?.value,
    headerSource: headerStore,
  });

  const searchBlocked = Boolean(filters.q && !searchGate.allowed);
  if (searchBlocked) {
    filters.q = "";
  }

  return {
    user,
    isPaid,
    isGuest: !user,
    filters,
    providerLimit: isPaid ? 18 : FREE_PREVIEW_LIMIT,
    searchTrial: searchGate.status,
    searchBlocked,
  };
}
