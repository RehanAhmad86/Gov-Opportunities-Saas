import type {
  GlobalFundingRegion,
  GlobalFundingSector,
  GlobalFundingType,
} from "@/models/GlobalFundingOpportunity";

export type GlobalFundingSortOption = "deadline_asc" | "newest_desc";

export interface GlobalFundingQueryFilters {
  q: string;
  sector: string;
  region: string;
  fundingType: string;
  fundingStatus: "all_active" | "open" | "pipeline";
  sort: GlobalFundingSortOption;
  page: number;
  limit: number;
}

export interface GlobalFundingItemDTO {
  id: string;
  externalKey: string;
  referenceNumber: string;
  title: string;
  slug: string;
  overview: string;
  institution: string;
  fundingType: GlobalFundingType;
  sector: GlobalFundingSector;
  region: GlobalFundingRegion;
  country: string;
  fundingStatus: "open" | "pipeline" | "closed";
  amountUsd: number | null;
  amountDisplay: string;
  publishedDate: string | null;
  deadlineDate: string | null;
  contactName: string;
  contactEmail: string;
  officialUrl: string;
  sourceLabel: string;
}

export interface GlobalFundingFacetOptionsDTO {
  sectors: string[];
  regions: string[];
  fundingTypes: string[];
}

export interface GlobalFundingListResponseDTO {
  items: GlobalFundingItemDTO[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
  filters: GlobalFundingFacetOptionsDTO;
}
