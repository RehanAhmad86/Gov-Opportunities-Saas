import type {
  AssistanceType,
  AudienceType,
  EntityType,
  GovLevel,
  SourceClassification,
} from "@/types/ingestion";

export const CAT07_SUBSECTION_LABELS: Record<string, string> = {
  student_grants_pell_federal_aid: "Student Grants (Pell, FSEOG, State & Tax Credits)",
  tuition_assistance_free_education: "Free Community College, Promise & Adult Ed",
  scholarships_fellowships: "Scholarships, AmeriCorps & Research Fellowships",
  student_loan_forgiveness_repayment: "Loan Forgiveness (PSLF, IBR, NHSC & NIH LRP)",
  academic_research_funding: "NSF & NIH Academic Research Funding",
};

export const CAT07_ENTITY_LABELS: Record<EntityType, string> = {
  programme: "Standing Aid Programme",
  opportunity: "Fellowship / Grant Cycle",
  service_provider: "Title IV College / University",
};

export const CAT07_LEVEL_LABELS: Record<GovLevel, string> = {
  federal: "Federal",
  state: "State Aid / Promise",
  county: "County",
  city: "City / Promise",
};

export const CAT07_ASSISTANCE_LABELS: Partial<Record<AssistanceType, string>> = {
  grant: "Need Grant / Scholarship",
  voucher: "AmeriCorps / Voucher Award",
  cash: "Loan Forgiveness / Repayment",
  tax_credit: "IRS AOTC / LLC Credit",
  free_service: "Free Adult Ed (GED/ESL)",
};

export const CAT07_SOURCE_CLASS_LABELS: Record<SourceClassification, string> = {
  government: "Official Government Only",
  nonprofit_community: "Nonprofit / Community Promise",
  private_foundation: "Private Foundation",
};

export const CAT07_AUDIENCE_OPTIONS: Array<{ id: AudienceType; label: string }> = [
  { id: "student", label: "Students" },
  { id: "individual", label: "Adult Learners & Borrowers" },
  { id: "family", label: "Parents & Families" },
];

export const CAT07_STAGE_OPTIONS: Array<{ id: string; label: string }> = [
  { id: "adult_learner_ged_esl", label: "Adult Ed (GED / ESL)" },
  { id: "high_school_senior", label: "High School Senior" },
  { id: "associate_community_college", label: "Community College / Trade" },
  { id: "undergraduate_bachelors", label: "Undergraduate" },
  { id: "graduate_masters_phd", label: "Graduate / PhD / Postdoc" },
  { id: "borrower_in_repayment", label: "Current Loan Borrower" },
];
