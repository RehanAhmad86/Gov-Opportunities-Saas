import type {
  AssistanceType,
  AudienceType,
  EntityType,
  GovLevel,
  SourceClassification,
} from "@/types/ingestion";

export const CAT04_SUBSECTION_LABELS: Record<string, string> = {
  childcare_subsidies_ccdf: "Childcare Subsidies & Pre-K (CCDF)",
  head_start_early_childhood: "Head Start & Early Childhood (0–5)",
  parental_maternity_paternity_leave: "Paid Family & Parental Leave (PFML / FMLA)",
  child_benefits_family_assistance: "Child Support & Family Assistance",
  foster_adoption_support: "Foster Care, Adoption & Chafee ETV",
  nutrition_school_meals: "School & Summer Meals (NSLP / SFSP)",
};

export const CAT04_ENTITY_LABELS: Record<EntityType, string> = {
  programme: "Standing Programme",
  opportunity: "Open Grant Cycle",
  service_provider: "Center / Meal Site",
};

export const CAT04_LEVEL_LABELS: Record<GovLevel, string> = {
  federal: "Federal",
  state: "State CCDF / PFML",
  county: "County",
  city: "City",
};

export const CAT04_ASSISTANCE_LABELS: Partial<Record<AssistanceType, string>> = {
  voucher: "Childcare Voucher / ETV",
  free_service: "Free Preschool / Meals / Services",
  cash: "Paid Leave / Foster Stipend",
  tax_credit: "Care & Adoption Tax Credit",
  grant: "Family Support Grant",
};

export const CAT04_SOURCE_CLASS_LABELS: Record<SourceClassification, string> = {
  government: "Official Government Only",
  nonprofit_community: "Nonprofit / Community Only",
  private_foundation: "Private Foundation",
};

export const CAT04_AUDIENCE_OPTIONS: Array<{ id: AudienceType; label: string }> = [
  { id: "family", label: "Families & Parents" },
  { id: "individual", label: "Individuals" },
  { id: "student", label: "Foster / Students" },
];
