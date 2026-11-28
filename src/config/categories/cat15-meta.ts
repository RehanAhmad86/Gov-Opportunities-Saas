import type {
  AudienceType,
  EntityType,
  GovLevel,
  SourceClassification,
} from "@/types/ingestion";

export const CAT15_SUBSECTION_LABELS: Record<string, string> = {
  social_security_retirement: "SSA Retirement, Survivors & SSI Aged (65+)",
  pension_recovery_counseling: "Pension Recovery & Unclaimed Retirement (PBGC / ACL)",
  elderly_healthcare_ltss: "PACE (55+), Medicaid HCBS Waivers & Elder Health",
  senior_property_tax_relief: "Senior Property Tax Relief & IRS $6,000 Deduction",
  senior_nutrition_caregiver: "OAA Meals, Caregiver Support & SFMNP / CSFP",
  retirement_work_concessions: "SCSEP Paid Training (55+) & Senior Concessions",
};

export const CAT15_ENTITY_LABELS: Record<EntityType, string> = {
  programme: "Standing Benefit / Tax / Senior Entitlement",
  opportunity: "Open Federal ACL NOFO / Enrollment / Filing Cycle",
  service_provider: "AAA Aging Network / CMS Home Health / Pension Clinic",
};

export const CAT15_LEVEL_LABELS: Record<GovLevel, string> = {
  federal: "Federal / SSA / CMS / ACL / IRS",
  state: "State Unit on Aging / State Tax Relief",
  county: "County Assessor / AAA Region",
  city: "Municipal Aging / Senior Abatement",
};

export const CAT15_AGE_OPTIONS: Array<{ id: string; label: string }> = [
  { id: "55", label: "Age 55+ (SCSEP / PACE / Grandparent III-E)" },
  { id: "60", label: "Age 60+ (OAA Meals / TCE / SFMNP / CSFP)" },
  { id: "62", label: "Age 62+ (SSA Early / NPS Senior Pass)" },
  { id: "65", label: "Age 65+ (IRS $6k Deduction / SSI Aged / Tax Relief)" },
  { id: "caregiver", label: "Caregiver (Age 18+ Caring for 60+)" },
  { id: "any_pension", label: "No Age Cap (PBGC / ACL Pension Recovery)" },
];

export const CAT15_INCOME_RULE_OPTIONS: Array<{ id: string; label: string }> = [
  { id: "none_contribution_only", label: "No Income / Asset Test (Work History / Age Only)" },
  { id: "fpl_percentage", label: "Low-Income FPL Threshold (125%–185% FPL)" },
  { id: "federal_ssi_cap", label: "Federal SSI Aged Resource & Income Cap" },
  { id: "magi_phaseout", label: "Middle-Income MAGI Phaseout (OBBBA $6k)" },
  { id: "state_local_agi_threshold", label: "State / County Property Tax AGI Limit" },
];

export const CAT15_HOUSING_OPTIONS: Array<{ id: string; label: string }> = [
  { id: "homeowner", label: "Homeowner (Homestead / Freeze / Deferral)" },
  { id: "renter", label: "Renter (Circuit Breaker / Renter Rebate)" },
];

export const CAT15_SOURCE_CLASS_LABELS: Record<SourceClassification, string> = {
  government: "Official Gov / CMS / State Aging Agency",
  nonprofit_community: "Area Agency on Aging / ACL Legal Grantees",
  private_foundation: "Private Aging & Caregiver Foundation",
};

export const CAT15_PROVIDER_TYPE_LABELS: Record<string, string> = {
  state_unit_on_aging: "State Unit on Aging (SUA · All 50 States + DC)",
  cms_home_health_agency: "Medicare-Certified Home Health Agency (CMS)",
  pension_counseling_project: "ACL Regional Pension Counseling / Legal Aid",
  aaa_eldercare_hub: "Eldercare Locator & National AAA Hub",
};

export const CAT15_AUDIENCE_OPTIONS: Array<{ id: AudienceType; label: string }> = [
  { id: "senior", label: "Older Adults & Retirees (55+ / 65+)" },
  { id: "homeowner", label: "Senior Homeowners (Property Tax Relief)" },
  { id: "family", label: "Family Caregivers & Grandparents (55+)" },
  { id: "individual", label: "Workers Recovering Lost Pensions" },
];
