import type {
  AssistanceType,
  AudienceType,
  EntityType,
  GovLevel,
  SourceClassification,
} from "@/types/ingestion";

export const CAT09_SUBSECTION_LABELS: Record<string, string> = {
  free_civil_legal_aid_lsc: "Free Civil Legal Aid (LSC & LawHelp)",
  eviction_housing_legal_support: "Eviction & Fair Housing Legal Support",
  family_dv_legal_services: "Family & Domestic Violence Legal",
  immigration_legal_assistance: "Immigration Legal Aid (EOIR & R&A)",
  consumer_tax_victim_justice: "IRS LITC, Consumer, Victim & Defense",
};

export const CAT09_ENTITY_LABELS: Record<EntityType, string> = {
  programme: "Standing Legal Programme",
  opportunity: "Legal Aid / Victim Grant Cycle",
  service_provider: "FHAP / FHIP / Legal Office",
};

export const CAT09_LEVEL_LABELS: Record<GovLevel, string> = {
  federal: "Federal",
  state: "State LawHelp / Court",
  county: "County / Defender",
  city: "City / Right-to-Counsel",
};

export const CAT09_ASSISTANCE_LABELS: Partial<Record<AssistanceType, string>> = {
  legal_aid: "Free Legal Aid / Counsel",
  free_service: "Self-Help / Enforcement Portal",
  grant: "Federal Legal Aid NOFO",
};

export const CAT09_SOURCE_CLASS_LABELS: Record<SourceClassification, string> = {
  government: "Official Government & Courts",
  nonprofit_community: "LSC / Nonprofit / Bar Pro Bono",
  private_foundation: "Private Foundation",
};

export const CAT09_PROVIDER_TYPE_LABELS: Record<string, string> = {
  fhap_enforcement_agency: "HUD FHAP Fair Housing Agency",
  fhip_fair_housing_legal: "HUD FHIP Fair Housing Legal Center",
  municipal_housing_legal_office: "Municipal Housing Rights Office",
};

export const CAT09_AUDIENCE_OPTIONS: Array<{ id: AudienceType; label: string }> = [
  { id: "individual", label: "Individuals & Tenants" },
  { id: "family", label: "Families & DV Survivors" },
  { id: "senior", label: "Seniors (Cross-link Cat. 15)" },
  { id: "disability", label: "Disability Rights (Cross-link Cat. 16)" },
  { id: "veteran", label: "Veterans (Cross-link Cat. 16)" },
];

export const CAT09_PRACTICE_AREAS: Array<{ id: string; label: string }> = [
  { id: "eviction_tenant_defense", label: "Eviction & Tenant Defense" },
  { id: "fair_housing_discrimination", label: "Fair Housing Discrimination" },
  { id: "domestic_violence_protective_orders", label: "Domestic Violence / Protection Orders" },
  { id: "family_custody_divorce", label: "Family Law, Custody & Divorce" },
  { id: "immigration_asylum_citizenship", label: "Immigration Court / R&A / N-400" },
  { id: "irs_tax_disputes", label: "IRS Tax Audits & Disputes (LITC)" },
  { id: "consumer_debt_scams", label: "Consumer Fraud & Debt Collection" },
  { id: "crime_victim_compensation", label: "Crime Victim Compensation (VOCA)" },
  { id: "expungement_record_sealing", label: "Expungement & Record Sealing" },
  { id: "criminal_public_defense", label: "Criminal Public Defense" },
  { id: "public_benefits_appeals", label: "Public Benefits Appeals" },
];

export const CAT09_SERVICE_FORMATS: Array<{ id: string; label: string }> = [
  { id: "full_legal_representation", label: "Full Legal Representation" },
  { id: "virtual_attorney_qa", label: "Virtual Attorney Q&A (ABA)" },
  { id: "court_self_help_pro_se", label: "Court Self-Help / Pro Se Forms" },
  { id: "doj_accredited_representation", label: "DOJ Accredited / Immigration Pro Bono" },
  { id: "limited_scope_advice_hotline", label: "Hotline / Brief Advice Clinic" },
  { id: "victim_compensation_claim", label: "Crime Victim Compensation Board" },
  { id: "consumer_complaint_enforcement", label: "Agency Civil Rights / Fraud Complaint" },
];

export const CAT09_COST_RULES: Array<{ id: string; label: string }> = [
  { id: "free", label: "Free ($0 Income-Eligible)" },
  { id: "no_income_test_statutory_right", label: "No Income Limit (Court / Fair Housing)" },
  { id: "nominal_sliding_fee", label: "Free / Nominal Fee (DOJ R&A)" },
];
