export const GUEST_SEARCH_COOKIE_NAME = "fga_gst_srch";
export const FREE_SEARCH_TRIAL_LIMIT = -1;

export interface SearchTrialStatusDTO {
  isUnlimited: boolean;
  limit: number;
  used: number;
  remaining: number;
  exhausted: boolean;
}

export interface ConsumeSearchResult {
  allowed: boolean;
  consumedNow: boolean;
  status: SearchTrialStatusDTO;
}

const UNLIMITED_SEARCH_STATUS: SearchTrialStatusDTO = {
  isUnlimited: true,
  limit: -1,
  used: 0,
  remaining: -1,
  exhausted: false,
};

export function attachGuestSearchCookie(): void {
  // Public discovery search is unrestricted for all visitors.
}

export async function getSearchTrialStatus(): Promise<SearchTrialStatusDTO> {
  return UNLIMITED_SEARCH_STATUS;
}

export async function checkAndConsumeTrialSearch(): Promise<ConsumeSearchResult> {
  return {
    allowed: true,
    consumedNow: false,
    status: UNLIMITED_SEARCH_STATUS,
  };
}
