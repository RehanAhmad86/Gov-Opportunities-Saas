import { getPlanEntitlements } from "@/config/billing/plan-entitlements";
import { getEffectivePlanTier } from "@/lib/auth/entitlements";
import type { AuthUserDTO } from "@/types/auth";
import type {
  OpportunityDetailDTO,
  OpportunityListItemDTO,
  PaginationMeta,
  ServiceProviderDTO,
} from "@/types/cat01-discovery";

export const FREE_PREVIEW_LIMIT = 5;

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

export function resolvePreviewWindow(params: {
  requestedPage: number;
  requestedLimit: number;
  user: AuthUserDTO | null;
  kind?: "finder" | "localHelp";
}): PreviewWindowResult {
  const isPaid = hasPaidPlanAccess(params.user);
  const entitlements = getPlanEntitlements(getEffectivePlanTier(params.user));

  const configuredMaxPerPage =
    params.kind === "localHelp"
      ? entitlements.localHelpMaxPerPage
      : entitlements.finderMaxPerPage;
  const configuredMaxPages =
    params.kind === "localHelp"
      ? entitlements.localHelpMaxPages
      : entitlements.finderMaxPages;

  if (!isPaid) {
    return {
      page: 1,
      limit: FREE_PREVIEW_LIMIT,
      isLockedPreview: true,
      maxPages: 1,
    };
  }

  const maxPerPage = Math.max(1, configuredMaxPerPage);
  const safeLimit = Math.min(Math.max(1, params.requestedLimit), maxPerPage);
  const safePage =
    configuredMaxPages > 0
      ? Math.min(Math.max(1, params.requestedPage), configuredMaxPages)
      : Math.max(1, params.requestedPage);

  return {
    page: safePage,
    limit: safeLimit,
    isLockedPreview: false,
    maxPages: configuredMaxPages,
  };
}

export function buildLockedPreviewPagination(params: {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  user: AuthUserDTO | null;
}) {
  const isLocked = !hasPaidPlanAccess(params.user);
  const effectiveTotalPages = isLocked ? Math.min(1, params.totalPages) : params.totalPages;
  const shownCount = isLocked
    ? Math.min(FREE_PREVIEW_LIMIT, params.total)
    : params.total;

  return {
    page: isLocked ? 1 : params.page,
    limit: isLocked ? FREE_PREVIEW_LIMIT : params.limit,
    total: params.total,
    totalPages: effectiveTotalPages,
    shownCount,
    hiddenCount: Math.max(0, params.total - shownCount),
    hasNextPage: !isLocked && params.page < effectiveTotalPages,
    hasPrevPage: !isLocked && params.page > 1,
    isGuestPreview: !params.user,
    isLockedPreview: isLocked,
  };
}

/**
 * Strips comprehensive filter parameters on the server for guests and unpaid
 * free users so hand-crafted URLs or API requests cannot bypass the locked
 * filter bar. Only `q` (which passes through the 1-time trial search gate) is preserved.
 */
export function sanitizeDiscoveryParamsForTier(
  raw: Record<string, string | undefined>,
  user: AuthUserDTO | null
): Record<string, string | undefined> {
  if (hasPaidPlanAccess(user)) {
    return raw;
  }

  const sanitized: Record<string, string | undefined> = {
    page: "1",
    limit: String(FREE_PREVIEW_LIMIT),
  };

  if (typeof raw.q === "string" && raw.q.trim().length > 0) {
    sanitized.q = raw.q.trim().slice(0, 120);
  }

  return sanitized;
}

export function redactOpportunityListItem<T extends OpportunityListItemDTO>(
  item: T,
  user: AuthUserDTO | null
): T {
  if (hasPaidPlanAccess(user)) {
    return item;
  }

  return {
    ...item,
    summary: null,
    officialApplicationUrl: null,
    officialSourceUrl: "",
    keyFacts: [],
    tags: [],
    isLockedPreview: true,
  };
}

export function redactServiceProvider<T extends ServiceProviderDTO>(
  provider: T,
  user: AuthUserDTO | null
): T {
  if (hasPaidPlanAccess(user)) {
    return provider;
  }

  return {
    ...provider,
    geography: {
      state: provider.geography.state,
      county: provider.geography.county,
      city: null,
      zip: null,
      address: null,
    },
    phone: null,
    notes: null,
    officialUrl: "",
    isLockedPreview: true,
  };
}

export function redactOpportunityDetail(
  detail: OpportunityDetailDTO,
  user: AuthUserDTO | null
): OpportunityDetailDTO {
  if (hasPaidPlanAccess(user)) {
    return detail;
  }

  const eligibilityRulesCount =
    (detail.eligibility?.criteria?.length ?? 0) +
    (detail.eligibility?.incomeRequirements ? 1 : 0) +
    (detail.eligibility?.summary ? 1 : 0);

  return {
    ...detail,
    summary: detail.summary,
    description: null,
    eligibility: detail.eligibility?.summary
      ? {
          summary: detail.eligibility.summary,
          criteria: [],
          incomeRequirements: null,
        }
      : null,
    requiredDocuments: [],
    applicationProcedure: [],
    structuredTables: [],
    notices: [],
    categorySpecificData: null,
    officialApplicationUrl: null,
    officialSourceUrl: "",
    keyFacts: [],
    tags: detail.tags ?? [],
    linkedProviders: [],
    alnFunding: [],
    relatedAlerts: [],
    isLockedPreview: true,
    lockedCounts: {
      docsCount: detail.requiredDocuments.length,
      stepsCount: detail.applicationProcedure.length,
      rulesCount: eligibilityRulesCount,
      tablesCount: detail.structuredTables.length,
      providersCount: detail.linkedProviders.length,
    },
  };
}

export function redactCategoryListingData<
  TItem extends OpportunityListItemDTO,
  TData extends {
    items: TItem[];
    pagination: PaginationMeta;
  }
>(data: TData, user: AuthUserDTO | null): TData {
  if (hasPaidPlanAccess(user)) {
    return data;
  }

  const cappedItems = data.items
    .slice(0, FREE_PREVIEW_LIMIT)
    .map((item) => redactOpportunityListItem(item, user));

  const realTotalPages = Math.max(
    1,
    data.pagination.totalPages ||
      Math.ceil(data.pagination.total / FREE_PREVIEW_LIMIT)
  );
  const currentPage = Math.min(
    Math.max(1, data.pagination.page),
    realTotalPages
  );

  return {
    ...data,
    items: cappedItems,
    pagination: {
      page: currentPage,
      limit: FREE_PREVIEW_LIMIT,
      total: data.pagination.total,
      totalPages: realTotalPages,
      shownCount: cappedItems.length,
      hiddenCount: Math.max(0, data.pagination.total - cappedItems.length),
      hasNextPage: currentPage < realTotalPages,
      hasPrevPage: currentPage > 1,
      isGuestPreview: !user,
      isLockedPreview: true,
    },
  };
}

export function redactProviderListingData<
  TProvider extends ServiceProviderDTO,
  TData extends {
    items: TProvider[];
    pagination: PaginationMeta;
  }
>(data: TData, user: AuthUserDTO | null): TData {
  if (hasPaidPlanAccess(user)) {
    return data;
  }

  const cappedItems = data.items
    .slice(0, FREE_PREVIEW_LIMIT)
    .map((provider) => redactServiceProvider(provider, user));

  return {
    ...data,
    items: cappedItems,
    pagination: buildLockedPreviewPagination({
      page: 1,
      limit: FREE_PREVIEW_LIMIT,
      total: data.pagination.total,
      totalPages: data.pagination.totalPages,
      user,
    }),
  };
}
