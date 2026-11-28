import type { AssistanceType, AudienceType, EntityType, GovLevel } from "@/types/ingestion";

export const CAT02_SUBSECTION_LABELS: Record<string, string> = {
  rental_assistance: "Rental Assistance (PBRA / HOME TBRA)",
  housing_choice_vouchers: "Housing Choice Vouchers (Section 8)",
  public_housing: "Public Housing & Section 202 Elderly",
  affordable_housing: "Affordable Housing (LIHTC & USDA 515)",
  first_time_homebuyer: "Homebuyer Grants, Loans & Repairs (502/504)",
  mortgage_foreclosure_assistance: "Mortgage & Foreclosure Prevention",
  homelessness_shelter_support: "Homelessness & Shelter Support (CoC / ESG)",
};

export const CAT02_ENTITY_LABELS: Record<EntityType, string> = {
  programme: "Standing Programme",
  opportunity: "Open Grant Cycle",
  service_provider: "Local PHA / Property",
};

export const CAT02_LEVEL_LABELS: Record<GovLevel, string> = {
  federal: "Federal",
  state: "State HFA",
  county: "County",
  city: "City",
};

export const CAT02_ASSISTANCE_LABELS: Partial<Record<AssistanceType, string>> = {
  voucher: "Voucher / Subsidized Rent",
  grant: "Grant / Forgivable Aid",
  free_service: "Counseling / Shelter / Below-Market",
  loan: "Mortgage Loan (Repaid)",
};

export const CAT02_AUDIENCE_OPTIONS: Array<{ id: AudienceType; label: string }> = [
  { id: "individual", label: "Individuals" },
  { id: "family", label: "Families" },
  { id: "homeowner", label: "Homeowners & Buyers" },
  { id: "senior", label: "Seniors (62+)" },
  { id: "disability", label: "Disability" },
  { id: "veteran", label: "Veterans" },
  { id: "farmer", label: "Rural Areas" },
];
