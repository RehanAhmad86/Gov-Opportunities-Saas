import type {
  AssistanceType,
  AudienceType,
  EntityType,
  GovLevel,
  SourceClassification,
} from "@/types/ingestion";

export const CAT10_SUBSECTION_LABELS: Record<string, string> = {
  small_business_startup_grants: "Small Business & Startup Grants",
  sbir_sttr_innovation: "SBIR / STTR Innovation R&D (2026–2031)",
  sba_loan_programmes: "SBA Loans & SSBCI Capital (Repayment Req.)",
  expansion_technical_assistance: "Free Advising (SBDC, WBC, VBOC, MEP, SCORE)",
  business_tax_incentives: "Business Tax Credits (WOTC, R&D, Form 8826)",
  rural_business_grants: "Rural Business Grants (USDA REAP, RBDG, VAPG)",
};

export const CAT10_ENTITY_LABELS: Record<EntityType, string> = {
  programme: "Standing Capital / Credit Programme",
  opportunity: "Federal Grant / SBIR Solicitation",
  service_provider: "Business Center / Disaster Zone",
};

export const CAT10_LEVEL_LABELS: Record<GovLevel, string> = {
  federal: "Federal",
  state: "State Commerce / SSBCI",
  county: "County / Rural Board",
  city: "City EDC / Facade",
};

export const CAT10_ASSISTANCE_LABELS: Partial<Record<AssistanceType, string>> = {
  grant: "Non-Repayable Grant",
  loan: "Loan / Guarantee (Repayment Req.)",
  tax_credit: "IRS / State Tax Credit",
  free_service: "Free Business Advisory",
};

export const CAT10_SOURCE_CLASS_LABELS: Record<SourceClassification, string> = {
  government: "Official Government Only",
  nonprofit_community: "CDFI / SCORE Nonprofit Partner",
  private_foundation: "Private Foundation",
};

export const CAT10_PROVIDER_TYPE_LABELS: Record<string, string> = {
  municipal_business_center: "Municipal Small Business Solutions Center",
  sba_disaster_loan_zone: "Active FEMA / SBA Business EIDL Disaster County",
};

export const CAT10_INSTRUMENT_OPTIONS: Array<{ id: string; label: string }> = [
  { id: "grant", label: "Grants Only (No Repayment)" },
  { id: "loan", label: "SBA & CDFI Loans (Repayment Req.)" },
  { id: "loan_guarantee", label: "Loan Guarantees (7(a) / SSBCI)" },
  { id: "equity_or_venture_ssbci", label: "State SSBCI Venture Equity" },
  { id: "tax_credit_or_abatement", label: "IRS Business Tax Credits" },
  { id: "free_advisory_counseling", label: "Free Advising (SBDC / SCORE / MEP)" },
];

export const CAT10_BUSINESS_TYPES: Array<{ id: string; label: string }> = [
  { id: "startup_pre_revenue", label: "Startup / Pre-Revenue" },
  { id: "microbusiness_under_10_employees", label: "Microbusiness (<10 Employees)" },
  { id: "small_business_sba_size", label: "Small Business (SBA Size)" },
  { id: "rd_deep_tech_sbir", label: "R&D / Deep Tech (SBIR/STTR)" },
  { id: "manufacturer", label: "Manufacturer (NIST MEP / 504)" },
  { id: "exporter", label: "Exporter (SBA STEP)" },
  { id: "rural_small_business", label: "Rural Small Business (REAP/RBDG)" },
  { id: "disaster_affected_business", label: "Disaster-Affected Business (EIDL)" },
];

export const CAT10_AUDIENCE_OPTIONS: Array<{ id: AudienceType; label: string }> = [
  { id: "business", label: "Small Businesses & Startups" },
  { id: "veteran", label: "Veteran-Owned (VBOC / WOTC)" },
  { id: "farmer", label: "Farm & Food Enterprises (VAPG/REAP)" },
  { id: "disability", label: "ADA Upfits (Form 8826)" },
];
