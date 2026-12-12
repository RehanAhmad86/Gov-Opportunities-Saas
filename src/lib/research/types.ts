import type {
  ResearchApplicantScope,
  ResearchRegion,
  ResearchTrack,
} from "@/models/ResearchOpportunity";

export type ResearchSortOption = "deadline_asc" | "newest_desc";

export interface ResearchQueryFilters {
  q: string;
  programTrack: string;
  region: string;
  applicantScope: string;
  opportunityStatus: "all_active" | "open" | "forecasted";
  sort: ResearchSortOption;
  page: number;
  limit: number;
}

export interface ResearchOpportunityItemDTO {
  id: string;
  externalKey: string;
  opportunityNumber: string;
  title: string;
  slug: string;
  overview: string;
  funder: string;
  programTrack: ResearchTrack;
  applicantScope: ResearchApplicantScope;
  region: ResearchRegion;
  opportunityStatus: "open" | "forecasted" | "closed";
  awardCeilingUsd: number | null;
  awardFloorUsd: number | null;
  awardDisplay: string;
  openDate: string | null;
  deadlineDate: string | null;
  contactEmail: string;
  officialUrl: string;
  sourceLabel: string;
}

export interface ResearchFacetOptionsDTO {
  programTracks: string[];
  regions: string[];
  applicantScopes: string[];
}

export interface ResearchListResponseDTO {
  items: ResearchOpportunityItemDTO[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
  filters: ResearchFacetOptionsDTO;
}
