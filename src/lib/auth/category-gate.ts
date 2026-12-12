import { NextResponse, type NextRequest } from "next/server";
import { hasPaidPlanAccess } from "@/lib/auth/content-access";
import {
  checkAndConsumeTrialSearch,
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
    const raw = searchParamsToRecord(params.request.nextUrl.searchParams);
    const filters = params.parseFilters(raw);
    const searchGate = await checkAndConsumeTrialSearch();
    const result = await params.queryFn(filters);

    return NextResponse.json({
      ok: true,
      filters,
      ...result,
      isLockedPreview: false,
      searchTrial: searchGate.status,
    });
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
    const raw = searchParamsToRecord(params.request.nextUrl.searchParams);
    const parsed = params.parseQuery(raw);
    const searchGate = await checkAndConsumeTrialSearch();
    const result = await params.queryFn(parsed);

    return NextResponse.json({
      ok: true,
      ...result,
      isLockedPreview: false,
      searchTrial: searchGate.status,
    });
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
  const raw = searchParamsToRecord(params.searchParams);
  const filters = params.parseFilters(raw);
  const searchGate = await checkAndConsumeTrialSearch();

  return {
    user,
    isPaid,
    isGuest: !user,
    filters,
    providerLimit: 18,
    searchTrial: searchGate.status,
    searchBlocked: false,
  };
}
