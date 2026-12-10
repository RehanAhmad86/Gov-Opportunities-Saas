import type {
  AudienceType,
  EntityType,
  GovLevel,
  SourceClassification,
} from "@/types/ingestion";

export const CAT17_SUBSECTION_LABELS: Record<string, string> = {
  disaster_relief_fema_sba: "Disaster Relief (FEMA IHP / BRIC & SBA Disaster Loans)",
  emergency_food_211_shelter: "Emergency Food, EFSP, TEFAP & 211 Community Aid",
  consumer_connectivity_lifeline: "FCC Lifeline, CFPB, FTC Fraud & CPSC Recalls",
  civic_library_public_service: "Public Libraries (IMLS), Park Passes, 311 & Civic",
  special_state_city_initiative: "Unclaimed Property (NAUPA), Alaska PFD & City Grants",
  general_federal_other_grants: "Other Federal, State & General Public Grants",
};

export const CAT17_ENTITY_LABELS: Record<EntityType, string> = {
  programme: "Statutory Disaster / Civic / Community Benefit",
  opportunity: "Live OpenFEMA Disaster / Federal NOFO / PFD Window",
  service_provider: "State OEM · 211 / Food Bank · Unclaimed Property · Library",
};

export const CAT17_LEVEL_LABELS: Record<GovLevel, string> = {
  federal: "Federal / FEMA / SBA / FCC / IMLS",
  state: "State OEM / Unclaimed Property / AG",
  county: "County DRC / CAA / Public Library",
  city: "City 311 / Participatory Budgeting",
};

export const CAT17_SOURCE_CLASS_LABELS: Record<SourceClassification, string> = {
  government: "Official Government (FEMA / SBA / State OEM / IMLS)",
  nonprofit_community: "Nonprofit / Community (211 · Feeding America · EFSP)",
  private_foundation: "Private Civic Foundation",
};

export const CAT17_PROVIDER_TYPE_LABELS: Record<string, string> = {
  state_oem_unclaimed_office: "State Emergency Mgmt (OEM) & Unclaimed Property (51)",
  community_211_food_hub: "211 Helpline, EFSP & Feeding America Hub (Nonprofit)",
  consumer_protection_hub: "CFPB, FTC IdentityTheft & CPSC Recalls Portal",
  civic_library_311_hub: "IMLS Public Library, Socrata 311 & Civic Portal",
};

export const CAT17_ASSISTANCE_OPTIONS: Array<{ id: string; label: string }> = [
  { id: "grant", label: "Grants & Cash Relief (FEMA IHP / PFD / Grants)" },
  { id: "loan", label: "Disaster Loans — Must Be Repaid (SBA)" },
  { id: "voucher", label: "Monthly Discount ($9.25/$34.25 Lifeline) / Food" },
  { id: "free_service", label: "Free Government & 211 / Library / Legal Services" },
];

export const CAT17_AUDIENCE_OPTIONS: Array<{ id: AudienceType; label: string }> = [
  { id: "individual", label: "Individuals & Consumers" },
  { id: "family", label: "Families in Disaster or Food Need" },
  { id: "homeowner", label: "Disaster Homeowners & Renters" },
  { id: "nonprofit", label: "Community Nonprofits (BRIC / EFSP / CDBG)" },
];
