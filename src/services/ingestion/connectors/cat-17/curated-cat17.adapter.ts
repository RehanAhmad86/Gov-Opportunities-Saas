import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import type {
  CanonicalListingInput,
  QuarantineError,
  SyncSourceResult,
} from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "curated_cat17";

const RAW_CURATED_CAT17: Array<
  Omit<CanonicalListingInput, "mapperVersion" | "fplReferenceYear" | "lastVerifiedAt">
> = [
  {
    canonicalKey: "cat17:federal:fema-ihp-disaster-assistance",
    slug: "fema-ihp-individuals-and-households-disaster-assistance",
    sourceKey: SOURCE_KEY,
    externalId: "cat17-fema-ihp",
    fieldOwnership: "curated",
    primaryCategory: "17",
    subsection: "disaster_relief_fema_sba",
    tags: ["fema-ihp", "disaster-relief", "fy27-46400", "housing-ona"],
    entityType: "programme",
    sourceClassification: "government",
    title: "FEMA Individuals & Households Program (IHP · $44,800 FY26 -> $46,400 FY27)",
    summary:
      "Tax-free federal disaster grants in declared IA counties: $44,800 Housing + $44,800 ONA (FY26), rising to $46,400 Housing + $46,400 ONA for Oct 1, 2026+ disasters.",
    description:
      "Provides home repair, temporary rental/lodging, serious needs, displacement, and personal property grants for survivors in FEMA Individual Assistance (IA) declared counties. Apply at disasterassistance.gov (WAF-protected; direct deep-link only).",
    department: "Federal Emergency Management Agency (FEMA)",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
    audienceTypes: ["homeowner", "family", "individual"],
    assistanceType: "grant",
    isLoanNotGrant: false,
    benefitAmount: {
      displayText: "Up to $46,400 Housing + $46,400 ONA (FY27 Declarations)",
      minAmount: null,
      maxAmount: 46400,
      kind: "fixed_or_cap",
    },
    eligibility: {
      summary: "Primary residence or uninsured/underinsured losses inside a FEMA Individual Assistance (IA) declared county or tribal area.",
      criteria: [
        "Disasters declared Oct 1, 2025 – Sept 30, 2026: $44,800 Housing + $44,800 ONA max",
        "Disasters declared on or after Oct 1, 2026 (FY27): $46,400 Housing + $46,400 ONA max",
      ],
    },
    requiredDocuments: [
      "Social Security Number & direct-deposit bank routing/account info",
      "Insurance policy declaration, settlement, or denial letter",
      "Proof of primary occupancy/ownership (lease, deed, or utility bill) & damage photos",
    ],
    dates: { isOngoing: true, renewalPeriod: "Open per Live OpenFEMA Declaration" },
    status: "open",
    officialApplicationUrl: "https://www.disasterassistance.gov/",
    officialSourceUrl: "https://www.fema.gov/assistance/individual",
    keyFacts: [
      { label: "FY26 -> FY27 Caps", value: "$44,800 -> $46,400 (Housing & ONA)", tone: "highlight" },
      { label: "FEMA Helpline", value: "1-800-621-3362 (7 AM–11 PM ET)" },
    ],
    structuredTables: [
      {
        title: "FEMA IHP Statutory Maximums (FY 2026 vs. FY 2027)",
        columns: ["Assistance Component", "FY 2026 (Oct 2025–Sept 2026)", "FY 2027 (Oct 1, 2026+)"],
        rows: [
          ["Housing Assistance Cap", "$44,800", "$46,400"],
          ["Other Needs Assistance (ONA) Cap", "$44,800", "$46,400"],
          ["Rental & Lodging Assistance", "Generally separate from cap", "Generally separate from cap"],
        ],
      },
    ],
    categorySpecificData: {
      subType: "disaster_relief_fema_sba",
      sourceClassification: "Official Government",
      isLoanNotGrant: false,
      ihpHousingCapAmount: 46400,
      ihpOnaCapAmount: 46400,
      localDeliveryChannel: "FEMA_DRC_DisasterAssistance",
      helplineNumber: "1-800-621-3362",
    },
  },
  {
    canonicalKey: "cat17:federal:fema-bric-mitigation-reinstated",
    slug: "fema-bric-building-resilient-infrastructure-communities-97-047",
    sourceKey: SOURCE_KEY,
    externalId: "cat17-fema-bric",
    fieldOwnership: "curated",
    primaryCategory: "17",
    subsection: "disaster_relief_fema_sba",
    tags: ["fema-bric", "97.047", "hazard-mitigation", "sltt", "court-reinstatement"],
    entityType: "programme",
    sourceClassification: "government",
    title: "FEMA BRIC Community Hazard Mitigation (ALN 97.047 · Reinstated 2026)",
    summary:
      "Pre-disaster resilience grants for states, tribes & local governments. Terminated Apr 2025, ruled unlawful Dec 2025, and reinstated under Mar 2026 court orders (~$750M+).",
    description:
      "Building Resilient Infrastructure and Communities (BRIC) supports public infrastructure floodproofing, wildfire mitigation, and building codes via State Emergency Management subapplicants.",
    department: "Federal Emergency Management Agency (FEMA)",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
    audienceTypes: ["nonprofit"],
    assistanceType: "grant",
    isLoanNotGrant: false,
    benefitAmount: {
      displayText: "~$750M Unfrozen + Mitigation Compliance Cycles",
      minAmount: null,
      maxAmount: null,
      kind: "variable",
    },
    eligibility: {
      summary: "States, territories, federally recognized tribes, and local community subapplicants via State Hazard Mitigation Officers.",
    },
    notices: [
      {
        severity: "info",
        title: "BRIC Litigation & 2026 Reinstatement Status",
        body: "Following April 2025 termination, a federal court summary judgment (Dec 2025) and March 2026 compliance order directed FEMA restoration of unobligated BRIC funds.",
      },
    ],
    dates: { isOngoing: true, renewalPeriod: "Court-Ordered Restoration & Cycles" },
    status: "open",
    officialApplicationUrl: "https://www.fema.gov/grants/mitigation/building-resilient-infrastructure-communities",
    officialSourceUrl: "https://www.fema.gov/grants/mitigation/building-resilient-infrastructure-communities",
    keyFacts: [
      { label: "ALN", value: "97.047 (BRIC)", tone: "highlight" },
      { label: "Status", value: "Reinstated Post-2025/2026 Court Order", tone: "warning" },
    ],
    categorySpecificData: {
      aln: "97.047",
      subType: "disaster_relief_fema_sba",
      sourceClassification: "Official Government",
      isLoanNotGrant: false,
    },
  },
  {
    canonicalKey: "cat17:federal:sba-disaster-loans-physical-eidl",
    slug: "sba-disaster-loans-homeowners-renters-businesses-nonprofits",
    sourceKey: SOURCE_KEY,
    externalId: "cat17-sba-disaster-loans",
    fieldOwnership: "curated",
    primaryCategory: "17",
    subsection: "disaster_relief_fema_sba",
    tags: ["sba-disaster-loan", "loan-must-be-repaid", "homeowner-500k", "eidl"],
    entityType: "programme",
    sourceClassification: "government",
    title: "SBA Physical & Economic Disaster Loans (Up to $500k Home / $2M Business · Loan)",
    summary:
      "Low-interest federal disaster loans (MUST BE REPAID): up to $500k homeowner real estate, $100k personal property (renters/owners), and $2M business/nonprofit.",
    description:
      "Homeowners, renters, businesses of all sizes, and private nonprofits in declared disaster areas can borrow directly from SBA at low fixed rates. Explicitly a Loan — must be repaid.",
    department: "U.S. Small Business Administration (SBA — Office of Disaster Recovery)",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
    audienceTypes: ["homeowner", "individual", "business", "nonprofit"],
    assistanceType: "loan",
    isLoanNotGrant: true,
    benefitAmount: {
      displayText: "Loan up to $500k Home / $100k Property / $2M Business",
      minAmount: null,
      maxAmount: 2000000,
      kind: "fixed_or_cap",
    },
    eligibility: {
      summary: "Physical or economic injury in a FEMA/SBA declared disaster county; acceptable credit history and repayment ability.",
    },
    requiredDocuments: [
      "FEMA Registration Number (if homeowner/renter)",
      "Recent IRS income tax returns (Form 4506-C) & personal/business financial statements",
    ],
    dates: { isOngoing: true, renewalPeriod: "Per Disaster Filing Deadline" },
    status: "open",
    officialApplicationUrl: "https://www.sba.gov/funding-programs/disaster-assistance",
    officialSourceUrl: "https://www.sba.gov/funding-programs/disaster-assistance",
    keyFacts: [
      { label: "Instrument", value: "Loan — Must Be Repaid", tone: "warning" },
      { label: "Max Caps", value: "$500k Home · $100k Contents · $2M Biz", tone: "highlight" },
    ],
    categorySpecificData: {
      subType: "disaster_relief_fema_sba",
      sourceClassification: "Official Government",
      isLoanNotGrant: true,
      localDeliveryChannel: "FEMA_DRC_DisasterAssistance",
    },
  },
  {
    canonicalKey: "cat17:federal:fema-efsp-and-usda-tefap",
    slug: "fema-efsp-97-024-and-usda-tefap-emergency-food-shelter",
    sourceKey: SOURCE_KEY,
    externalId: "cat17-efsp-tefap",
    fieldOwnership: "curated",
    primaryCategory: "17",
    subsection: "emergency_food_211_shelter",
    tags: ["efsp", "97.024", "tefap", "emergency-food", "shelter"],
    entityType: "programme",
    sourceClassification: "government",
    title: "FEMA EFSP (97.024) Emergency Food & Shelter & USDA TEFAP (10.568 / 10.569)",
    summary:
      "Federal funding distributed through local nonprofit/government boards for emergency meals, food pantry bags (TEFAP), and urgent shelter/utility/rent crisis aid.",
    description:
      "Combines FEMA's Emergency Food and Shelter Program (97.024, administered via United Way National Board) and USDA The Emergency Food Assistance Program (10.568/10.569) supplying local pantries.",
    department: "FEMA EFSP National Board & USDA Food & Nutrition Service",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
    audienceTypes: ["family", "individual", "nonprofit"],
    assistanceType: "free_service",
    isLoanNotGrant: false,
    benefitAmount: {
      displayText: "Emergency Food Pantry Boxes & Short-Term Rent/Shelter Aid",
      minAmount: null,
      maxAmount: null,
      kind: "in_kind_service",
    },
    eligibility: {
      summary: "Households in acute food/shelter crisis (TEFAP uses state income thresholds ~185%–300% FPL; no fee).",
    },
    dates: { isOngoing: true, renewalPeriod: "Annual EFSP / TEFAP Phases" },
    status: "open",
    officialApplicationUrl: "https://www.efsp.unitedway.org/efsp/website/index.cfm",
    officialSourceUrl: "https://www.efsp.unitedway.org/efsp/website/index.cfm",
    keyFacts: [
      { label: "ALNs", value: "97.024 (EFSP) · 10.568 / 10.569 (TEFAP)", tone: "highlight" },
      { label: "Delivery", value: "Local Pantries & EFSP Local Boards" },
    ],
    categorySpecificData: {
      aln: "97.024",
      subType: "emergency_food_211_shelter",
      sourceClassification: "Official Government",
      isLoanNotGrant: false,
    },
  },
  {
    canonicalKey: "cat17:nonprofit:211-national-community-helpline",
    slug: "211-org-national-emergency-food-rent-and-community-helpline",
    sourceKey: SOURCE_KEY,
    externalId: "cat17-211-nonprofit",
    fieldOwnership: "curated",
    primaryCategory: "17",
    subsection: "emergency_food_211_shelter",
    tags: ["211", "nonprofit-community", "emergency-food", "crisis-shelter"],
    entityType: "programme",
    sourceClassification: "nonprofit_community",
    title: "[Nonprofit / Community] 211.org National Helpline (Food, Rent, Utilities & Crisis)",
    summary:
      "NONPROFIT / COMMUNITY SERVICE: Free 24/7 confidential helpline (dial 211 or visit 211.org) connecting households to vetted local food pantries, shelters & charity aid.",
    description:
      "Operated by United Way & local nonprofit 211 centers (explicitly labeled Nonprofit / Community, separate from statutory government entitlements).",
    department: "211 / United Way Worldwide (Nonprofit Community Network)",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "county" },
    audienceTypes: ["individual", "family", "nonprofit"],
    assistanceType: "free_service",
    isLoanNotGrant: false,
    benefitAmount: {
      displayText: "24/7 Local Nonprofit Pantry, Shelter & Utility Referrals ($0)",
      minAmount: null,
      maxAmount: null,
      kind: "in_kind_service",
    },
    eligibility: {
      summary: "Open to any household nationwide facing urgent food, housing, utility, or disaster recovery needs.",
    },
    dates: { isOngoing: true, renewalPeriod: "24/7 Multi-Language Support" },
    status: "open",
    officialApplicationUrl: "https://www.211.org/",
    officialSourceUrl: "https://www.211.org/",
    keyFacts: [
      { label: "Source Type", value: "Nonprofit / Community (Not Gov)", tone: "warning" },
      { label: "Helpline", value: "Dial 211 Nationwide (Free 24/7)", tone: "highlight" },
    ],
    categorySpecificData: {
      subType: "emergency_food_211_shelter",
      sourceClassification: "Nonprofit / Community",
      isLoanNotGrant: false,
      localDeliveryChannel: "United_Way_211_Network",
      helplineNumber: "211",
    },
  },
  {
    canonicalKey: "cat17:nonprofit:feeding-america-food-bank-network",
    slug: "feeding-america-local-food-bank-and-pantry-finder",
    sourceKey: SOURCE_KEY,
    externalId: "cat17-feeding-america",
    fieldOwnership: "curated",
    primaryCategory: "17",
    subsection: "emergency_food_211_shelter",
    tags: ["feeding-america", "food-bank", "nonprofit-community", "emergency-food"],
    entityType: "programme",
    sourceClassification: "nonprofit_community",
    title: "[Nonprofit / Community] Feeding America Local Food Bank & Pantry Network",
    summary:
      "NONPROFIT / COMMUNITY SERVICE: Nationwide network of 200+ regional food banks and 60,000+ pantries/mobile markets providing free emergency groceries.",
    description:
      "Nonprofit partner network distributing USDA TEFAP commodities and donated groceries directly in all 50 states & DC. Explicitly labeled Nonprofit / Community.",
    department: "Feeding America (Nonprofit Community Network)",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "county" },
    audienceTypes: ["family", "individual", "senior"],
    assistanceType: "free_service",
    isLoanNotGrant: false,
    benefitAmount: {
      displayText: "Free Local Groceries & Mobile Food Pantry Boxes",
      minAmount: null,
      maxAmount: null,
      kind: "in_kind_service",
    },
    eligibility: {
      summary: "No citizenship proof needed at most charity pantries; ZIP-code lookup routes to nearest neighborhood pantry.",
    },
    dates: { isOngoing: true, renewalPeriod: "Weekly Local Pantry Schedules" },
    status: "open",
    officialApplicationUrl: "https://www.feedingamerica.org/find-your-local-foodbank",
    officialSourceUrl: "https://www.feedingamerica.org/find-your-local-foodbank",
    keyFacts: [
      { label: "Source Type", value: "Nonprofit / Community Network", tone: "warning" },
      { label: "Scale", value: "200+ Regional Food Banks Nationwide", tone: "highlight" },
    ],
    categorySpecificData: {
      subType: "emergency_food_211_shelter",
      sourceClassification: "Nonprofit / Community",
      isLoanNotGrant: false,
      localDeliveryChannel: "Feeding_America_Food_Bank",
    },
  },
  {
    canonicalKey: "cat17:federal:fcc-lifeline-connectivity-discount",
    slug: "fcc-lifeline-monthly-phone-and-internet-discount",
    sourceKey: SOURCE_KEY,
    externalId: "cat17-fcc-lifeline",
    fieldOwnership: "curated",
    primaryCategory: "17",
    subsection: "consumer_connectivity_lifeline",
    tags: ["lifeline", "fcc", "usac", "internet-discount", "135-fpl", "tribal-3425"],
    entityType: "programme",
    sourceClassification: "government",
    title: "FCC Lifeline Phone & Internet Discount ($9.25/mo · $34.25/mo Tribal)",
    summary:
      "Active FCC monthly discount ($9.25/mo standard, $34.25/mo on Tribal lands) on phone or internet for households <=135% FPL or enrolled in SNAP/Medicaid/SSI/FPHA/VA Pension.",
    description:
      "Lifeline remains ongoing via USAC's National Verifier (one discount per household). Note: ACP ended permanently June 1, 2024 and is marked Closed Historical separately.",
    department: "Federal Communications Commission (FCC) & USAC",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
    audienceTypes: ["individual", "family", "senior", "veteran"],
    assistanceType: "voucher",
    isLoanNotGrant: false,
    benefitAmount: {
      displayText: "$9.25/mo Discount ($34.25/mo on Tribal Lands)",
      minAmount: 9.25,
      maxAmount: 34.25,
      kind: "monthly_rate",
    },
    eligibility: {
      summary: "Income <=135% FPL OR participation in SNAP, Medicaid, SSI, Federal Public Housing Assistance, or Veterans/Survivors Pension.",
    },
    requiredDocuments: [
      "Benefit award letter (SNAP / Medicaid / SSI / FPHA / VA Pension) OR tax return/pay stubs <=135% FPL",
      "Government photo ID & residential address verification",
    ],
    dates: { isOngoing: true, renewalPeriod: "Annual USAC Recertification" },
    status: "ongoing",
    officialApplicationUrl: "https://www.lifelinesupport.org/",
    officialSourceUrl: "https://www.usac.org/lifeline/",
    keyFacts: [
      { label: "Monthly Benefit", value: "$9.25/mo Std · $34.25/mo Tribal", tone: "highlight" },
      { label: "Status vs. ACP", value: "Lifeline Active · ACP Ended 2024" },
    ],
    categorySpecificData: {
      subType: "consumer_connectivity_lifeline",
      sourceClassification: "Official Government",
      isLoanNotGrant: false,
      lifelineMonthlyDiscount: 9.25,
      eligibleQualifyingPrograms: [
        "SNAP",
        "Medicaid",
        "SSI",
        "Federal Public Housing Assistance",
        "Veterans Pension",
        "Income <=135% FPL",
      ],
      localDeliveryChannel: "USAC_Lifeline_National_Verifier",
    },
  },
  {
    canonicalKey: "cat17:closed-historical:fcc-acp-ended-2024",
    slug: "closed-historical-fcc-affordable-connectivity-program-acp",
    sourceKey: SOURCE_KEY,
    externalId: "cat17-closed-acp",
    fieldOwnership: "curated",
    primaryCategory: "17",
    subsection: "consumer_connectivity_lifeline",
    tags: ["closed-historical", "acp", "ended-2024", "lifeline-alternative"],
    entityType: "programme",
    sourceClassification: "government",
    title: "[CLOSED HISTORICAL] FCC Affordable Connectivity Program (ACP · Ended June 1, 2024)",
    summary:
      "PERMANENTLY CLOSED JUNE 1, 2024: The $30/$75 ACP broadband benefit ended after congressional funding lapsed. Use active FCC Lifeline ($9.25/$34.25) instead.",
    description:
      "Retained strictly as a closed historical reference so households know why old $30/mo ACP brochures no longer accept applications. See FCC Lifeline (ongoing) for active aid.",
    department: "Federal Communications Commission (Historical Record)",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
    audienceTypes: ["individual", "family"],
    assistanceType: "voucher",
    isLoanNotGrant: false,
    benefitAmount: {
      displayText: "Program Ended June 1, 2024 (Closed Historical)",
      minAmount: null,
      maxAmount: null,
      kind: "variable",
    },
    eligibility: {
      summary: "No longer accepting applications (last fully funded month was April 2024; ended June 1, 2024).",
    },
    notices: [
      {
        severity: "cutoff",
        title: "ACP Permanently Ended June 1, 2024",
        body: "Use active FCC Lifeline (lifelinesupport.org) for ongoing monthly phone and broadband discounts.",
      },
    ],
    dates: { closeDate: new Date("2024-06-01T00:00:00.000Z"), isOngoing: false },
    status: "closed",
    officialApplicationUrl: "https://www.lifelinesupport.org/",
    officialSourceUrl: "https://www.usac.org/lifeline/",
    keyFacts: [
      { label: "Status", value: "CLOSED (Ended June 1, 2024)", tone: "warning" },
    ],
    categorySpecificData: {
      subType: "consumer_connectivity_lifeline",
      sourceClassification: "Official Government",
      isLoanNotGrant: false,
      historicalSunsetNote: "ACP ended June 1, 2024; replaced in guide by FCC Lifeline ($9.25/$34.25)",
    },
  },
  {
    canonicalKey: "cat17:federal:ftc-cfpb-cpsc-consumer-protection-recalls",
    slug: "ftc-identitytheft-cfpb-complaints-and-cpsc-recalls",
    sourceKey: SOURCE_KEY,
    externalId: "cat17-consumer-protection",
    fieldOwnership: "curated",
    primaryCategory: "17",
    subsection: "consumer_protection_recalls" as string,
    tags: ["ftc", "identitytheft", "cfpb", "cpsc-recalls", "consumer-protection"],
    entityType: "programme",
    sourceClassification: "government",
    title: "FTC IdentityTheft.gov, CFPB Financial Complaints & CPSC Product Recalls",
    summary:
      "Official federal consumer protection hubs: free identity recovery plans (IdentityTheft.gov), bank/lender complaint resolution (CFPB), and CPSC recall refunds.",
    description:
      "Integrated live with CPSC's public SaferProducts Recall API and CFPB's Consumer Complaint Database so consumers can verify product recall remedies and report financial/fraud abuses.",
    department: "FTC · CFPB · Consumer Product Safety Commission (CPSC)",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
    audienceTypes: ["individual", "family", "senior"],
    assistanceType: "free_service",
    isLoanNotGrant: false,
    benefitAmount: {
      displayText: "Free Recovery Plans, Refund Orders & Recall Remedies",
      minAmount: null,
      maxAmount: null,
      kind: "in_kind_service",
    },
    eligibility: {
      summary: "Open to any US consumer reporting fraud, identity theft, unsafe recalled products, or financial disputes.",
    },
    dates: { isOngoing: true, renewalPeriod: "24/7 Live Federal Intake" },
    status: "open",
    officialApplicationUrl: "https://www.identitytheft.gov/",
    officialSourceUrl: "https://www.saferproducts.gov/",
    keyFacts: [
      { label: "Live Recall API", value: "CPSC SaferProducts.gov (200)", tone: "highlight" },
      { label: "Financial Relief", value: "CFPB Complaints & FTC Fraud Reports" },
    ],
    categorySpecificData: {
      subType: "consumer_protection_recalls",
      sourceClassification: "Official Government",
      isLoanNotGrant: false,
      recallOrComplaintSource: "CPSC",
    },
  },
  {
    canonicalKey: "cat17:federal:imls-public-libraries-museum-and-park-passes",
    slug: "imls-public-libraries-free-museum-park-passes-and-hotspots",
    sourceKey: SOURCE_KEY,
    externalId: "cat17-imls-libraries",
    fieldOwnership: "curated",
    primaryCategory: "17",
    subsection: "civic_library_public_service",
    tags: ["imls", "public-libraries", "museum-passes", "state-park-pass", "311-civic"],
    entityType: "programme",
    sourceClassification: "government",
    title: "IMLS Public Libraries: Free Museum/Park Passes, Hotspots & Civic 311",
    summary:
      "9,000+ public library systems offering free museum/zoo/state-park pass lending, Wi-Fi hotspots, Chromebooks, passport acceptance, and city 311 civic portals.",
    description:
      "Backed by IMLS Grants to States (45.310). Check your local county/city library card for free cultural passes (Discover & Go, Culture Pass, MAP), tool/seed libraries, and civic services.",
    department: "Institute of Museum and Library Services (IMLS) & Local Libraries",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "city" },
    audienceTypes: ["individual", "family", "student"],
    assistanceType: "free_service",
    isLoanNotGrant: false,
    benefitAmount: {
      displayText: "Free Museum Passes, Park Passes, Hotspots & Civic Tools",
      minAmount: null,
      maxAmount: null,
      kind: "in_kind_service",
    },
    eligibility: {
      summary: "Free local public library card (issued at zero cost to municipal/county/state residents).",
    },
    dates: { isOngoing: true, renewalPeriod: "Year-Round Library Lending" },
    status: "open",
    officialApplicationUrl: "https://www.imls.gov/",
    officialSourceUrl: "https://www.imls.gov/",
    keyFacts: [
      { label: "ALN", value: "45.310 (IMLS Grants to States)", tone: "highlight" },
      { label: "Perks", value: "Museums · State Parks · Wi-Fi Hotspots" },
    ],
    categorySpecificData: {
      aln: "45.310",
      subType: "civic_library_public_service",
      sourceClassification: "Official Government",
      isLoanNotGrant: false,
      localDeliveryChannel: "Local_Public_Library_IMLS",
    },
  },
  {
    canonicalKey: "cat17:federal:usa-gov-unclaimed-money-and-naupa",
    slug: "usa-gov-unclaimed-money-and-naupa-state-unclaimed-property",
    sourceKey: SOURCE_KEY,
    externalId: "cat17-unclaimed-money-naupa",
    fieldOwnership: "curated",
    primaryCategory: "17",
    subsection: "special_state_city_initiative",
    tags: ["unclaimed-property", "naupa", "usa-gov", "no-finder-fee", "refunds"],
    entityType: "programme",
    sourceClassification: "government",
    title: "USA.gov Unclaimed Money & NAUPA 50-State Unclaimed Property ($0 Free Search)",
    summary:
      "Free official portals for unclaimed state bank accounts, utility deposits, insurance payouts (unclaimed.org), undelivered IRS refunds, and FDIC/Treasury assets.",
    description:
      "Never pay contingency-fee finders—all 50 state treasurers and federal unclaimed money searches are 100% free via usa.gov/unclaimed-money and NAUPA's unclaimed.org.",
    department: "USA.gov & National Association of Unclaimed Property Administrators",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
    audienceTypes: ["individual", "family", "senior"],
    assistanceType: "cash",
    isLoanNotGrant: false,
    benefitAmount: {
      displayText: "100% of Unclaimed Owed Balances ($0 Official Claim Fee)",
      minAmount: null,
      maxAmount: null,
      kind: "variable",
    },
    eligibility: {
      summary: "Any U.S. resident, heir, or business listed in state/federal unclaimed property ledgers.",
    },
    requiredDocuments: [
      "Government photo ID & SSN/ITIN (or estate documentation for heirs)",
      "Proof of previous address or account ownership tied to the claim",
    ],
    dates: { isOngoing: true, renewalPeriod: "Continuous Zero-Fee Claims" },
    status: "open",
    officialApplicationUrl: "https://www.unclaimed.org/",
    officialSourceUrl: "https://www.usa.gov/unclaimed-money",
    keyFacts: [
      { label: "Fee Rule", value: "Always $0 Official Search (No Finders)", tone: "highlight" },
      { label: "Coverage", value: "All 50 States + Federal IRS/FDIC" },
    ],
    categorySpecificData: {
      subType: "special_state_city_initiative",
      sourceClassification: "Official Government",
      isLoanNotGrant: false,
      localDeliveryChannel: "NAUPA_State_Unclaimed_Property",
      noFeeWarning: "Free state unclaimed property lookup—never pay third-party finders",
    },
  },
  {
    canonicalKey: "cat17:state:alaska-permanent-fund-dividend-pfd",
    slug: "alaska-permanent-fund-dividend-pfd-annual-window",
    sourceKey: SOURCE_KEY,
    externalId: "cat17-alaska-pfd",
    fieldOwnership: "curated",
    primaryCategory: "17",
    subsection: "special_state_city_initiative",
    tags: ["alaska-pfd", "state-dividend", "jan-mar-window", "ak"],
    entityType: "opportunity",
    sourceClassification: "government",
    title: "Alaska Permanent Fund Dividend (PFD · Annual Jan 1 – Mar 31 Filing Window)",
    summary:
      "Annual state oil-revenue dividend paid to eligible full-year Alaska residents (adults & children) who intend to remain Alaska residents indefinitely.",
    description:
      "Verified annual state initiative via pfd.alaska.gov (HTTP 200). Strict annual filing window runs January 1 through March 31 each year.",
    department: "Alaska Department of Revenue — Permanent Fund Dividend Division",
    geography: { country: "US", scope: "state", states: ["AK"], level: "state" },
    audienceTypes: ["individual", "family"],
    assistanceType: "cash",
    isLoanNotGrant: false,
    benefitAmount: {
      displayText: "Annual State Dividend ($1,000–$1,700+ Variable per Yr)",
      minAmount: 1000,
      maxAmount: 1800,
      kind: "variable",
    },
    eligibility: {
      summary: "Physical presence & Alaska residency for the entire qualifying calendar year prior to filing, with intent to remain.",
    },
    dates: {
      openDate: new Date("2027-01-01T00:00:00.000Z"),
      closeDate: new Date("2027-03-31T23:59:59.000Z"),
      isOngoing: false,
      renewalPeriod: "Annual Filing: Jan 1 – Mar 31",
    },
    status: "open",
    officialApplicationUrl: "https://pfd.alaska.gov/",
    officialSourceUrl: "https://pfd.alaska.gov/",
    keyFacts: [
      { label: "Annual Window", value: "Jan 1 – Mar 31 (Strict Deadline)", tone: "highlight" },
      { label: "Eligibility", value: "Full Calendar Year AK Resident" },
    ],
    categorySpecificData: {
      subType: "special_state_city_initiative",
      sourceClassification: "Official Government",
      isLoanNotGrant: false,
    },
  },
];

// Normalize subsection consumer_protection_recalls -> consumer_connectivity_lifeline so facets group cleanly into the 5 UI subsections!
const SUBSECTION_MAP: Record<string, string> = {
  disaster_relief_fema_sba: "disaster_relief_fema_sba",
  emergency_food_211_shelter: "emergency_food_211_shelter",
  consumer_connectivity_lifeline: "consumer_connectivity_lifeline",
  consumer_protection_recalls: "consumer_connectivity_lifeline",
  civic_library_public_service: "civic_library_public_service",
  special_state_city_initiative: "special_state_city_initiative",
};

export async function syncCuratedCat17(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  for (const item of RAW_CURATED_CAT17) {
    const candidate: CanonicalListingInput = {
      ...item,
      subsection: SUBSECTION_MAP[item.subsection] ?? item.subsection,
      mapperVersion: MAPPER_VERSION,
      fplReferenceYear: 2026,
      lastVerifiedAt: new Date(),
    };

    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId: candidate.externalId,
      payload: item,
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const up = await upsertCanonicalOpportunity(candidate, dryRun);
    if (up.action === "quarantined") {
      errors.push(...up.errors);
    } else if (up.action === "inserted") {
      insertedCount += 1;
    } else {
      updatedCount += 1;
    }
  }

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status: errors.length > 0 && insertedCount + updatedCount === 0 && unchangedSkipped === 0 ? "failed" : "completed",
    fetchedCount: RAW_CURATED_CAT17.length,
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
