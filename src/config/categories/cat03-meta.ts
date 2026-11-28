import type {
  AssistanceType,
  AudienceType,
  EntityType,
  GovLevel,
  SourceClassification,
} from "@/types/ingestion";

export const CAT03_SUBSECTION_LABELS: Record<string, string> = {
  public_health_coverage: "Medicaid, CHIP, Medicare & SHIP",
  aca_marketplace: "ACA Marketplace (APTC & CSR)",
  free_low_cost_health_centres: "Free / Sliding-Fee Clinics (FQHC)",
  medical_assistance_charity_care: "Charity Care & HIV Care (Hill-Burton / Ryan White)",
  prescription_assistance: "Prescription Aid (Extra Help / ADAP / PAPs)",
  dental_care: "Dental Care (Pediatric / NHSC / Donated)",
  mental_health_services: "Mental Health & Substance Use (988 / SAMHSA)",
  preventive_healthcare: "Preventive Care & Title X Screenings",
};

export const CAT03_ENTITY_LABELS: Record<EntityType, string> = {
  programme: "Standing Programme",
  opportunity: "Open Public Health Grant",
  service_provider: "Local Clinic / Facility",
};

export const CAT03_LEVEL_LABELS: Record<GovLevel, string> = {
  federal: "Federal",
  state: "State Medicaid / CHIP",
  county: "County",
  city: "City",
};

export const CAT03_ASSISTANCE_LABELS: Partial<Record<AssistanceType, string>> = {
  free_service: "Coverage / Free & Sliding-Fee Care",
  tax_credit: "ACA Premium Tax Credit",
  grant: "Public Health Grant",
};

export const CAT03_SOURCE_CLASS_LABELS: Record<SourceClassification, string> = {
  government: "Official Government Only",
  nonprofit_community: "Nonprofit / Community Only",
  private_foundation: "Private Foundation",
};

export const CAT03_AUDIENCE_OPTIONS: Array<{ id: AudienceType; label: string }> = [
  { id: "individual", label: "Individuals" },
  { id: "family", label: "Families & Children" },
  { id: "senior", label: "Seniors (65+)" },
  { id: "disability", label: "Disability" },
  { id: "veteran", label: "Veterans" },
  { id: "farmer", label: "Rural Areas" },
];
