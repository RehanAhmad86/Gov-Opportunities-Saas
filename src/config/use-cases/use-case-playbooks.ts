import type { FinderGoalKey } from "@/lib/validation/platform-query-params";
import type { AudienceType } from "@/types/ingestion";

export interface UseCasePlaybook {
  slug: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  heroSummary: string;
  finderFilters: {
    audience?: AudienceType;
    goal: FinderGoalKey;
  };
  calculatorHref: string;
  calculatorLabel: string;
  localHelpCategory: string;
  localHelpLabel: string;
  relatedCategories: Array<{ label: string; href: string }>;
  checklist: string[];
  complianceTrack?: {
    badge: string;
    heading: string;
    steps: Array<{ timing: string; title: string; detail: string }>;
  };
}

export const USE_CASE_PLAYBOOKS: UseCasePlaybook[] = [
  {
    slug: "families-and-households",
    title: "Families & Everyday Households",
    shortTitle: "Families & Households",
    subtitle: "Food aid, cash support, childcare subsidies & utility relief",
    heroSummary:
      "Explore published federal rules and income benchmarks for SNAP, WIC, EITC, TANF, CCDF childcare subsidies, LIHEAP utility relief, and county Community Action Agencies.",
    finderFilters: { audience: "family", goal: "cash_food" },
    calculatorHref: "/grants/calculators?tool=fpl",
    calculatorLabel: "Check 2026 FPL & EITC",
    localHelpCategory: "01",
    localHelpLabel: "Find County CAA, WIC & Food Offices",
    relatedCategories: [
      { label: "Financial Assistance", href: "/grants/categories/financial-assistance" },
      { label: "Childcare & Family", href: "/grants/categories/childcare-and-family-support" },
      { label: "Energy & Utilities", href: "/grants/categories/energy-and-utility-assistance" },
    ],
    checklist: [
      "Government photo ID & SSNs (or immigration status docs for household members applying)",
      "Last 30–60 days of pay stubs or Form 1040 AGI for FPL & EITC checks",
      "Signed lease, mortgage statement, or recent utility shutoff notice",
      "Birth certificates / school enrollment records for child-linked credits",
    ],
  },
  {
    slug: "students-and-job-seekers",
    title: "Students & Career Switchers",
    shortTitle: "Students & Learners",
    subtitle: "2026–27 Pell Grants, state scholarships, WIOA training & UI",
    heroSummary:
      "Compare published rules for the 2026–27 Federal Pell Grant ($7,395 max), state promise scholarships, WIOA training, registered apprenticeships, and state Unemployment Insurance.",
    finderFilters: { audience: "student", goal: "education_jobs" },
    calculatorHref: "/grants/calculators?tool=education",
    calculatorLabel: "Estimate 2026–27 Pell & Net Price",
    localHelpCategory: "12",
    localHelpLabel: "Find American Job Centers & Workforce Boards",
    relatedCategories: [
      { label: "Education & Scholarships", href: "/grants/categories/education-and-scholarships" },
      { label: "Training & Skills", href: "/grants/categories/free-training-and-skill-dev" },
      { label: "Employment & UI", href: "/grants/categories/employment-and-unemployment" },
    ],
    checklist: [
      "FSA ID (studentaid.gov) & prior-year tax transcript for FAFSA / SAI",
      "State residency proof (driver's license, lease, or utility bill) for state promise grants",
      "Separation notice / employer wage history if filing Unemployment Insurance",
      "DD-214 or WIOA priority eligibility docs if applying through American Job Centers",
    ],
  },
  {
    slug: "seniors-and-retirees",
    title: "Retirees & Aging Parents (55+ / 65+)",
    shortTitle: "Seniors & Retirees",
    subtitle: "Social Security COLA, Medicare Part B relief, tax freezes & AAA care",
    heroSummary:
      "Review 2026/2027 COLA and Medicare Part B IRMAA brackets, estimate the $6,000 OBBBA Senior Deduction, check QMB/SLMB/QI Part B relief, and locate county property tax freezes.",
    finderFilters: { audience: "senior", goal: "cash_food" },
    calculatorHref: "/grants/calculators?tool=senior",
    calculatorLabel: "Run Senior COLA, IRMAA & $6k Tax Check",
    localHelpCategory: "15",
    localHelpLabel: "Find Area Agencies on Aging (AAA) & Legal Help",
    relatedCategories: [
      { label: "Seniors & Retirement", href: "/grants/categories/senior-citizens-and-retirement" },
      { label: "Healthcare & Medical", href: "/grants/categories/healthcare-and-medical-support" },
      { label: "Legal Aid", href: "/grants/categories/legal-assistance" },
    ],
    checklist: [
      "Proof of age (60+/65+) and primary residence deed/tax bill for state property freezes",
      "Prior-year Form 1040 MAGI (needed for Medicare IRMAA & Schedule 1-A $6k senior deduction)",
      "SSA-1099 / SSI benefit verification letter for Medicare Savings Program (QMB/SLMB/QI)",
      "Medicare card & Rx list when consulting free SHIP counselors",
    ],
  },
  {
    slug: "veterans-and-disability",
    title: "Veterans & People with Disabilities",
    shortTitle: "Veterans & Disability",
    subtitle: "SSDI/SSI, ABLE (<46), VA Comp, SAH housing & GI Bill GIDS",
    heroSummary:
      "Check ABLE (<46 onset) savings rules, 2026/2027 Blind & Non-Blind SGA earnings caps, VA rating benefit ladders (10%–100% P&T), FY27 SAH ($133,042), and free CVSO advocacy.",
    finderFilters: { audience: "veteran", goal: "housing" },
    calculatorHref: "/grants/calculators?tool=disability",
    calculatorLabel: "Run ABLE, SGA & GI Bill GIDS Screener",
    localHelpCategory: "16",
    localHelpLabel: "Find State DVAs, CILs & Accredited CVSOs",
    relatedCategories: [
      { label: "Disability & Veterans", href: "/grants/categories/disability-and-veterans-support" },
      { label: "Housing & Shelter", href: "/grants/categories/housing-assistance" },
      { label: "Legal Aid", href: "/grants/categories/legal-assistance" },
    ],
    checklist: [
      "DD-214 Member 4 / VA Rating Decision Letter / Certificate of Eligibility (COE)",
      "Medical onset documentation (establishing onset <46 for §529A ABLE accounts)",
      "Monthly gross wage stubs if tracking SSA Trial Work Period or SGA thresholds",
      "Use free accredited VSOs / County VSOs — never pay unaccredited claim sharks",
    ],
  },
  {
    slug: "business-and-nonprofits",
    title: "Small Businesses, Nonprofits & Farms",
    shortTitle: "Businesses & NGOs",
    subtitle: "SAM.gov UEI & AOR readiness, SBIR/STTR, 501(c)(3) & USDA grants",
    heroSummary:
      "Avoid automatic Grants.gov rejections with the official Track B federal compliance sequence, and separate non-dilutive R&D / 501(c)(3) grants from repayable SBA loans.",
    finderFilters: { audience: "business", goal: "business_ngo_ag" },
    calculatorHref: "/grants/finder?goal=business_ngo_ag&grantsOnly=true",
    calculatorLabel: "Filter Non-Dilutive Grants Only",
    localHelpCategory: "10",
    localHelpLabel: "Find SBDCs, APEX Accelerators & Ag Offices",
    relatedCategories: [
      { label: "Business Grants", href: "/grants/categories/business-grants-and-funding" },
      { label: "Nonprofit & NGOs", href: "/grants/categories/nonprofit-and-ngo-funding" },
      { label: "Agriculture & Rural", href: "/grants/categories/agriculture-and-rural-dev" },
    ],
    checklist: [
      "Active 12-character SAM.gov UEI (must match legal name & renew annually)",
      "Login.gov account + AOR (Authorized Organization Representative) assigned by EBiz POC",
      "IRS EIN, Articles of Incorporation, or 501(c)(3) Determination Letter",
      "Clean attachment filenames (<50 chars, standard letters/numbers/hyphens, zero duplicates)",
    ],
    complianceTrack: {
      badge: "Verified Grants.gov Compliance Sequence",
      heading: "Track B Federal Grant Readiness (Start 4–6 Weeks Before Deadline)",
      steps: [
        {
          timing: "Weeks 1–6",
          title: "1. Activate SAM.gov & 12-Char UEI",
          detail:
            "Complete entity validation on SAM.gov well ahead of deadlines. Expired or mismatched SAM.gov records trigger automatic rejection—renew annually.",
        },
        {
          timing: "Days 1–3 Post-UEI",
          title: "2. Link Login.gov & Assign AOR Role",
          detail:
            "Create your Grants.gov Login.gov profile and have your organization's EBiz POC assign the Authorized Organization Representative (AOR) submit role.",
        },
        {
          timing: "Weeks 3–4",
          title: "3. Build Workspace & Validate Attachments",
          detail:
            "Use Grants.gov Workspace with compatible PDF software, unique filenames under 50 characters (A–Z, 0–9, hyphens/underscores only), and verify ALN eligibility.",
        },
        {
          timing: "24–48h Early",
          title: "4. Submit Ahead of Exact Eastern Time Cutoff",
          detail:
            "Grants.gov rejects late submissions to the exact second. Aim 24–48 hours early to clear automated system validation.",
        },
      ],
    },
  },
  {
    slug: "disaster-recovery",
    title: "Disaster Survivors & Urgent 211 Relief",
    shortTitle: "Disaster & Urgent Aid",
    subtitle: "OpenFEMA county IA ($44,800/$46,400), 211 food/shelter & SBA loans",
    heroSummary:
      "Check whether your county holds an active FEMA Individual Assistance declaration, reach free nonprofit 211 and Feeding America pantries, verify CPSC recalls, and separate FEMA grants from SBA disaster loans.",
    finderFilters: { audience: "homeowner", goal: "legal_disaster" },
    calculatorHref: "/grants/calculators?tool=disaster",
    calculatorLabel: "Check Live OpenFEMA Counties & Recalls",
    localHelpCategory: "17",
    localHelpLabel: "Find State OEMs, 211 Hubs & Food Banks",
    relatedCategories: [
      { label: "Disaster, 211 & Community", href: "/grants/categories/other-government-community" },
      { label: "Housing & Shelter", href: "/grants/categories/housing-assistance" },
      { label: "Legal Aid", href: "/grants/categories/legal-assistance" },
    ],
    checklist: [
      "Verify county FEMA IA declaration status on OpenFEMA before applying at disasterassistance.gov",
      "Insurance settlement/denial letter + photos of uninsured structural or personal damage",
      "Proof of primary occupancy (lease, deed, or utility bill) & direct deposit info",
      "For immediate food/shelter before FEMA processes: dial 211 (Nonprofit network)",
    ],
  },
];

export function getPlaybookBySlug(slug: string): UseCasePlaybook | undefined {
  return USE_CASE_PLAYBOOKS.find((p) => p.slug === slug);
}
