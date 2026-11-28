export type EntityType = "programme" | "opportunity" | "service_provider";

export type SourceClassification =
  | "government"
  | "nonprofit_community"
  | "private_foundation";

export type OpportunityStatus =
  | "open"
  | "upcoming"
  | "closed"
  | "ongoing"
  | "waitlist_closed";

export type AssistanceType =
  | "grant"
  | "rebate"
  | "tax_credit"
  | "loan"
  | "voucher"
  | "cash"
  | "free_service"
  | "training"
  | "legal_aid";

export type GovLevel = "federal" | "state" | "county" | "city";

export type GeoScope =
  | "nationwide"
  | "multi_state"
  | "state"
  | "county"
  | "city"
  | "tribal"
  | "utility_territory";

export type AudienceType =
  | "individual"
  | "family"
  | "student"
  | "homeowner"
  | "business"
  | "nonprofit"
  | "senior"
  | "disability"
  | "veteran"
  | "farmer";

export interface CanonicalKeyFact {
  label: string;
  value: string;
  tone?: "neutral" | "highlight" | "warning";
}

export interface StructuredTable {
  title: string;
  caption?: string;
  columns: string[];
  rows: string[][];
}

export interface PolicyNotice {
  severity: "info" | "warning" | "cutoff";
  title: string;
  body: string;
}

export interface BenefitAmount {
  displayText: string;
  minAmount?: number | null;
  maxAmount?: number | null;
  kind:
    | "fixed_or_cap"
    | "percentage"
    | "monthly_rate"
    | "in_kind_service"
    | "variable";
}

export interface CanonicalListingInput {
  canonicalKey: string;
  slug: string;
  sourceKey: string;
  externalId: string;
  fieldOwnership?: "curated" | "api_authoritative" | "merged";
  primaryCategory: string;
  crossListedCategories?: string[];
  subsection: string;
  tags?: string[];
  entityType: EntityType;
  sourceClassification: SourceClassification;
  title: string;
  summary?: string;
  description?: string;
  department: string;
  geography: {
    country: "US";
    scope: GeoScope;
    states: string[];
    counties?: string[];
    cities?: string[];
    level: GovLevel;
  };
  audienceTypes: AudienceType[];
  assistanceType: AssistanceType;
  isLoanNotGrant?: boolean;
  benefitAmount?: BenefitAmount;
  eligibility?: {
    summary?: string;
    criteria?: string[];
    incomeRequirements?: string;
  };
  requiredDocuments?: string[];
  applicationProcedure?: string[];
  dates?: {
    openDate?: Date | null;
    closeDate?: Date | null;
    isOngoing: boolean;
    renewalPeriod?: string;
  };
  status: OpportunityStatus;
  officialApplicationUrl?: string;
  officialSourceUrl: string;
  keyFacts?: CanonicalKeyFact[];
  structuredTables?: StructuredTable[];
  notices?: PolicyNotice[];
  categorySpecificData?: Record<string, unknown>;
  mapperVersion: number;
  fplReferenceYear?: number;
  lastVerifiedAt: Date;
}

export interface QuarantineError {
  externalId: string;
  fieldPath: string;
  reason: string;
}

export interface SyncSourceResult {
  sourceKey: string;
  dryRun: boolean;
  status: "completed" | "failed" | "skipped_locked";
  fetchedCount: number;
  unchangedSkipped: number;
  insertedCount: number;
  updatedCount: number;
  needsReviewCount: number;
  quarantinedCount: number;
  errors: QuarantineError[];
  durationMs: number;
}
