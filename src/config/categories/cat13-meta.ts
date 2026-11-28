import type {
  AudienceType,
  EntityType,
  GovLevel,
  SourceClassification,
} from "@/types/ingestion";

export const CAT13_SUBSECTION_LABELS: Record<string, string> = {
  farm_grants_equipment: "Farm Grants & Equipment (SCBGP / SARE / 2501)",
  agricultural_subsidies: "Subsidies & Crop Insurance (ARC / PLC / RMA)",
  fsa_farm_loans: "FSA Farm & Microloans (Loan — Must Be Repaid)",
  nrcs_conservation_crp: "Conservation Cost-Share (NRCS EQIP / CSP / CRP)",
  crop_disaster_relief: "Crop & Disaster Relief (LFP / ELAP / NAP / Emergency)",
  rural_business_housing_development: "Rural Broadband, Water & Cross-Links",
};

export const CAT13_ENTITY_LABELS: Record<EntityType, string> = {
  programme: "Standing USDA / State Farm Programme",
  opportunity: "Open Grant Cycle / Disaster Trigger / NOFO",
  service_provider: "USDA State Office / State Dept. of Ag / SARE",
};

export const CAT13_LEVEL_LABELS: Record<GovLevel, string> = {
  federal: "Federal / USDA National",
  state: "State Dept. of Agriculture",
  county: "County FSA / NRCS Designated",
  city: "Local / Regional",
};

export const CAT13_INSTRUMENT_LABELS: Record<string, string> = {
  grant: "Farm Grant (No Repayment)",
  cost_share_reimbursement: "NRCS / Organic Cost-Share",
  loan: "FSA Loan (Repayment Required)",
  disaster_indemnity_payment: "Disaster Relief Indemnity",
  price_or_revenue_subsidy: "Commodity / Price Subsidy",
  easement_payment: "Conservation Easement (ACEP/CRP)",
  crop_insurance_subsidy: "Crop Insurance Subsidy (RMA)",
};

export const CAT13_SOURCE_CLASS_LABELS: Record<SourceClassification, string> = {
  government: "Official USDA / State Ag Agency",
  nonprofit_community: "Regional SARE / Extension Partner",
  private_foundation: "Private Ag Foundation",
};

export const CAT13_PROVIDER_TYPE_LABELS: Record<string, string> = {
  state_dept_of_ag: "State Department of Agriculture (NASDA / SCBGP)",
  usda_state_office: "USDA State FSA / NRCS / RD Hub",
  regional_sare_center: "USDA Regional SARE Grant Hub",
};

export const CAT13_PRODUCER_TYPE_OPTIONS: Array<{ id: string; label: string }> = [
  { id: "beginning_farmer_under_10_yrs", label: "Beginning Farmer (<10 Years)" },
  { id: "veteran_farmer", label: "Veteran Farmer / Rancher" },
  { id: "historically_underserved_producer", label: "Socially Disadvantaged / 2501" },
  { id: "small_or_urban_farm", label: "Small, Micro, or Urban Farm" },
  { id: "specialty_crop_or_organic", label: "Specialty Crop / Organic Producer" },
  { id: "livestock_dairy_producer", label: "Livestock, Dairy & Forage" },
  { id: "forest_landowner", label: "Private Forest Landowner" },
  { id: "rural_cooperative_or_youth", label: "Rural Co-op / Youth Ag Loan (10–20)" },
];

export const CAT13_AUDIENCE_OPTIONS: Array<{ id: AudienceType; label: string }> = [
  { id: "farmer", label: "Farmers, Ranchers & Growers" },
  { id: "veteran", label: "Veteran Farmers" },
  { id: "business", label: "Ag Co-ops & Rural Enterprises" },
  { id: "nonprofit", label: "Conservation Districts & Ag Nonprofits" },
];
