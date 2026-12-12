import {
  buildLockedPreviewPagination,
  resolvePreviewWindow,
} from "@/lib/auth/content-access";
import type { AuthUserDTO } from "@/types/auth";

export interface DiscoveryWindow {
  page: number;
  limit: number;
  isGuestPreview: boolean;
  isLockedPreview: boolean;
  maxPages: number;
}

export function resolveDiscoveryWindow(params: {
  requestedPage: number;
  requestedLimit: number;
  user: AuthUserDTO | null;
  kind?: "finder" | "localHelp";
}): DiscoveryWindow {
  const win = resolvePreviewWindow(params);
  return {
    page: win.page,
    limit: win.limit,
    isGuestPreview: !params.user,
    isLockedPreview: win.isLockedPreview,
    maxPages: win.maxPages,
  };
}

export function buildGuestAwarePagination(params: {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  user: AuthUserDTO | null;
}) {
  return buildLockedPreviewPagination(params);
}
