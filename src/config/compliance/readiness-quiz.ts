import type { ReadinessTrack } from "@/models/DocumentReadiness";

export interface ReadinessQuizQuestion {
  itemKey: string;
  question: string;
  docTitle: string;
  categoryTag: string;
  helperTip: string;
}

export const HOUSEHOLD_READINESS_QUIZ: ReadinessQuizQuestion[] = [
  {
    itemKey: "photo_id",
    question: "Do you have a valid, unexpired government photo ID?",
    docTitle: "Unexpired Government Photo ID",
    categoryTag: "Identity",
    helperTip: "Driver's license, state ID card, or US passport.",
  },
  {
    itemKey: "ssn_itin_proof",
    question: "Do you have Social Security or ITIN records for applicants?",
    docTitle: "Social Security Card or ITIN Verification",
    categoryTag: "Identity",
    helperTip: "Needed by most benefit offices to verify household members.",
  },
  {
    itemKey: "paystubs_30d",
    question: "Do you have the last 30–60 days of paystubs or benefit letters?",
    docTitle: "Last 30–60 Days Income Proof",
    categoryTag: "Income",
    helperTip: "Most SNAP, Medicaid, and utility programs require income within 30 days.",
  },
  {
    itemKey: "tax_return_1040",
    question: "Do you have your latest federal tax return (Form 1040) or IRS transcript?",
    docTitle: "Latest Federal Tax Return or IRS Transcript",
    categoryTag: "Income",
    helperTip: "Used for student aid, tax credits, and annual income verification.",
  },
  {
    itemKey: "housing_utility_proof",
    question: "Do you have your current signed lease, mortgage statement, or deed?",
    docTitle: "Signed Lease Agreement, Mortgage, or Deed",
    categoryTag: "Housing",
    helperTip: "Shows housing costs and current physical address for rent/FEMA aid.",
  },
  {
    itemKey: "utility_bill_recent",
    question: "Do you have a recent electric, gas, or water bill (last 30 days)?",
    docTitle: "Latest Utility Bill (Electric, Gas, or Water)",
    categoryTag: "Housing",
    helperTip: "Must show applicant name, service address, and account balance.",
  },
  {
    itemKey: "dependent_records",
    question: "Do you have birth certificates or school records for dependents?",
    docTitle: "Birth Certificates / Dependent & School Proof",
    categoryTag: "Family",
    helperTip: "Required if claiming childcare subsidies, WIC, or family credits.",
  },
  {
    itemKey: "bank_direct_deposit",
    question: "Do you have recent bank statements or direct-deposit account details?",
    docTitle: "Recent Bank Statement / Direct Deposit Info",
    categoryTag: "Financial",
    helperTip: "Needed when asset caps apply or aid is paid via direct deposit.",
  },
  {
    itemKey: "fafsa_fsa_id",
    question: "Do you have medical, disability (VA/SSA), or StudentAid FSA ID proof ready?",
    docTitle: "Medical / VA / SSA Letter or StudentAid FSA ID",
    categoryTag: "Program Specific",
    helperTip: "Keep award letters or FSA ID ready if applying for health or school aid.",
  },
  {
    itemKey: "portal_email_access",
    question: "Do you have an active personal email and portal login for agency updates?",
    docTitle: "Active Personal Email & Agency Portal Login",
    categoryTag: "Portal Access",
    helperTip: "Agencies send interview requests and verification deadlines by email/portal.",
  },
];

export const ORG_READINESS_QUIZ: ReadinessQuizQuestion[] = [
  {
    itemKey: "irs_ein_determination",
    question: "Do you have your IRS EIN letter and state business/corporate formation docs?",
    docTitle: "IRS EIN Letter & Articles of Incorporation / LLC",
    categoryTag: "Legal",
    helperTip: "Must match the exact legal entity name registered with your state.",
  },
  {
    itemKey: "state_good_standing",
    question: "Is your business or nonprofit active and in good standing with the state?",
    docTitle: "State Certificate of Good Standing / Registration",
    categoryTag: "Legal",
    helperTip: "Confirm annual corporate reports and state charity filings are current.",
  },
  {
    itemKey: "nonprofit_501c3_letter",
    question: "If applying as a nonprofit, do you have your IRS 501(c)(3) determination letter?",
    docTitle: "IRS 501(c)(3) Tax-Exempt Determination Letter",
    categoryTag: "Tax Status",
    helperTip: "Required by nearly all foundation and nonprofit federal grant programs.",
  },
  {
    itemKey: "sam_gov_uei",
    question: "Is your 12-character Unique Entity Identifier (UEI) active in SAM.gov?",
    docTitle: "Active 12-Character SAM.gov UEI Registration",
    categoryTag: "Registrations",
    helperTip: "Validation can take 2–6 weeks and must be renewed every 12 months.",
  },
  {
    itemKey: "grants_gov_aor",
    question: "Is your Login.gov profile linked with an Authorized Submitter (AOR) role?",
    docTitle: "Login.gov Linked & AOR Submitter Role Assigned",
    categoryTag: "Registrations",
    helperTip: "EBiz POC must approve AOR permissions before final online submission.",
  },
  {
    itemKey: "org_project_budget",
    question: "Do you have your annual operating budget and a line-item project budget?",
    docTitle: "Annual Operating Budget & Project Budget",
    categoryTag: "Financial",
    helperTip: "Show realistic personnel, supplies, and indirect cost breakdowns.",
  },
  {
    itemKey: "financial_990_statements",
    question: "Do you have recent financial statements, Form 990, or business tax returns?",
    docTitle: "Financial Statements / Form 990 / Tax Filings",
    categoryTag: "Financial",
    helperTip: "Most funders check 1–2 years of historical financial accountability.",
  },
  {
    itemKey: "board_leadership_bylaws",
    question: "Do you have a current board/leadership roster and governing bylaws?",
    docTitle: "Board / Leadership Roster & Governing Bylaws",
    categoryTag: "Governance",
    helperTip: "Include officer roles, affiliations, and conflict-of-interest policy.",
  },
  {
    itemKey: "program_outcomes_narrative",
    question: "Do you have a written project summary and clear measurable impact goals?",
    docTitle: "Written Project Narrative & Outcome Metrics Plan",
    categoryTag: "Program",
    helperTip: "Define who is served, timeline milestones, and how results are tracked.",
  },
  {
    itemKey: "pdf_filename_clean",
    question: "Are your PDF uploads named under 50 characters with no spaces or symbols?",
    docTitle: "Clean Attachment PDF Names (<50 Chars, No Spaces)",
    categoryTag: "Submission",
    helperTip: "Federal submission portals reject filenames with spaces or long names.",
  },
];

export function getQuizQuestionsForTrack(
  track: ReadinessTrack
): ReadinessQuizQuestion[] {
  return track === "track_b_org" ? ORG_READINESS_QUIZ : HOUSEHOLD_READINESS_QUIZ;
}
