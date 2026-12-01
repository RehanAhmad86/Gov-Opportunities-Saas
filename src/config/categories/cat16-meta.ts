import type {
  AudienceType,
  EntityType,
  GovLevel,
  SourceClassification,
} from "@/types/ingestion";

export const CAT16_SUBSECTION_LABELS: Record<string, string> = {
  ssa_disability_survivor: "SSDI, SSI Disability (<65) & Disabled Adult Child",
  able_independent_living_vr: "ABLE (<46), State VR (84.126), CILs & Access Pass",
  va_compensation_pension: "VA Compensation, PACT Act, Pension & Aid & Attendance",
  va_healthcare_caregiver: "VA Health Care, PCAFC Caregivers, CHAMPVA & 988",
  va_gi_bill_employment: "GI Bill (Ch. 33), VET TEC 2.0, VR&E (Ch. 31) & DOL VETS",
  va_housing_adaptation: "VA Home Loans, SAH ($133k), SHA, HISA & SSVF/HUD-VASH",
  veteran_business_tax_concession: "MySBA VetCert (VOSB/SDVOSB), VBOC & 100% P&T Tax Relief",
};

export const CAT16_ENTITY_LABELS: Record<EntityType, string> = {
  programme: "Statutory Disability / Veteran Entitlement",
  opportunity: "Open Federal NOFO / State Filing / VET TEC 2.0 Window",
  service_provider: "GI Bill School (GIDS) · State DVA · VSO / CIL / P&A",
};

export const CAT16_LEVEL_LABELS: Record<GovLevel, string> = {
  federal: "Federal / VA / SSA / DOL VETS / RSA",
  state: "State DVA (NASDVA) / VR / ABLE / Tax Relief",
  county: "County VSO (CVSO) / Regional CIL",
  city: "Municipal Veterans & Paratransit",
};

export const CAT16_TARGET_GROUP_OPTIONS: Array<{ id: string; label: string }> = [
  { id: "veteran", label: "Veterans & Transitioning Service Members" },
  { id: "civilian_disability", label: "Adults & Youth with Disabilities (SSDI / SSI / VR / ABLE)" },
  { id: "both_or_dual_eligible", label: "Dual-Eligible (Veteran + SSA / Access Pass)" },
  { id: "caregiver_survivor", label: "Family Caregivers (PCAFC) & Survivors (DIC / DEA)" },
];

export const CAT16_VA_RATING_OPTIONS: Array<{ id: string; label: string }> = [
  { id: "0", label: "Non-Service-Connected / 0%+ (VA Pension / Care / Loans)" },
  { id: "10", label: "10%+ Service-Connected (VR&E Ch. 31 / Fee Waiver)" },
  { id: "50", label: "50%+ Service-Connected (Priority 1 / Full HISA $6,800)" },
  { id: "100", label: "100% P&T / TDIU (CHAMPVA / DEA / State Property Tax Exempt)" },
];

export const CAT16_SOURCE_CLASS_LABELS: Record<SourceClassification, string> = {
  government: "Official VA / SSA / DOL / State DVA",
  nonprofit_community: "Accredited VSO · ILRU CIL · NDRN Protection & Advocacy",
  private_foundation: "Private Veteran / Disability Relief Foundation",
};

export const CAT16_PROVIDER_TYPE_LABELS: Record<string, string> = {
  state_dva_office: "State Dept. of Veterans Affairs (NASDVA · 50 States + DC)",
  va_gids_institution: "GI Bill / Yellow Ribbon Approved Institution (VA GIDS)",
  disability_cil_vr_hub: "Disability Independent Living, ABLE & P&A Network",
  veteran_crisis_accredited_hub: "VA Accredited Representative & Crisis Routing",
};

export const CAT16_AUDIENCE_OPTIONS: Array<{ id: AudienceType; label: string }> = [
  { id: "veteran", label: "Veterans & Military Families" },
  { id: "disability", label: "Individuals with Disabilities (ABLE <46 / VR / SSDI)" },
  { id: "family", label: "Caregivers & Survivors (PCAFC / DIC / CHAMPVA)" },
  { id: "business", label: "Veteran-Owned Businesses (MySBA VetCert)" },
];
