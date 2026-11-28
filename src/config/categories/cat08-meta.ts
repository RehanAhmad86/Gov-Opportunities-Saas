import type {
  AssistanceType,
  AudienceType,
  EntityType,
  GovLevel,
  SourceClassification,
} from "@/types/ingestion";

export const CAT08_SUBSECTION_LABELS: Record<string, string> = {
  wioa_workforce_vocational_training: "WIOA, Job Corps & State ETPL",
  registered_apprenticeships_trade_skills: "Registered Apprenticeships & Trades",
  professional_certifications: "Certifications, CDL & State Grants",
  digital_skills_cybersecurity: "Cybersecurity, Digital Equity & Libraries",
  free_gov_courses_bootcamps: "Clean Energy, NSF & Nonprofit Bootcamps",
};

export const CAT08_ENTITY_LABELS: Record<EntityType, string> = {
  programme: "Standing Training Programme",
  opportunity: "Workforce Grant / NOFO",
  service_provider: "AJC / ETPL / Library Hub",
};

export const CAT08_LEVEL_LABELS: Record<GovLevel, string> = {
  federal: "Federal",
  state: "State Workforce / ETPL",
  county: "County / LWDB",
  city: "City / Public Library",
};

export const CAT08_ASSISTANCE_LABELS: Partial<Record<AssistanceType, string>> = {
  voucher: "ITA Voucher / Exam Fee",
  training: "Funded Training / Apprenticeship",
  grant: "State Credential / NOFO Grant",
  free_service: "Free Career / Library / Online",
};

export const CAT08_SOURCE_CLASS_LABELS: Record<SourceClassification, string> = {
  government: "Official Government Only",
  nonprofit_community: "Nonprofit / Union Partner",
  private_foundation: "Private Foundation",
};

export const CAT08_PROVIDER_TYPE_LABELS: Record<string, string> = {
  american_job_center: "American Job Center / Career Center",
  etpl_training_provider: "WIOA Eligible Training Provider (ETPL)",
  public_library_learning_hub: "Public Library Learning Hub",
};

export const CAT08_AUDIENCE_OPTIONS: Array<{ id: AudienceType; label: string }> = [
  { id: "individual", label: "Adult Job Seekers" },
  { id: "student", label: "Youth & Career-Tech (14–24)" },
  { id: "veteran", label: "Veterans & Military Spouses" },
  { id: "disability", label: "Workers with Disabilities" },
];

export const CAT08_FORMAT_OPTIONS: Array<{ id: string; label: string }> = [
  { id: "in_person_or_etpl", label: "AJC / State ETPL Campus" },
  { id: "registered_apprenticeship", label: "Paid Registered Apprenticeship" },
  { id: "cohort_bootcamp_or_lab", label: "Cohort Bootcamp / College Lab" },
  { id: "self_paced_online", label: "Free Self-Paced Online" },
  { id: "residential_campus", label: "Residential Campus (Job Corps)" },
  { id: "certification_exam_voucher", label: "Exam Voucher / Credential" },
  { id: "digital_literacy_hub", label: "Community Digital Hub" },
  { id: "pre_apprenticeship_hybrid", label: "Pre-Apprenticeship Hybrid" },
];

export const CAT08_SECTOR_OPTIONS: Array<{ id: string; label: string }> = [
  { id: "multi_sector_in_demand", label: "Multi-Sector In-Demand" },
  { id: "it_cybersecurity", label: "IT, Cloud & Cybersecurity" },
  { id: "construction_trades", label: "Construction, Electrical & Trades" },
  { id: "clean_energy_hvac", label: "Clean Energy, Solar & HVAC" },
  { id: "advanced_manufacturing_it", label: "Manufacturing, Robotics & Tech" },
  { id: "healthcare_it_logistics", label: "Healthcare (CNA), CDL & Logistics" },
  { id: "agriculture_logistics", label: "Agriculture & Rural Workforce" },
];

export const CAT08_EDUCATION_OPTIONS: Array<{ id: string; label: string }> = [
  { id: "no_ged_hs_diploma", label: "No High School Diploma Needed" },
  { id: "hs_diploma_or_ged", label: "High School Diploma or GED" },
  { id: "no_degree_required", label: "No College Degree Required" },
];

export const CAT08_ELIGIBILITY_FLAGS: Array<{ id: string; label: string }> = [
  { id: "unemployed", label: "Unemployed / Laid Off" },
  { id: "low_income_snap_tanf", label: "Low-Income / SNAP / TANF" },
  { id: "no_degree_required", label: "No 4-Yr Degree Needed" },
  { id: "age_16_24", label: "Young Adult (14–24)" },
  { id: "veteran_priority", label: "Veteran Priority" },
];
