export interface AppealWindowGuide {
  categoryCode: string;
  programArea: string;
  typicalWindow: string;
  actionSteps: string[];
  freeAdvocateLabel: string;
  freeAdvocateHref: string;
  scamWarning: string;
}

const APPEAL_WINDOWS_BY_CATEGORY: Record<string, AppealWindowGuide> = {
  "01": {
    categoryCode: "01",
    programArea: "SNAP, TANF, LIHEAP & Emergency Assistance",
    typicalWindow: "Up to 90 days for SNAP/TANF fair hearings (10–15 days to keep aid continuing)",
    actionSteps: [
      "Read the written Notice of Action for exact missed verification or income calculation numbers.",
      "Submit missing paystubs, utility shutoff notices, or household expense deductions right away—procedural denials often reverse without a formal hearing.",
      "Request a Fair Hearing in writing before the notice deadline if you believe the agency miscalculated countable income.",
    ],
    freeAdvocateLabel: "Find Free Legal Services (LSC) & CAP Offices",
    freeAdvocateHref: "/grants/local-help?category=09&sourceClassification=nonprofit_community",
    scamWarning: "Never pay a middleman or private fee to appeal state SNAP or TANF decisions.",
  },
  "02": {
    categoryCode: "02",
    programArea: "Section 8 PHAs & Housing Relief",
    typicalWindow: "Often 10–30 days from notice date for an Informal Review or Informal Hearing",
    actionSteps: [
      "Request an Informal Review in writing immediately—housing authorities enforce very short deadlines.",
      "Verify whether denial stemmed from background records, address change mail, or outdated income figures.",
    ],
    freeAdvocateLabel: "Find Housing Legal Aid & HUD Counselors",
    freeAdvocateHref: "/grants/local-help?category=02",
    scamWarning: "Only official Public Housing Authorities control Section 8 waitlists.",
  },
  "03": {
    categoryCode: "03",
    programArea: "Medicaid & CHIP",
    typicalWindow: "90 days federal baseline (often 10 days to retain coverage pending appeal)",
    actionSteps: [
      "Confirm whether procedural renewal churn caused loss of coverage—many states reopen within 90 days without a full reapplication.",
      "Submit updated MAGI proof or household exemption details immediately.",
    ],
    freeAdvocateLabel: "Find Healthcare Navigators & Legal Aid",
    freeAdvocateHref: "/grants/local-help?category=03",
    scamWarning: "Avoid commercial lookalike websites that sell short-term non-ACA plans as Medicaid.",
  },
  "12": {
    categoryCode: "12",
    programArea: "State Unemployment Insurance (UI)",
    typicalWindow: "Strict 10–30 calendar days depending on state notice",
    actionSteps: [
      "Calendar the exact mail/portal deadline printed on your Determination Notice.",
      "Prepare employer separation emails, pay records, and work-search logs for the referee phone hearing.",
    ],
    freeAdvocateLabel: "Find UI Legal Clinics & American Job Centers",
    freeAdvocateHref: "/grants/local-help?category=12",
    scamWarning: "State workforce agencies never charge to process an Unemployment appeal.",
  },
  "16": {
    categoryCode: "16",
    programArea: "SSA Disability (SSDI/SSI) & VA Claims",
    typicalWindow: "SSA: 60 days for Reconsideration/ALJ · VA: 1 year for Supplemental Claim or Higher-Level Review",
    actionSteps: [
      "For VA decisions, file a Supplemental Claim with new/relevant medical evidence or choose Higher-Level Review within 1 year to preserve effective dates.",
      "For SSDI/SSI, submit Form SSA-561 within 60 days and gather updated physician functional assessments.",
    ],
    freeAdvocateLabel: "Find Free Accredited County VSOs & Disability Legal Aid",
    freeAdvocateHref: "/grants/local-help?category=16",
    scamWarning: "Never pay unaccredited 'claim sharks' for initial VA disability filings—accredited County/State VSOs are 100% free.",
  },
  "17": {
    categoryCode: "17",
    programArea: "FEMA Individual Assistance (IHP)",
    typicalWindow: "60 days from the FEMA determination letter date",
    actionSteps: [
      "Most initial FEMA IA denials happen because insurance settlement/denial letters or occupancy proof weren't uploaded yet.",
      "Upload dated repair estimates, contractor invoices, or insurance denial letters with your signed appeal statement.",
    ],
    freeAdvocateLabel: "Find Disaster Legal Services & State OEM Hubs",
    freeAdvocateHref: "/grants/local-help?category=17",
    scamWarning: "Disaster inspections and FEMA appeals are always free.",
  },
};

const DEFAULT_APPEAL_GUIDE: AppealWindowGuide = {
  categoryCode: "general",
  programArea: "Public Benefits & Agency Programs",
  typicalWindow: "Typically 15–60 days from official written determination date",
  actionSteps: [
    "Review the official notice for specific missing documents or eligibility criteria cited.",
    "Resubmit missing documentation or file a written Request for Reconsideration before the agency deadline.",
  ],
  freeAdvocateLabel: "Find Free Legal Aid & Local Advocates",
  freeAdvocateHref: "/grants/local-help?category=09",
  scamWarning: "Public benefit & grant appeals never require third-party retainer fees for initial submissions.",
};

export function getAppealGuideForCategory(
  categoryCode: string
): AppealWindowGuide {
  return APPEAL_WINDOWS_BY_CATEGORY[categoryCode] ?? DEFAULT_APPEAL_GUIDE;
}
