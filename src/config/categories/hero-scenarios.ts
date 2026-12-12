export interface HeroConsoleScenario {
  id: string;
  href: string;
  tabLabel: string;
  categoryLabel: string;
  profileTag: string;
  jurisdiction: string;
  programTitle: string;
  assistanceBadge: string;
  agencySource: string;
  typedSummary: string;
  checklist: string[];
}

export const HERO_SCENARIOS: HeroConsoleScenario[] = [
  {
    id: "cat-01",
    href: "/grants/categories/financial-assistance",
    tabLabel: "Financial & Food",
    categoryLabel: "Financial Assistance & Credits",
    profileTag: "Household & Family",
    jurisdiction: "Federal · State · County",
    programTitle: "SNAP, EITC & Emergency Relief",
    assistanceBadge: "Ongoing + Annual Credit",
    agencySource: "USDA FNS · IRS · ASPE FPL",
    typedSummary:
      "Matching 2026 FPL thresholds, state EITC supplements, and local crisis aid checklists.",
    checklist: ["Photo ID & SSN proof", "Recent income & lease docs"],
  },
  {
    id: "cat-02",
    href: "/grants/categories/housing-assistance",
    tabLabel: "Housing",
    categoryLabel: "Housing & Rental Support",
    profileTag: "Renter & Homebuyer",
    jurisdiction: "Federal HUD · Local PHA",
    programTitle: "Section 8 Vouchers & Buyer Grants",
    assistanceBadge: "Waitlist Status Tracked",
    agencySource: "HUD ArcGIS · Local PHAs",
    typedSummary:
      "Tracking federal housing rules separately from local PHA waitlists and HFA buyer aid.",
    checklist: ["Household income statement", "Local PHA waitlist verify"],
  },
  {
    id: "cat-10",
    href: "/grants/categories/business-grants-and-funding",
    tabLabel: "Business",
    categoryLabel: "Small Business & R&D",
    profileTag: "Startup & Founder",
    jurisdiction: "Federal · State · City",
    programTitle: "SBIR/STTR R&D & City Grants",
    assistanceBadge: "Grants vs. Loans Labeled",
    agencySource: "Grants.gov · SBIR.gov · SBDC",
    typedSummary:
      "Separating non-dilutive R&D and city grants from SBA loans with local SBDC routing.",
    checklist: ["Active SAM.gov UEI", "Project abstract & NAICS"],
  },
  {
    id: "cat-15",
    href: "/grants/categories/senior-citizens-and-retirement",
    tabLabel: "Seniors",
    categoryLabel: "Seniors & Retirement",
    profileTag: "Age 60+ / 65+ & Caregivers",
    jurisdiction: "Federal · State · County AAA",
    programTitle: "Property Tax Relief, $6k Rule & PACE",
    assistanceBadge: "2026–2027 Rules Verified",
    agencySource: "PBGC · CMS · Eldercare AAA",
    typedSummary:
      "Checking 2027 COLA rates, $6k senior tax rules, county tax freezes, and local AAA care.",
    checklist: ["Age & home deed proof", "Prior-year Form 1040 MAGI"],
  },
  {
    id: "cat-16",
    href: "/grants/categories/disability-and-veterans-support",
    tabLabel: "Veterans",
    categoryLabel: "Disability & Veterans",
    profileTag: "Veterans & Disability",
    jurisdiction: "Federal VA · State DVA · CVSO",
    programTitle: "VA SAH Housing, VET TEC 2.0 & ABLE",
    assistanceBadge: "FY27 Caps & ABLE <46",
    agencySource: "VA DataHub · GIDS · NASDVA",
    typedSummary:
      "Checking ABLE <46 eligibility, VET TEC 2.0 slots, VA housing caps, and County VSOs.",
    checklist: ["DD-214 or onset record", "VA Certificate of Eligibility"],
  },
];
