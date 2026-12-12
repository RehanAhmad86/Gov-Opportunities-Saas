import { getPlanEntitlements } from "@/config/billing/plan-entitlements";
import { getEffectivePlanTier } from "@/lib/auth/entitlements";
import type { AuthUserDTO } from "@/types/auth";
import type {
  OpportunityDetailDTO,
  OpportunityListItemDTO,
  PaginationMeta,
  ServiceProviderDTO,
} from "@/types/cat01-discovery";

export const DEFAULT_DISCOVERY_LIMIT = 18;
export const MAX_DISCOVERY_LIMIT = 36;
export const MAX_DISCOVERY_PAGES = 500;

export function hasPaidPlanAccess(user: AuthUserDTO | null): boolean {
  const tier = getEffectivePlanTier(user);
  return tier !== "guest" && tier !== "free";
}

export interface PreviewWindowResult {
  page: number;
  limit: number;
  isLockedPreview: boolean;
  maxPages: number;
}

/**
 * Public opportunity & local help discovery is completely unrestricted across
 * all tiers; page size adapts cleanly within safe query bounds.
 */
export function resolvePreviewWindow(params: {
  requestedPage: number;
  requestedLimit: number;
  user: AuthUserDTO | null;
  kind?: "finder" | "localHelp";
}): PreviewWindowResult {
  const entitlements = getPlanEntitlements(getEffectivePlanTier(params.user));

  const configuredMaxPerPage =
    params.kind === "localHelp"
      ? entitlements.localHelpMaxPerPage
      : entitlements.finderMaxPerPage;
  const configuredMaxPages =
    params.kind === "localHelp"
      ? entitlements.localHelpMaxPages
      : entitlements.finderMaxPages;

  const maxPerPage = Math.max(DEFAULT_DISCOVERY_LIMIT, configuredMaxPerPage, MAX_DISCOVERY_LIMIT);
  const maxPages = Math.max(configuredMaxPages, MAX_DISCOVERY_PAGES);
  const safeLimit = Math.min(Math.max(1, params.requestedLimit), maxPerPage);
  const safePage = Math.min(Math.max(1, params.requestedPage), maxPages);

  return {
    page: safePage,
    limit: safeLimit,
    isLockedPreview: false,
    maxPages,
  };
}

export function buildLockedPreviewPagination(params: {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  user: AuthUserDTO | null;
}) {
  const effectiveTotalPages = Math.max(0, params.totalPages);
  return {
    page: params.page,
    limit: params.limit,
    total: params.total,
    totalPages: effectiveTotalPages,
    shownCount: params.total,
    hiddenCount: 0,
    hasNextPage: params.page < effectiveTotalPages,
    hasPrevPage: params.page > 1,
    isGuestPreview: !params.user,
    isLockedPreview: false,
  };
}

export function sanitizeDiscoveryParamsForTier(
  raw: Record<string, string | undefined>
): Record<string, string | undefined> {
  return raw;
}

export function redactOpportunityListItem<T extends OpportunityListItemDTO>(
  item: T
): T {
  return item.isLockedPreview ? { ...item, isLockedPreview: false } : item;
}

export function redactServiceProvider<T extends ServiceProviderDTO>(
  provider: T
): T {
  return provider.isLockedPreview
    ? { ...provider, isLockedPreview: false }
    : provider;
}

export function redactOpportunityDetail(
  detail: OpportunityDetailDTO
): OpportunityDetailDTO {
  return detail.isLockedPreview ? { ...detail, isLockedPreview: false } : detail;
}

export function redactCategoryListingData<
  TItem extends OpportunityListItemDTO,
  TData extends {
    items: TItem[];
    pagination: PaginationMeta;
  }
>(data: TData): TData {
  return {
    ...data,
    pagination: {
      ...data.pagination,
      isLockedPreview: false,
    },
  };
}

export function redactProviderListingData<
  TProvider extends ServiceProviderDTO,
  TData extends {
    items: TProvider[];
    pagination: PaginationMeta;
  }
>(data: TData): TData {
  return {
    ...data,
    pagination: {
      ...data.pagination,
      isLockedPreview: false,
    },
  };
}
