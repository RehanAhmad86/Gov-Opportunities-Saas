import type {
  AudienceType,
  EntityType,
  GovLevel,
  SourceClassification,
} from "@/types/ingestion";

export const CAT12_SUBSECTION_LABELS: Record<string, string> = {
  unemployment_benefits_insurance: "Unemployment Insurance (UI / DUA / STC)",
  job_seeker_career_assistance: "Job-Seeker Career & USAJOBS Assistance",
  employment_training_reemployment: "RESEA, Reentry & Federal Bonding",
  wage_support_hiring_subsidies: "Wage Subsidies (OJT / SYEP Youth Jobs)",
  workforce_targeted_programmes: "WARN Layoff & Targeted Employment",
};

export const CAT12_ENTITY_LABELS: Record<EntityType, string> = {
  programme: "Standing Employment Programme",
  opportunity: "Open UI / DUA / Federal NOFO Window",
  service_provider: "State UI / Bonding Office",
};

export const CAT12_LEVEL_LABELS: Record<GovLevel, string> = {
  federal: "Federal / National",
  state: "State UI Agency",
  county: "County / Workforce Board",
  city: "Municipal SYEP / Local",
};

export const CAT12_SUPPORT_FORMAT_LABELS: Record<string, string> = {
  cash_unemployment_benefit: "Unemployment Insurance (UI)",
  disaster_unemployment_dua: "Disaster Unemployment (DUA 97.034)",
  work_sharing_stc: "Work-Sharing (STC)",
  self_employment_allowance_sea: "Self-Employment Assistance (SEA)",
  reemployment_coaching_resea: "RESEA Coaching",
  fidelity_bond_risk_mitigation: "Federal Bonding ($5k–$25k)",
  wage_subsidy_ojt_or_syep: "Wage Subsidy (OJT / SYEP)",
  job_exchange_federal_state: "Federal / State Job Exchange",
  career_counseling_ajc: "Career & Layoff Rapid Response",
};

export const CAT12_SOURCE_CLASS_LABELS: Record<SourceClassification, string> = {
  government: "Official Government Agency",
  nonprofit_community: "Nonprofit / Workforce Partner",
  private_foundation: "Private Foundation",
};

export const CAT12_PROVIDER_TYPE_LABELS: Record<string, string> = {
  state_ui_agency: "State Unemployment Insurance Agency",
  federal_bonding_coordinator: "Federal Bonding State Coordinator",
};

export const CAT12_SITUATION_OPTIONS: Array<{ id: string; label: string }> = [
  { id: "recently_laid_off", label: "Recently Laid Off (UI)" },
  { id: "self_employed_gig_disaster", label: "Self-Employed / Gig (DUA)" },
  { id: "justice_involved_reentry", label: "Justice-Involved / Reentry (Bonding)" },
  { id: "youth_14_to_24", label: "Youth Ages 14–24 (SYEP)" },
  { id: "long_term_unemployed", label: "Long-Term Unemployed (RESEA/OJT)" },
  { id: "persons_with_disabilities", label: "Disability (Schedule A / Ticket Ref)" },
  { id: "veterans", label: "Veterans & Military Spouses" },
  { id: "seniors_55_plus", label: "Seniors 55+ (SCSEP Cross-Link)" },
];

export const CAT12_AUDIENCE_OPTIONS: Array<{ id: AudienceType; label: string }> = [
  { id: "individual", label: "Workers & Job Seekers" },
  { id: "business", label: "Employers (STC / OJT / Bonding)" },
  { id: "veteran", label: "Veterans & Military Spouses" },
  { id: "disability", label: "Persons with Disabilities" },
  { id: "student", label: "Students & Youth (Pathways / SYEP)" },
];
