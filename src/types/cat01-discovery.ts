import type {
  AssistanceType,
  AudienceType,
  BenefitAmount,
  CanonicalKeyFact,
  EntityType,
  GeoScope,
  GovLevel,
  OpportunityStatus,
  PolicyNotice,
  SourceClassification,
  StructuredTable,
} from "@/types/ingestion";

export type Cat01SortMode = "best" | "deadline" | "benefit" | "recent";
export type Cat01Tab = "programmes" | "calculator" | "providers" | "alerts";

export interface OpportunityListItemDTO {
  id: string;
  canonicalKey: string;
  slug: string;
  sourceKey: string;
  primaryCategory: string;
  crossListedCategories: string[];
  subsection: string;
  tags: string[];
  entityType: EntityType;
  sourceClassification: SourceClassification;
  title: string;
  summary: string | null;
  department: string;
  geography: {
    country: string;
    scope: GeoScope;
    states: string[];
    counties?: string[];
    cities?: string[];
    level: GovLevel;
  };
  audienceTypes: AudienceType[];
  assistanceType: AssistanceType;
  isLoanNotGrant: boolean;
  benefitAmount: BenefitAmount | null;
  dates: {
    openDate: string | null;
    closeDate: string | null;
    isOngoing: boolean;
    renewalPeriod?: string | null;
  };
  status: OpportunityStatus;
  officialApplicationUrl: string | null;
  officialSourceUrl: string;
  keyFacts: CanonicalKeyFact[];
  lastVerifiedAt: string;
  isLockedPreview?: boolean;
}

export interface ServiceProviderDTO {
  id: string;
  canonicalKey: string;
  sourceKey: string;
  parentCanonicalKeys: string[];
  primaryCategory: string;
  name: string;
  providerType: string;
  sourceClassification: SourceClassification;
  status: "open" | "waitlist_closed" | "closed";
  geography: {
    state: string;
    county: string | null;
    city: string | null;
    zip: string | null;
    address: string | null;
  };
  phone: string | null;
  notes: string | null;
  officialUrl: string;
  lastVerifiedAt: string;
  isLockedPreview?: boolean;
}

export interface AlnFundingDTO {
  id: string;
  aln: string;
  fiscalYear: number;
  programName: string;
  primaryCategory: string;
  obligatedAmountUsd: number;
  sourceKey: string;
  lastVerifiedAt: string;
}

export interface PolicyAlertDTO {
  id: string;
  documentNumber: string;
  agencySlug: string;
  primaryCategory: string;
  title: string;
  publicationDate: string;
  abstractText: string | null;
  htmlUrl: string;
  sourceKey: string;
  lastVerifiedAt: string;
}

export interface OpportunityDetailDTO extends OpportunityListItemDTO {
  description: string | null;
  eligibility: {
    summary: string | null;
    criteria: string[];
    incomeRequirements: string | null;
  } | null;
  requiredDocuments: string[];
  applicationProcedure: string[];
  structuredTables: StructuredTable[];
  notices: PolicyNotice[];
  categorySpecificData: Record<string, unknown> | null;
  fplReferenceYear: number | null;
  dataQualityStatus: "verified" | "needs_review";
  updatedAt?: string;
  linkedProviders: ServiceProviderDTO[];
  alnFunding: AlnFundingDTO[];
  relatedAlerts: PolicyAlertDTO[];
  lockedCounts?: {
    docsCount: number;
    stepsCount: number;
    rulesCount: number;
    tablesCount: number;
    providersCount: number;
  };
}

export interface FplGuidelineDTO {
  year: number;
  state: "us" | "ak" | "hi";
  householdSize: number;
  incomeUsd: number;
  sourceKey: string;
  lastVerifiedAt: string;
}

export interface FplBenchmarkMatch {
  program: string;
  thresholdPct: number;
  maxAnnualUsd: number;
  maxMonthlyUsd: number;
  eligibleAtReportedIncome: boolean | null;
  note: string;
}

export interface FplCalculationResponse {
  year: number;
  region: "us" | "ak" | "hi";
  regionLabel: string;
  householdSize: number;
  fpl100AnnualUsd: number;
  fpl100MonthlyUsd: number;
  perAdditionalPersonUsd: number;
  reportedAnnualIncomeUsd: number | null;
  percentOfFpl: number | null;
  benchmarks: FplBenchmarkMatch[];
  referenceTable: {
    us: FplGuidelineDTO[];
    ak: FplGuidelineDTO[];
    hi: FplGuidelineDTO[];
  };
}

export interface Cat01QueryFilters {
  q: string;
  state: string;
  stateOnly: boolean;
  subsection: string;
  entityType: "" | EntityType;
  level: "" | GovLevel;
  assistanceType: "" | AssistanceType;
  audience: "" | AudienceType;
  includeClosed: boolean;
  sort: Cat01SortMode;
  page: number;
  limit: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
  shownCount?: number;
  hiddenCount?: number;
  isGuestPreview?: boolean;
  isLockedPreview?: boolean;
}

export interface Cat01FacetCounts {
  totalAll: number;
  totalActive: number;
  closedCount: number;
  bySubsection: Array<{ value: string; count: number }>;
  byEntityType: Array<{ value: string; count: number }>;
  byLevel: Array<{ value: string; count: number }>;
  byAssistanceType: Array<{ value: string; count: number }>;
}

export interface Cat01OverviewStats {
  opportunitiesTotal: number;
  programmesCount: number;
  openDisastersCount: number;
  stateDirectoryCount: number;
  providersCount: number;
  fplRecordsCount: number;
  alertsCount: number;
  fy26ObligatedUsdTotal: number;
}
