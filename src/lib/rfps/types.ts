export interface RfpPrimaryContactDTO {
  name: string;
  email: string;
  phone: string;
}

export interface RfpListItemDTO {
  id: string;
  noticeId: string;
  solicitationNumber: string;
  title: string;
  slug: string;
  overview: string;
  agency: string;
  subTier: string;
  office: string;
  noticeType: string;
  naicsCode: string;
  industryCategory: string;
  setAsideCode: string;
  setAside: string;
  popCity: string;
  popState: string;
  stateName: string;
  popZip: string;
  postedDate: string | null;
  responseDeadline: string | null;
  status: string;
  primaryContact: RfpPrimaryContactDTO;
  samUrl: string;
  source: string;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export type RfpSortOption = "deadline_asc" | "posted_desc";

export interface RfpQueryFilters {
  q: string;
  industryCategory: string;
  popState: string;
  noticeType: string;
  setAside: string;
  status: string;
  sort: RfpSortOption;
  page: number;
  limit: number;
}

export interface RfpPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface RfpStateFacetOption {
  code: string;
  name: string;
}

export interface RfpFilterOptionsDTO {
  industryCategories: string[];
  states: RfpStateFacetOption[];
  noticeTypes: string[];
  setAsides: string[];
  statuses: string[];
}

export interface RfpListResponseDTO {
  ok: true;
  items: RfpListItemDTO[];
  total: number;
  pagination: RfpPaginationMeta;
  filters: RfpFilterOptionsDTO;
}
