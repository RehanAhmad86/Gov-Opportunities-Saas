import { getUserEntitlementSummary } from "@/lib/auth/entitlements";
import type { AuthUserDTO } from "@/types/auth";
import type { PaginationMeta } from "@/types/cat01-discovery";

export function resolveDiscoveryWindow(
  user: AuthUserDTO | null,
  domain: "finder" | "localHelp",
  requestedPage: number,
  requestedLimit: number
): {
  isGuest: boolean;
  effectiveLimit: number;
  effectivePage: number;
  requestedBlockedPage: boolean;
} {
  const { isGuest, entitlements } = getUserEntitlementSummary(user);
  const maxPerPage =
    domain === "finder"
      ? entitlements.finderMaxPerPage
      : entitlements.localHelpMaxPerPage;
  const maxPages =
    domain === "finder"
      ? entitlements.finderMaxPages
      : entitlements.localHelpMaxPages;

  const effectiveLimit = Math.min(Math.max(1, requestedLimit), maxPerPage);
  const effectivePage = Math.min(Math.max(1, requestedPage), maxPages);

  return {
    isGuest,
    effectiveLimit,
    effectivePage,
    requestedBlockedPage: requestedPage > maxPages,
  };
}

export function buildGuestAwarePagination(
  pagination: PaginationMeta,
  isGuest: boolean,
  shownCount: number
): {
  pagination: PaginationMeta;
  guestLimited: boolean;
} {
  if (!isGuest) {
    return { pagination, guestLimited: false };
  }
  const hasMoreHidden = pagination.total > shownCount;
  return {
    guestLimited: hasMoreHidden,
    pagination: {
      ...pagination,
      page: 1,
      hasPrevPage: false,
      hasNextPage: false,
    },
  };
}
