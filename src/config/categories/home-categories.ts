export type AudienceId =
  | "all"
  | "individual"
  | "family"
  | "student"
  | "homeowner"
  | "business"
  | "nonprofit"
  | "senior"
  | "veteran_disability"
  | "farmer_rural";

export interface AudienceOption {
  id: AudienceId;
  label: string;
}

export interface HomeCategoryItem {
  code: string;
  slug: string;
  title: string;
  shortDesc: string;
  subsections: string[];
  levels: {
    federal: string;
    state: string;
    local: string;
  };
  audiences: Exclude<AudienceId, "all">[];
  sources: string[];
}

export const AUDIENCE_OPTIONS: AudienceOption[] = [
  { id: "all", label: "Everything" },
  { id: "individual", label: "Individuals" },
  { id: "family", label: "Families & Parents" },
  { id: "homeowner", label: "Homeowners & Renters" },
  { id: "student", label: "Students & Learners" },
  { id: "business", label: "Small Businesses" },
  { id: "nonprofit", label: "Nonprofits & NGOs" },
  { id: "senior", label: "Seniors (55+ / 65+)" },
  { id: "veteran_disability", label: "Veterans & Disability" },
  { id: "farmer_rural", label: "Farmers & Rural" },
];

export const HOME_CATEGORIES: HomeCategoryItem[] = [
  {
    code: "01",
    slug: "financial-assistance",
    title: "Financial Assistance",
    shortDesc: "Cash aid, SNAP & WIC food benefits, emergency relief, and refundable tax credits.",
    subsections: ["Cash Assistance (TANF)", "Food Aid (SNAP & WIC)", "Emergency Relief", "EITC & Child Tax Credit", "Low-Income Utility Aid"],
    levels: { federal: "TANF, SNAP, WIC, IRS EITC & CTC", state: "State cash & EITC match programs", local: "County crisis & food pantry networks" },
    audiences: ["individual", "family", "senior"],
    sources: ["USA.gov", "ASPE FPL API", "IRS", "SAM.gov API"],
  },
  {
    code: "02",
    slug: "housing-assistance",
    title: "Housing Assistance",
    shortDesc: "Section 8 vouchers, rental aid, public housing, first-time buyer support, and shelter.",
    subsections: ["Rental & Eviction Relief", "Housing Choice Vouchers", "Public & Affordable Housing", "First-Time Homebuyer Grants", "Homelessness & Shelter"],
    levels: { federal: "HUD Section 8, HOME, FHA, Continuum of Care", state: "State Housing Finance Agencies (HFAs)", local: "Local PHA waitlists & municipal shelters" },
    audiences: ["individual", "family", "homeowner", "senior", "veteran_disability"],
    sources: ["HUD ArcGIS", "PHA Portal", "HUD Exchange"],
  },
  {
    code: "03",
    slug: "healthcare-and-medical-support",
    title: "Healthcare & Medical",
    shortDesc: "Medicaid, CHIP, Medicare navigation, ACA marketplace, HRSA clinics, and Rx aid.",
    subsections: ["Medicaid & CHIP", "Medicare & MSP / Extra Help", "ACA Marketplace & SHIP", "HRSA Community Clinics", "Mental Health & Dental"],
    levels: { federal: "CMS Medicaid/Medicare, HealthCare.gov, HRSA", state: "State Medicaid plans, CHIP, SPAPs", local: "FQHC sliding-fee clinics & county health" },
    audiences: ["individual", "family", "senior", "veteran_disability"],
    sources: ["Medicaid.gov", "CMS Provider API", "HRSA"],
  },
  {
    code: "04",
    slug: "childcare-and-family-support",
    title: "Childcare & Family",
    shortDesc: "Childcare subsidies, Head Start, paid family leave, foster care, and school meals.",
    subsections: ["Childcare Subsidies (CCDF)", "Head Start & Early Head Start", "Maternity & Paid Family Leave", "Foster & Adoption Support", "WIC & School Meals"],
    levels: { federal: "ACF CCDF, Head Start, USDA School Meals", state: "State Child Care Portals & Paid Leave", local: "County Resource & Referral (CCR&R) offices" },
    audiences: ["family", "individual"],
    sources: ["ChildCare.gov", "HeadStart.gov", "Grants.gov"],
  },
  {
    code: "05",
    slug: "energy-and-utility-assistance",
    title: "Energy & Utility Aid",
    shortDesc: "LIHEAP bill relief, home weatherization, heat pump rebates, and 2026 statutory cutoffs.",
    subsections: ["LIHEAP Heating & Cooling", "Weatherization (WAP)", "Home Energy Rebates (HOMES/HEAR)", "Solar & Clean Heat Credits", "Local Utility Discounts"],
    levels: { federal: "HHS LIHEAP, DOE WAP, IRS §25C/§25D status", state: "State Energy Offices & HEAR/HOMES rollouts", local: "Local utilities & Community Action Agencies" },
    audiences: ["homeowner", "individual", "family", "senior"],
    sources: ["DSIRE API", "Energy.gov", "LIHEAP Clearinghouse"],
  },
  {
    code: "06",
    slug: "ev-and-transportation-incentives",
    title: "EV & Transportation",
    shortDesc: "State EV & charger rebates, transit passes, fleet grants, and statutory sunset tracking.",
    subsections: ["Clean Vehicle & Used EV Rules", "State EV & Charger Rebates", "Utility Time-of-Use & Chargers", "Public Transit & Senior Passes", "Clean Fleet & School Buses"],
    levels: { federal: "AFDC Laws, FTA §5310 Transit, EPA Clean Fleets", state: "State EV rebate & voucher programs", local: "Utility charger rebates & city transit passes" },
    audiences: ["individual", "homeowner", "business", "senior", "veteran_disability"],
    sources: ["NREL AFDC API", "FTA", "State Energy Portals"],
  },
  {
    code: "07",
    slug: "education-and-scholarships",
    title: "Education & Scholarships",
    shortDesc: "Pell Grants, FAFSA aid, state tuition grants, loan forgiveness, and campus research.",
    subsections: ["Pell Grants & Federal Aid", "State Scholarships & Promise Grants", "PSLF & Loan Repayment", "HRSA Nurse Corps & Loan Forgive", "Academic Research Grants"],
    levels: { federal: "ED StudentAid, Pell, FSEOG, PSLF, NSF", state: "State Higher-Ed Grant Agencies", local: "Community college promise & municipal funds" },
    audiences: ["student", "family", "individual"],
    sources: ["StudentAid.gov", "College Scorecard API", "HRSA"],
  },
  {
    code: "08",
    slug: "free-training-and-skill-dev",
    title: "Free Training & Skills",
    shortDesc: "WIOA workforce vouchers, registered apprenticeships, trade skills, and certifications.",
    subsections: ["WIOA Training Vouchers (ETPL)", "Registered Apprenticeships", "Digital & Trade Credentials", "State Upskilling Grants", "American Job Centers"],
    levels: { federal: "DOL WIOA, ApprenticeshipUSA, CareerOneStop", state: "State Eligible Training Provider Lists", local: "2,300+ American Job Centers (AJCs)" },
    audiences: ["individual", "student", "veteran_disability"],
    sources: ["CareerOneStop API", "Apprenticeship.gov", "DOL"],
  },
  {
    code: "09",
    slug: "legal-assistance",
    title: "Legal Assistance",
    shortDesc: "Free civil legal aid, eviction defense, family & immigration help, and self-help clinics.",
    subsections: ["LSC Civil Legal Aid", "Eviction & Tenant Defense", "Family & Domestic Violence Legal", "Immigration Legal Support", "Senior & Consumer Clinics"],
    levels: { federal: "LSC Funded Providers, DOJ OVW/Grants", state: "50-State LawHelp Portals & Bar Foundations", local: "County legal aid & courthouse help desks" },
    audiences: ["individual", "family", "senior", "veteran_disability"],
    sources: ["LSC Open Data", "LawHelp.org", "Grants.gov"],
  },
  {
    code: "10",
    slug: "business-grants-and-funding",
    title: "Business Grants & Funding",
    shortDesc: "Small business grants, SBIR/STTR innovation R&D, SBA loans (labeled clearly), and tax incentives.",
    subsections: ["Small Business Grants", "SBIR & STTR Innovation R&D", "SBA Loan Programs (Loan)", "Business & R&D Tax Credits", "Rural & Veteran Business"],
    levels: { federal: "SBA, SBIR.gov, IRS R&D Credit, USDA REAP", state: "State Commerce & SSBCI Capital", local: "City facade grants & local SBDCs" },
    audiences: ["business", "veteran_disability", "farmer_rural"],
    sources: ["SBA", "SBIR API", "USAspending", "Grants.gov"],
  },
  {
    code: "11",
    slug: "nonprofit-and-ngo-funding",
    title: "Nonprofit & NGO Funding",
    shortDesc: "Federal/state nonprofit grants, arts & humanities awards, capacity grants, and direct foundations.",
    subsections: ["Federal Nonprofit Grants", "Arts, Culture & Humanities", "Science & Community Research", "State & Civic NGO Grants", "Private Foundation Direct (Labeled)"],
    levels: { federal: "Grants.gov, NEA, NEH, AmeriCorps, NSF", state: "State Arts & Humanities Councils", local: "Community Foundations & city NGO contracts" },
    audiences: ["nonprofit"],
    sources: ["Grants.gov API", "IRS Exempt Org BMF", "ProPublica 990 API"],
  },
  {
    code: "12",
    slug: "employment-and-unemployment",
    title: "Employment & UI",
    shortDesc: "Unemployment insurance, career counseling, wage subsidies, and rapid re-employment.",
    subsections: ["Unemployment Insurance (UI)", "Disaster Unemployment (DUA)", "CareerOneStop & Job Matching", "Trade Adjustment & Rapid Aid", "Work Opportunity Tax Credit"],
    levels: { federal: "DOL ETA, CareerOneStop, WOTC", state: "53 State/Territory UI Portals & RESEA", local: "County Workforce Boards & AJCs" },
    audiences: ["individual", "business", "veteran_disability"],
    sources: ["CareerOneStop API", "DOL", "State UI Portals"],
  },
  {
    code: "13",
    slug: "agriculture-and-rural-dev",
    title: "Agriculture & Rural Dev",
    shortDesc: "Farm grants, NRCS conservation, FSA loans, rural housing, and crop disaster relief.",
    subsections: ["Value-Added & Farm Grants", "NRCS Conservation (EQIP/CSP)", "FSA Farm & Microloans (Loan)", "Rural Housing & Community Facilities", "Crop & Livestock Disaster Relief"],
    levels: { federal: "USDA FSA, NRCS, Rural Development, RMA", state: "State Departments of Agriculture", local: "2,100+ County USDA Service Centers" },
    audiences: ["farmer_rural", "business", "homeowner"],
    sources: ["Farmers.gov", "USDA RD", "Grants.gov (AG)"],
  },
  {
    code: "14",
    slug: "environment-and-sustainability",
    title: "Environment & Sustainability",
    shortDesc: "EPA environmental grants, watershed conservation, clean-tech incentives, and water rebates.",
    subsections: ["EPA Brownfields & SWIFR", "Clean Tech & Commercial Energy", "Wildlife & Urban Forestry", "Municipal Water & Turf Rebates", "Green Business Incentives"],
    levels: { federal: "EPA, NOAA, USFWS, USBR WaterSMART", state: "State Environmental & Green Banks", local: "Local Water Districts & municipal tree rebates" },
    audiences: ["nonprofit", "business", "homeowner", "farmer_rural"],
    sources: ["EPA Envirofacts", "WaterSense Finder", "Grants.gov"],
  },
  {
    code: "15",
    slug: "senior-citizens-and-retirement",
    title: "Seniors & Retirement",
    shortDesc: "Social Security, unclaimed pensions, Medicare PACE, $6k deduction, property tax freezes & meals.",
    subsections: ["SSA Retirement & SSI Aged", "PBGC & ACL Pension Recovery", "Medicare PACE & Medicaid HCBS", "Senior Property Tax & $6k Tax Rule", "OAA Meals, Caregivers & SCSEP"],
    levels: { federal: "SSA, PBGC, CMS Medicare/PACE, IRS Pub 554, NPS", state: "State Aging Units & 50-State Property Relief", local: "618+ Area Agencies on Aging & County Assessors" },
    audiences: ["senior", "family", "homeowner"],
    sources: ["Eldercare Locator", "CMS Provider API", "PBGC", "Lincoln Inst."],
  },
  {
    code: "16",
    slug: "disability-and-veterans-support",
    title: "Disability & Veterans",
    shortDesc: "SSDI/SSI, ABLE (age <46), VA compensation & healthcare, GI Bill/VET TEC 2.0, SAH/SHA housing.",
    subsections: ["SSDI, SSI & Work Incentives", "ABLE (<46), VR & Independent Living", "VA Compensation, PACT & Pension", "VA Healthcare & Caregivers", "GI Bill, VET TEC 2.0 & SAH/SHA"],
    levels: { federal: "VA Lighthouse APIs, SSA Ticket to Work, ABLE", state: "State DVA (NASDVA), 100% P&T Tax Exemptions", local: "County VSOs, VAMCs, Vet Centers & CILs" },
    audiences: ["veteran_disability", "student", "homeowner", "business"],
    sources: ["VA DataHub (2,116+)", "VA GIDS API", "Grants.gov", "ILRU/NDRN"],
  },
  {
    code: "17",
    slug: "other-government-community",
    title: "Disaster, 211 & Community",
    shortDesc: "OpenFEMA disaster aid, SBA disaster loans, 211 food networks, Lifeline, civic & other public grants.",
    subsections: ["FEMA Disaster Relief & BRIC", "211 Community & Food Banks", "FCC Lifeline & Consumer Safety", "Libraries, 311 & Civic Services", "Unclaimed Property & Other Public Grants"],
    levels: { federal: "OpenFEMA API, SBA Disaster (Loan), Grants.gov, FCC", state: "NAUPA Unclaimed Property & State OEMs", local: "211 Helplines (Nonprofit), County DRCs & 311" },
    audiences: ["individual", "family", "homeowner", "business", "nonprofit"],
    sources: ["OpenFEMA v2 API", "211.org", "Unclaimed.org", "Grants.gov"],
  },
];
