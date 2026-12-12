import type { AssistanceType, AudienceType } from "@/types/ingestion";

export interface OpportunityClassificationInput {
  title: string;
  description?: string;
  agencyName?: string;
  agencyCode?: string;
  alns?: string[];
  /** Optional Grants.gov funding instrument or eligibility tags */
  fundingInstrument?: string;
  isNonprofitEligible?: boolean;
  isBusinessEligible?: boolean;
  isIndividualEligible?: boolean;
  isStudentEligible?: boolean;
  isTribalOrLocalGovEligible?: boolean;
}

export interface OpportunityClassificationResult {
  primaryCategory: string;
  subsection: string;
  crossListedCategories: string[];
  audienceTypes: AudienceType[];
  assistanceType: AssistanceType;
  isLoanNotGrant: boolean;
}

interface ClassificationRule {
  primaryCategory: string;
  subsection: string;
  pattern: RegExp;
  defaultAudiences: AudienceType[];
  assistanceType?: AssistanceType;
}

const TITLE_BODY_RULES: ClassificationRule[] = [
  {
    primaryCategory: "10",
    subsection: "sbir_sttr_innovation",
    pattern:
      /\b(sbir|sttr|small business innovation research|small business technology transfer|commercialization readiness)\b/i,
    defaultAudiences: ["business"],
    assistanceType: "grant",
  },
  {
    primaryCategory: "16",
    subsection: "va_housing_adaptation",
    pattern:
      /\b(veterans?|va\s+homeless|ssvf|hud-vash|sah\b|adaptive housing|gi\s+bill|vet\s+tec|service-disabled|vocational rehabilitation|independent living|able\s+account)\b/i,
    defaultAudiences: ["veteran", "disability"],
    assistanceType: "grant",
  },
  {
    primaryCategory: "15",
    subsection: "senior_nutrition_caregiver",
    pattern:
      /\b(older americans|senior citizen|elderly|aging\s+network|elder\s+abuse|caregiver\s+support|family\s+caregiver|caregiving|medicare\s+pace|scsep|alzheimer|department\s+of\s+aging)\b/i,
    defaultAudiences: ["senior", "family"],
    assistanceType: "grant",
  },
  {
    primaryCategory: "04",
    subsection: "childcare_subsidies_ccdf",
    pattern:
      /\b(head start|early head start|childcare|child\s+care|ccdf|foster\s+care|adoption\s+assistance|maternal|early\s+childhood|school\s+lunch|wic\b)\b/i,
    defaultAudiences: ["family"],
    assistanceType: "grant",
  },
  {
    primaryCategory: "02",
    subsection: "affordable_housing",
    pattern:
      /\b(section\s*8|housing\s+choice\s+voucher|affordable\s+housing|rental\s+assistance|homelessness|continuum\s+of\s+care|eviction\s+prevention|homebuyer|public\s+housing|hud\s+home|housing\s+rehab|neighborhood\s+revitalization|housing\s+and\s+community\s+development)\b/i,
    defaultAudiences: ["homeowner", "individual", "family"],
    assistanceType: "grant",
  },
  {
    primaryCategory: "06",
    subsection: "clean_vehicle_fleet_incentives",
    pattern:
      /\b(electric\s+vehicle|ev\s+charger|charging\s+infrastructure|clean\s+school\s+bus|zero-emission\s+(?:school\s+bus|bus|truck|fleet|vehicle)|nevi\b|paratransit|public\s+transit|micromobility)\b/i,
    defaultAudiences: ["business", "nonprofit", "individual"],
    assistanceType: "grant",
  },
  {
    primaryCategory: "05",
    subsection: "weatherization_insulation_wap",
    pattern:
      /\b(liheap|weatherization|home\s+energy\s+rebate|heat\s+pump|solar\s+for\s+all|utility\s+bill\s+relief|heating\s+and\s+cooling|energy\s+efficiency\s+rebate)\b/i,
    defaultAudiences: ["homeowner", "individual", "family"],
    assistanceType: "rebate",
  },
  {
    primaryCategory: "13",
    subsection: "farm_grants_equipment",
    pattern:
      /\b(agriculture|farmer|rancher|beginning\s+farmer|specialty\s+crop|usda\s+rural|nrsc|eqip|conservation\s+stewardship|livestock|crop\s+disaster|reap\b|value-added\s+producer|forestry|timber)\b/i,
    defaultAudiences: ["farmer", "business"],
    assistanceType: "grant",
  },
  {
    primaryCategory: "14",
    subsection: "environmental_grants_epa",
    pattern:
      /\b(brownfield|watershed|clean\s+water|drinking\s+water|superfund|climate\s+pollution|air\s+quality|wildfire\s+resilience|ecosystem|wetland|endangered\s+species|invasive\s+species|environmental\s+justice|recycling|solar|renewable\s+energy|department\s+of\s+the\s+environment|natural\s+resources)\b/i,
    defaultAudiences: ["nonprofit", "business"],
    assistanceType: "grant",
  },
  {
    primaryCategory: "09",
    subsection: "free_civil_legal_aid_lsc",
    pattern:
      /\b(legal\s+services|legal\s+aid|fair\s+housing\s+enforcement|domestic\s+violence\s+legal|victim\s+justice|indigent\s+defense|low-income\s+taxpayer\s+clinic|immigration\s+legal)\b/i,
    defaultAudiences: ["individual", "family", "nonprofit"],
    assistanceType: "legal_aid",
  },
  {
    primaryCategory: "08",
    subsection: "wioa_workforce_vocational_training",
    pattern:
      /\b(workforce\s+training|wioa\b|apprenticeship|job\s+corps|vocational\s+training|career\s+and\s+technical\s+education|cybersecurity\s+workforce|skill\s+development|talent\s+marketplace|department\s+of\s+labor)\b/i,
    defaultAudiences: ["individual", "student"],
    assistanceType: "training",
  },
  {
    primaryCategory: "12",
    subsection: "unemployment_benefits_insurance",
    pattern:
      /\b(unemployment\s+insurance|reemployment|resea\b|dislocated\s+worker|layoff\s+transition|youth\s+employment|on-the-job\s+training)\b/i,
    defaultAudiences: ["individual"],
    assistanceType: "grant",
  },
  {
    primaryCategory: "07",
    subsection: "academic_research_funding",
    pattern:
      /\b(pell\s+grant|scholarship|fellowship|higher\s+education|university\s+research|hbcu|stem\s+education|doctoral|postdoctoral|nih\s+r01|academic\s+research|student\s+aid|nasa\s+internships?|aeronautics|lunar|human\s+lander|state\s+library|public\s+schools|department\s+of\s+education)\b/i,
    defaultAudiences: ["student", "nonprofit"],
    assistanceType: "grant",
  },
  {
    primaryCategory: "03",
    subsection: "public_health_coverage",
    pattern:
      /\b(medicaid|chip\b|community\s+health\s+center|fqhc|samhsa|mental\s+health|substance\s+use|opioid|ryan\s+white|hiv|maternal\s+health|clinical\s+trial|biomedical|disease\s+control|cdc\b|public\s+health|surgical|surgeries|digital\s+health|autoimmun|preclinical|department\s+of\s+health|behavioral\s+health)\b/i,
    defaultAudiences: ["individual", "nonprofit"],
    assistanceType: "grant",
  },
  {
    primaryCategory: "10",
    subsection: "small_business_startup_grants",
    pattern:
      /\b(small\s+business|entrepreneur|startup|sba\b|sbdc|ssbci|cdfi|minority\s+business|export\s+promotion|economic\s+development|xtech|wargaming)\b/i,
    defaultAudiences: ["business"],
    assistanceType: "grant",
  },
  {
    primaryCategory: "11",
    subsection: "arts_humanities_science_research",
    pattern:
      /\b(nonprofit|501\(c\)|arts\s+endowment|council\s+on\s+the\s+arts|nysca\b|arts\s+support|arts\s+council|humanities|museum|historic\s+preservation|charitable|civic\s+engagement|community\s+foundation|americorps)\b/i,
    defaultAudiences: ["nonprofit"],
    assistanceType: "grant",
  },
  {
    primaryCategory: "17",
    subsection: "disaster_relief_fema_sba",
    pattern:
      /\b(fema\b|disaster\s+relief|emergency\s+management|hazard\s+mitigation|firefighter\s+grant|afg\b|bric\b|flood\s+mitigation)\b/i,
    defaultAudiences: ["individual", "family", "homeowner", "nonprofit"],
    assistanceType: "grant",
  },
  {
    primaryCategory: "01",
    subsection: "cash_assistance",
    pattern:
      /\b(tanf\b|snap\b|food\s+stamp|tefap\b|emergency\s+food|low-income\s+family|poverty\s+reduction|social\s+services\s+block\s+grant)\b/i,
    defaultAudiences: ["individual", "family"],
    assistanceType: "cash",
  },
];

function classifyByAlnPrefix(
  aln: string
): { primaryCategory: string; subsection: string; audiences: AudienceType[] } | null {
  const clean = aln.trim();
  if (!clean) return null;

  if (clean.startsWith("10.5")) {
    return {
      primaryCategory: "01",
      subsection: "food_assistance",
      audiences: ["individual", "family"],
    };
  }
  if (clean.startsWith("10.")) {
    return {
      primaryCategory: "13",
      subsection: "farm_grants_equipment",
      audiences: ["farmer", "business"],
    };
  }
  if (clean.startsWith("14.")) {
    return {
      primaryCategory: "02",
      subsection: "affordable_housing",
      audiences: ["homeowner", "individual", "family"],
    };
  }
  if (clean.startsWith("15.") || clean.startsWith("66.")) {
    return {
      primaryCategory: "14",
      subsection: "environmental_grants_epa",
      audiences: ["nonprofit", "business"],
    };
  }
  if (clean.startsWith("16.")) {
    return {
      primaryCategory: "09",
      subsection: "consumer_tax_victim_justice",
      audiences: ["individual", "nonprofit"],
    };
  }
  if (clean.startsWith("17.")) {
    return {
      primaryCategory: "08",
      subsection: "wioa_workforce_vocational_training",
      audiences: ["individual", "student"],
    };
  }
  if (clean.startsWith("20.")) {
    return {
      primaryCategory: "06",
      subsection: "clean_vehicle_fleet_incentives",
      audiences: ["business", "nonprofit"],
    };
  }
  if (clean.startsWith("45.")) {
    return {
      primaryCategory: "11",
      subsection: "arts_humanities_science_research",
      audiences: ["nonprofit"],
    };
  }
  if (clean.startsWith("47.")) {
    return {
      primaryCategory: "07",
      subsection: "academic_research_funding",
      audiences: ["student", "nonprofit"],
    };
  }
  if (clean.startsWith("59.")) {
    return {
      primaryCategory: "10",
      subsection: "small_business_startup_grants",
      audiences: ["business"],
    };
  }
  if (clean.startsWith("64.")) {
    return {
      primaryCategory: "16",
      subsection: "va_compensation_pension",
      audiences: ["veteran", "disability"],
    };
  }
  if (clean.startsWith("81.")) {
    return {
      primaryCategory: "05",
      subsection: "weatherization_insulation_wap",
      audiences: ["homeowner", "business"],
    };
  }
  if (clean.startsWith("84.")) {
    return {
      primaryCategory: "07",
      subsection: "student_grants_pell_federal_aid",
      audiences: ["student", "nonprofit"],
    };
  }
  if (clean.startsWith("93.6") || clean.startsWith("93.57")) {
    return {
      primaryCategory: "04",
      subsection: "childcare_subsidies_ccdf",
      audiences: ["family", "nonprofit"],
    };
  }
  if (clean.startsWith("93.04") || clean.startsWith("93.05")) {
    return {
      primaryCategory: "15",
      subsection: "senior_nutrition_caregiver",
      audiences: ["senior", "family"],
    };
  }
  if (clean.startsWith("93.")) {
    return {
      primaryCategory: "03",
      subsection: "public_health_coverage",
      audiences: ["individual", "nonprofit"],
    };
  }
  if (clean.startsWith("97.")) {
    return {
      primaryCategory: "17",
      subsection: "disaster_relief_fema_sba",
      audiences: ["individual", "homeowner", "nonprofit"],
    };
  }

  return null;
}

function detectLoanOrAssistanceType(
  text: string,
  fundingInstrument?: string,
  defaultType: AssistanceType = "grant"
): { assistanceType: AssistanceType; isLoanNotGrant: boolean } {
  const combined = `${text} ${fundingInstrument ?? ""}`;
  const isLoan =
    /\b(direct\s+loan|guaranteed\/insured\s+loan|microloan|revolving\s+loan\s+fund|loan\s+program|sba\s+7\(a\)|sba\s+504|disaster\s+loan)\b/i.test(
      combined
    ) && !/\bgrant\b/i.test(fundingInstrument ?? "");

  if (isLoan) {
    return { assistanceType: "loan", isLoanNotGrant: true };
  }
  if (/\b(tax\s+credit|tax\s+deduction|eitc|ctc)\b/i.test(text)) {
    return { assistanceType: "tax_credit", isLoanNotGrant: false };
  }
  if (/\brebate\b/i.test(text)) {
    return { assistanceType: "rebate", isLoanNotGrant: false };
  }
  if (/\bvoucher\b/i.test(text)) {
    return { assistanceType: "voucher", isLoanNotGrant: false };
  }
  return { assistanceType: defaultType, isLoanNotGrant: false };
}

/**
 * Classifies any incoming grant or public opportunity across Categories 01-16,
 * guaranteeing that valid opportunities without a specialized match are safely routed
 * to Category 17 (other-government-community -> general_federal_other_grants) rather than dropped.
 */
export function classifyOpportunity(
  input: OpportunityClassificationInput
): OpportunityClassificationResult {
  const text = `${input.title} ${input.description ?? ""} ${input.agencyName ?? ""}`.trim();
  let primaryCategory = "17";
  let subsection = "general_federal_other_grants";
  let audiences: AudienceType[] = [];
  let defaultAssist: AssistanceType = "grant";

  let matched = false;
  for (const rule of TITLE_BODY_RULES) {
    if (rule.pattern.test(text)) {
      primaryCategory = rule.primaryCategory;
      subsection = rule.subsection;
      audiences = [...rule.defaultAudiences];
      defaultAssist = rule.assistanceType ?? "grant";
      matched = true;
      break;
    }
  }

  if (!matched && input.alns && input.alns.length > 0) {
    for (const aln of input.alns) {
      const alnMatch = classifyByAlnPrefix(aln);
      if (alnMatch) {
        primaryCategory = alnMatch.primaryCategory;
        subsection = alnMatch.subsection;
        audiences = [...alnMatch.audiences];
        matched = true;
        break;
      }
    }
  }

  // Enrich audience list cleanly from eligibility signals
  const audienceSet = new Set<AudienceType>(audiences);
  if (input.isBusinessEligible) audienceSet.add("business");
  if (input.isNonprofitEligible) audienceSet.add("nonprofit");
  if (input.isIndividualEligible) audienceSet.add("individual");
  if (input.isStudentEligible) audienceSet.add("student");
  if (audienceSet.size === 0) {
    if (input.isTribalOrLocalGovEligible) {
      audienceSet.add("nonprofit");
    } else {
      audienceSet.add("individual");
    }
  }

  const { assistanceType, isLoanNotGrant } = detectLoanOrAssistanceType(
    text,
    input.fundingInstrument,
    defaultAssist
  );

  // Compute up to 2 relevant cross-listed categories for discoverability
  const crossSet = new Set<string>();
  for (const rule of TITLE_BODY_RULES) {
    if (
      rule.primaryCategory !== primaryCategory &&
      rule.pattern.test(text) &&
      crossSet.size < 2
    ) {
      crossSet.add(rule.primaryCategory);
    }
  }

  return {
    primaryCategory,
    subsection,
    crossListedCategories: Array.from(crossSet),
    audienceTypes: Array.from(audienceSet),
    assistanceType,
    isLoanNotGrant,
  };
}
