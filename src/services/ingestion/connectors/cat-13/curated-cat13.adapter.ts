import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import type {
  CanonicalListingInput,
  QuarantineError,
  SyncSourceResult,
} from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "curated_cat13";

const CURATED_CAT13_PROGRAMMES: CanonicalListingInput[] = [
  {
    canonicalKey: "cat13:federal:eqip-nrcs-10.912",
    slug: "usda-nrcs-eqip-environmental-quality-incentives-10-912",
    sourceKey: SOURCE_KEY,
    externalId: "cat13-eqip-10.912",
    fieldOwnership: "curated",
    primaryCategory: "13",
    subsection: "nrcs_conservation_crp",
    tags: ["eqip", "nrcs", "high-tunnel", "cost-share", "10.912"],
    entityType: "programme",
    sourceClassification: "government",
    title: "USDA NRCS EQIP — High Tunnels, Irrigation & Conservation Cost-Share (10.912)",
    summary:
      "Reimburses 75% (up to 90% for Beginning, Veteran & Historically Underserved farmers + 50% advance payment) for high tunnels (hoop houses), drip irrigation, fencing, solar livestock watering, and cover crops.",
    description:
      "The Environmental Quality Incentives Program (EQIP, ALN 10.912) is USDA's largest working-lands financial assistance program. Eligible farmers, ranchers, and non-industrial forest landowners install approved conservation practices with advance payments up to 50% available for historically underserved producers.",
    department: "USDA Natural Resources Conservation Service (NRCS)",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
    audienceTypes: ["farmer", "veteran"],
    assistanceType: "rebate",
    isLoanNotGrant: false,
    benefitAmount: {
      displayText: "75% – 90% Cost-Share Reimbursement (50% Advance Option)",
      minAmount: 2500,
      maxAmount: 450000,
      kind: "fixed_or_cap",
    },
    eligibility: {
      summary:
        "Agricultural or forestland producers meeting $900k AGI limit (CCC-941) with control of land and an established FSA Farm & Tract Number.",
      incomeRequirements: "USDA Adjusted Gross Income (AGI) <= $900,000 (Form CCC-941)",
    },
    requiredDocuments: [
      "Free FSA Farm & Tract Number (obtained at local County USDA Service Center)",
      "Deed or written multi-year lease showing land control",
      "Form AD-1026 (Highly Erodible Land & Wetland Compliance)",
      "Form CCC-941 (Average Adjusted Gross Income Certification)",
    ],
    applicationProcedure: [
      "Visit your local County USDA Service Center (FSA + NRCS) to establish a free Farm & Tract Number.",
      "File Form CPA-1200 (Conservation Program Application) with your local NRCS planner.",
      "Complete state batching ranking evaluation before purchasing materials or breaking ground.",
    ],
    dates: { isOngoing: true, renewalPeriod: "state_eqip_batching_cycles" },
    status: "open",
    officialApplicationUrl: "https://www.farmers.gov/working-with-us/USDA-service-centers",
    officialSourceUrl: "https://www.nrcs.usda.gov/programs-initiatives/eqip-environmental-quality-incentives",
    notices: [
      {
        severity: "info",
        title: "First Step: Free FSA Farm & Tract Number",
        body: "Do not install high tunnels or irrigation before receiving a signed NRCS EQIP contract; retroactive expenses are ineligible.",
      },
    ],
    keyFacts: [
      { label: "Cost-Share Rate", value: "75% (90% Beginning/Veteran)", tone: "highlight" },
      { label: "FSA Farm Number", value: "Required (Free at County FSA)", tone: "neutral" },
      { label: "Repayment", value: "None (Cost-Share)", tone: "highlight" },
    ],
    structuredTables: [
      {
        title: "NRCS Cost-Share Tier Comparison",
        columns: ["Producer Tier", "Practice Reimbursement", "Advance Payment Option"],
        rows: [
          ["Standard Agricultural Producer", "Up to 75% of payment schedule", "Upon certified installation"],
          ["Beginning (<10 yrs), Veteran, Socially Disadvantaged", "Up to 90% of payment schedule", "Up to 50% advance payment"],
        ],
      },
    ],
    categorySpecificData: {
      subsection: "nrcs_conservation_crp",
      fundingInstrument: "cost_share_reimbursement",
      aln: "10.912",
      farmProgramRequirements: {
        requiresFsaFarmNumber: true,
        requiresConservationPlan: true,
        requiresAgiCapCompliance: true,
        requiresHelWcCompliance: true,
        repaymentRequired: false,
        matchOrCostSharePercent: "75%–90% cost-share reimbursement",
      },
      eligibleProducerTypes: [
        "beginning_farmer_under_10_yrs",
        "veteran_farmer",
        "historically_underserved_producer",
        "small_or_urban_farm",
        "specialty_crop_or_organic",
      ],
    },
    mapperVersion: MAPPER_VERSION,
    lastVerifiedAt: new Date(),
  },
  {
    canonicalKey: "cat13:federal:csp-nrcs-10.924",
    slug: "usda-nrcs-conservation-stewardship-program-csp-10-924",
    sourceKey: SOURCE_KEY,
    externalId: "cat13-csp-10.924",
    fieldOwnership: "curated",
    primaryCategory: "13",
    subsection: "nrcs_conservation_crp",
    tags: ["csp", "nrcs", "stewardship", "10.924"],
    entityType: "programme",
    sourceClassification: "government",
    title: "USDA NRCS Conservation Stewardship Program (CSP · 10.924)",
    summary:
      "5-year annual stewardship payments (minimum $4,000/yr floor for qualifying contracts, up to $200k over 5 yrs) rewarding whole-farm conservation improvements across cropland, pasture, and forestland.",
    department: "USDA Natural Resources Conservation Service (NRCS)",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
    audienceTypes: ["farmer", "veteran"],
    assistanceType: "cash",
    isLoanNotGrant: false,
    benefitAmount: {
      displayText: "Annual 5-Year Payments ($4,000/yr min – $200,000 cap)",
      minAmount: 4000,
      maxAmount: 200000,
      kind: "fixed_or_cap",
    },
    eligibility: {
      summary:
        "Operators with existing stewardship baseline meeting at least 2 priority resource concerns across the entire agricultural or nonindustrial forest operation.",
    },
    dates: { isOngoing: true, renewalPeriod: "annual_state_ranking" },
    status: "open",
    officialApplicationUrl: "https://www.farmers.gov/working-with-us/USDA-service-centers",
    officialSourceUrl: "https://www.nrcs.usda.gov/programs-initiatives/csp-conservation-stewardship-program",
    keyFacts: [
      { label: "ALN", value: "10.924", tone: "neutral" },
      { label: "Contract Term", value: "5 Years (Renewable)", tone: "highlight" },
    ],
    categorySpecificData: {
      subsection: "nrcs_conservation_crp",
      fundingInstrument: "cost_share_reimbursement",
      aln: "10.924",
      farmProgramRequirements: {
        requiresFsaFarmNumber: true,
        requiresConservationPlan: true,
        repaymentRequired: false,
      },
      eligibleProducerTypes: ["beginning_farmer_under_10_yrs", "forest_landowner", "livestock_dairy_producer"],
    },
    mapperVersion: MAPPER_VERSION,
    lastVerifiedAt: new Date(),
  },
  {
    canonicalKey: "cat13:federal:crp-fsa-10.069",
    slug: "usda-fsa-conservation-reserve-program-crp-10-069",
    sourceKey: SOURCE_KEY,
    externalId: "cat13-crp-10.069",
    fieldOwnership: "curated",
    primaryCategory: "13",
    subsection: "nrcs_conservation_crp",
    tags: ["crp", "fsa", "annual-rental", "10.069"],
    entityType: "programme",
    sourceClassification: "government",
    title: "USDA FSA Conservation Reserve Program (CRP & Grassland CRP · 10.069)",
    summary:
      "10–15 year annual per-acre rental payments plus 50% establishment cost-share in exchange for retiring environmentally sensitive cropland or enrolling working grasslands.",
    department: "USDA Farm Service Agency (FSA)",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
    audienceTypes: ["farmer"],
    assistanceType: "cash",
    isLoanNotGrant: false,
    benefitAmount: {
      displayText: "Annual County Soil Rental Rate/Acre + 50% Establishment Share",
      kind: "variable",
    },
    eligibility: {
      summary:
        "Agricultural producers or landowners of cropland planted 4 of 6 years or eligible working grassland/rangeland with FSA Farm Number.",
    },
    dates: { isOngoing: true, renewalPeriod: "continuous_and_general_signups" },
    status: "open",
    officialApplicationUrl: "https://www.fsa.usda.gov/resources/programs/conservation-reserve-program",
    officialSourceUrl: "https://www.fsa.usda.gov/resources/programs/conservation-reserve-program",
    keyFacts: [
      { label: "ALN", value: "10.069", tone: "neutral" },
      { label: "Contract Length", value: "10 – 15 Years", tone: "highlight" },
    ],
    categorySpecificData: {
      subsection: "nrcs_conservation_crp",
      fundingInstrument: "easement_payment",
      aln: "10.069",
      farmProgramRequirements: { requiresFsaFarmNumber: true, repaymentRequired: false },
      eligibleProducerTypes: ["forest_landowner", "livestock_dairy_producer"],
    },
    mapperVersion: MAPPER_VERSION,
    lastVerifiedAt: new Date(),
  },
  {
    canonicalKey: "cat13:federal:fsa-farm-ownership-10.407",
    slug: "usda-fsa-direct-and-beginning-farmer-ownership-loans-10-407",
    sourceKey: SOURCE_KEY,
    externalId: "cat13-loan-ownership-10.407",
    fieldOwnership: "curated",
    primaryCategory: "13",
    subsection: "fsa_farm_loans",
    tags: ["fsa-loan", "farm-ownership", "beginning-farmer", "loan-must-repay"],
    entityType: "programme",
    sourceClassification: "government",
    title: "USDA FSA Direct Farm Ownership & Beginning Farmer Down Payment Loans (Loan)",
    summary:
      "FIXED-RATE FEDERAL LOAN (NOT A GRANT): Up to $600,000 direct financing (or 45% Down Payment Loan at ~1.5%–4% interest for Beginning & Veteran farmers) to purchase or enlarge farmland.",
    department: "USDA Farm Service Agency (FSA)",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
    audienceTypes: ["farmer", "veteran"],
    assistanceType: "loan",
    isLoanNotGrant: true,
    benefitAmount: {
      displayText: "Loan up to $600,000 Direct (Repayment Required)",
      maxAmount: 600000,
      kind: "fixed_or_cap",
    },
    eligibility: {
      summary:
        "3 years farm management experience within 10 years, U.S. citizenship/permanent residency, acceptable credit history, and inability to obtain commercial credit alone.",
    },
    requiredDocuments: [
      "3 years farm production, yield, and tax return records",
      "Personal & farm balance sheet + cash-flow projection",
      "Farm purchase contract / legal property description",
    ],
    dates: { isOngoing: true, renewalPeriod: "year_round_county_fsa" },
    status: "open",
    officialApplicationUrl: "https://www.fsa.usda.gov/resources/programs/farm-ownership-loans",
    officialSourceUrl: "https://www.fsa.usda.gov/resources/programs/farm-ownership-loans",
    keyFacts: [
      { label: "Loan Cap", value: "$600,000 Direct / $2.25M Guaranteed", tone: "warning" },
      { label: "Repayment", value: "Loan — Up to 40 Yrs", tone: "warning" },
    ],
    categorySpecificData: {
      subsection: "fsa_farm_loans",
      fundingInstrument: "loan",
      aln: "10.407",
      farmProgramRequirements: { requiresFsaFarmNumber: true, repaymentRequired: true },
      eligibleProducerTypes: ["beginning_farmer_under_10_yrs", "veteran_farmer", "historically_underserved_producer"],
    },
    mapperVersion: MAPPER_VERSION,
    lastVerifiedAt: new Date(),
  },
  {
    canonicalKey: "cat13:federal:fsa-microloans-10.406",
    slug: "usda-fsa-farm-microloans-and-youth-loans-10-406",
    sourceKey: SOURCE_KEY,
    externalId: "cat13-loan-microloans-10.406",
    fieldOwnership: "curated",
    primaryCategory: "13",
    subsection: "fsa_farm_loans",
    tags: ["fsa-microloan", "youth-loan", "urban-farm", "loan-must-repay"],
    entityType: "programme",
    sourceClassification: "government",
    title: "USDA FSA Farm Microloans ($50k) & Ag Youth Loans ($5k) (Loan)",
    summary:
      "STREAMLINED FEDERAL LOAN (MUST BE REPAID): Simplified paperwork microloans up to $50,000 for urban farms, specialty crops, hoop houses, tractors, and working capital — plus Youth Loans ages 10–20 up to $5,000.",
    department: "USDA Farm Service Agency (FSA)",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
    audienceTypes: ["farmer", "student"],
    assistanceType: "loan",
    isLoanNotGrant: true,
    benefitAmount: {
      displayText: "Loan: up to $50,000 Microloan · $5,000 Youth Loan",
      minAmount: 5000,
      maxAmount: 50000,
      kind: "fixed_or_cap",
    },
    eligibility: {
      summary:
        "Small/beginning farmers with modified experience pathways (ag mentorship, FFA/4-H, apprenticeship counts toward experience) and Youth ages 10–20 with advisor supervision.",
    },
    dates: { isOngoing: true, renewalPeriod: "year_round_county_fsa" },
    status: "open",
    officialApplicationUrl: "https://www.fsa.usda.gov/resources/programs/microloans",
    officialSourceUrl: "https://www.fsa.usda.gov/resources/programs/microloans",
    keyFacts: [
      { label: "Microloan Cap", value: "$50,000 (Repayment Required)", tone: "warning" },
      { label: "Youth Loan", value: "$5,000 (Ages 10–20)", tone: "neutral" },
    ],
    categorySpecificData: {
      subsection: "fsa_farm_loans",
      fundingInstrument: "loan",
      aln: "10.406",
      farmProgramRequirements: { requiresFsaFarmNumber: true, repaymentRequired: true },
      eligibleProducerTypes: ["beginning_farmer_under_10_yrs", "small_or_urban_farm", "rural_cooperative_or_youth"],
    },
    mapperVersion: MAPPER_VERSION,
    lastVerifiedAt: new Date(),
  },
  {
    canonicalKey: "cat13:federal:fsa-emergency-loans-10.404",
    slug: "usda-fsa-emergency-farm-disaster-loans-10-404",
    sourceKey: SOURCE_KEY,
    externalId: "cat13-loan-emergency-10.404",
    fieldOwnership: "curated",
    primaryCategory: "13",
    subsection: "crop_disaster_relief",
    tags: ["emergency-loan", "disaster", "contiguous-counties", "loan-must-repay"],
    entityType: "programme",
    sourceClassification: "government",
    title: "USDA FSA Emergency Farm Loans (10.404 — Primary & Contiguous Disaster Counties) (Loan)",
    summary:
      "LOW-INTEREST DISASTER LOAN (REPAYMENT REQUIRED): Up to $500,000 when a county receives a USDA Secretarial or Presidential disaster designation — notably covering contiguous bordering counties too.",
    department: "USDA Farm Service Agency (FSA)",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
    audienceTypes: ["farmer"],
    assistanceType: "loan",
    isLoanNotGrant: true,
    benefitAmount: {
      displayText: "Low-Interest Loan up to $500,000 (8-Month Filing Window)",
      maxAmount: 500000,
      kind: "fixed_or_cap",
    },
    eligibility: {
      summary:
        "Established family-sized farm or ranch in a declared primary OR contiguous disaster county suffering >=30% production loss or qualifying physical damage.",
    },
    dates: { isOngoing: true, renewalPeriod: "8_months_post_designation" },
    status: "open",
    officialApplicationUrl: "https://www.fsa.usda.gov/resources/programs/emergency-farm-loans",
    officialSourceUrl: "https://www.fsa.usda.gov/resources/programs/emergency-farm-loans",
    keyFacts: [
      { label: "Contiguous Counties", value: "Eligible for Emergency Loans", tone: "highlight" },
      { label: "Instrument", value: "Low-Interest Loan (Repay)", tone: "warning" },
    ],
    categorySpecificData: {
      subsection: "crop_disaster_relief",
      fundingInstrument: "loan",
      aln: "10.404",
      farmProgramRequirements: { requiresFsaFarmNumber: true, repaymentRequired: true },
      countyDisasterContext: { contiguousCountiesEligible: true },
      eligibleProducerTypes: ["beginning_farmer_under_10_yrs", "livestock_dairy_producer"],
    },
    mapperVersion: MAPPER_VERSION,
    lastVerifiedAt: new Date(),
  },
  {
    canonicalKey: "cat13:federal:scbgp-ams-10.170",
    slug: "usda-ams-specialty-crop-block-grants-scbgp-10-170",
    sourceKey: SOURCE_KEY,
    externalId: "cat13-scbgp-10.170",
    fieldOwnership: "curated",
    primaryCategory: "13",
    subsection: "farm_grants_equipment",
    tags: ["scbgp", "ams", "specialty-crop", "10.170"],
    entityType: "programme",
    sourceClassification: "government",
    title: "USDA AMS Specialty Crop Block Grant Program (SCBGP · 10.170)",
    summary:
      "Non-repayable formula grants awarded through all 50 State Departments of Agriculture supporting fruits, vegetables, tree nuts, dried fruits, horticulture, and nursery crops.",
    department: "USDA Agricultural Marketing Service (AMS) & State Ag Agencies",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
    audienceTypes: ["farmer", "business", "nonprofit"],
    assistanceType: "grant",
    isLoanNotGrant: false,
    benefitAmount: {
      displayText: "$25,000 – $250,000+ State Competitive Subgrants",
      minAmount: 25000,
      maxAmount: 250000,
      kind: "fixed_or_cap",
    },
    eligibility: {
      summary:
        "Producer associations, cooperatives, grower groups, and specialty crop businesses applying through their State Department of Agriculture annual competition.",
    },
    dates: { isOngoing: true, renewalPeriod: "annual_spring_cycle" },
    status: "open",
    officialApplicationUrl: "https://www.ams.usda.gov/services/grants/scbgp",
    officialSourceUrl: "https://www.ams.usda.gov/services/grants/scbgp",
    keyFacts: [
      { label: "ALN", value: "10.170", tone: "neutral" },
      { label: "Repayment", value: "None (Grant)", tone: "highlight" },
    ],
    categorySpecificData: {
      subsection: "farm_grants_equipment",
      fundingInstrument: "grant",
      aln: "10.170",
      farmProgramRequirements: { repaymentRequired: false },
      eligibleProducerTypes: ["specialty_crop_or_organic", "rural_cooperative_or_youth"],
    },
    mapperVersion: MAPPER_VERSION,
    lastVerifiedAt: new Date(),
  },
  {
    canonicalKey: "cat13:federal:occsp-organic-cost-share-10.171",
    slug: "usda-organic-certification-cost-share-program-occsp-10-171",
    sourceKey: SOURCE_KEY,
    externalId: "cat13-occsp-10.171",
    fieldOwnership: "curated",
    primaryCategory: "13",
    subsection: "farm_grants_equipment",
    tags: ["organic", "occsp", "certification", "10.171"],
    entityType: "programme",
    sourceClassification: "government",
    title: "USDA Organic Certification Cost-Share Program (OCCSP · 10.171)",
    summary:
      "Reimburses up to 75% of organic certification costs (up to $750 per certification scope: crops, livestock, wild crops, handling) through county FSA offices or participating state ag agencies.",
    department: "USDA Farm Service Agency (FSA)",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
    audienceTypes: ["farmer", "business"],
    assistanceType: "rebate",
    isLoanNotGrant: false,
    benefitAmount: {
      displayText: "75% of fees up to $750 per organic scope",
      maxAmount: 750,
      kind: "fixed_or_cap",
    },
    eligibility: {
      summary:
        "Certified USDA Organic producers and handlers holding active certification from a USDA-accredited certifying agent.",
    },
    dates: { isOngoing: true, renewalPeriod: "annual_october_deadline" },
    status: "open",
    officialApplicationUrl: "https://www.fsa.usda.gov/resources/programs/organic-certification-cost-share-program-occsp",
    officialSourceUrl: "https://www.ams.usda.gov/services/grants/occsp",
    keyFacts: [
      { label: "Cap", value: "75% up to $750 / scope", tone: "highlight" },
      { label: "ALN", value: "10.171", tone: "neutral" },
    ],
    categorySpecificData: {
      subsection: "farm_grants_equipment",
      fundingInstrument: "cost_share_reimbursement",
      aln: "10.171",
      farmProgramRequirements: { repaymentRequired: false },
      eligibleProducerTypes: ["specialty_crop_or_organic", "small_or_urban_farm"],
    },
    mapperVersion: MAPPER_VERSION,
    lastVerifiedAt: new Date(),
  },
  {
    canonicalKey: "cat13:federal:sare-10.215",
    slug: "usda-sare-farmer-rancher-sustainable-ag-grants-10-215",
    sourceKey: SOURCE_KEY,
    externalId: "cat13-sare-10.215",
    fieldOwnership: "curated",
    primaryCategory: "13",
    subsection: "farm_grants_equipment",
    tags: ["sare", "farmer-grant", "sustainable-ag", "10.215"],
    entityType: "programme",
    sourceClassification: "government",
    title: "USDA SARE Farmer & Rancher Sustainable Agriculture Grants (10.215)",
    summary:
      "Regional non-repayable farmer-led grants ($15,000–$30,000 across Northeast, North Central, Southern, and Western SARE) to test on-farm sustainable innovations — individual farmers typically exempt from complex federal overhead.",
    department: "USDA NIFA / Regional SARE Centers",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
    audienceTypes: ["farmer"],
    assistanceType: "grant",
    isLoanNotGrant: false,
    benefitAmount: {
      displayText: "$15,000 – $30,000 On-Farm Research Grants",
      minAmount: 15000,
      maxAmount: 30000,
      kind: "fixed_or_cap",
    },
    eligibility: {
      summary:
        "Commercial or specialty farmers and ranchers across all 50 states applying directly to their SARE region (NE, NC, S, or W).",
    },
    dates: { isOngoing: true, renewalPeriod: "annual_fall_call" },
    status: "open",
    officialApplicationUrl: "https://www.sare.org/grants/",
    officialSourceUrl: "https://www.sare.org/",
    keyFacts: [
      { label: "Typical Award", value: "$15k – $30k Grant", tone: "highlight" },
      { label: "ALN", value: "10.215", tone: "neutral" },
    ],
    categorySpecificData: {
      subsection: "farm_grants_equipment",
      fundingInstrument: "grant",
      aln: "10.215",
      farmProgramRequirements: { repaymentRequired: false },
      eligibleProducerTypes: ["beginning_farmer_under_10_yrs", "small_or_urban_farm", "specialty_crop_or_organic"],
    },
    mapperVersion: MAPPER_VERSION,
    lastVerifiedAt: new Date(),
  },
  {
    canonicalKey: "cat13:federal:livestock-disaster-lfp-elap-lip",
    slug: "usda-fsa-livestock-disaster-relief-lfp-elap-lip",
    sourceKey: SOURCE_KEY,
    externalId: "cat13-livestock-disaster",
    fieldOwnership: "curated",
    primaryCategory: "13",
    subsection: "crop_disaster_relief",
    tags: ["lfp", "elap", "lip", "drought", "livestock"],
    entityType: "programme",
    sourceClassification: "government",
    title: "USDA FSA Livestock Disaster Indemnity (LFP Drought · ELAP Honeybees · LIP)",
    summary:
      "Direct disaster indemnity payments (not loans) for grazing losses during U.S. Drought Monitor D2/D3/D4 triggers (LFP 10.089), livestock mortality from extreme weather (LIP 10.088), and emergency feed/water/bee losses (ELAP 10.091).",
    department: "USDA Farm Service Agency (FSA)",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
    audienceTypes: ["farmer"],
    assistanceType: "cash",
    isLoanNotGrant: false,
    benefitAmount: {
      displayText: "60%–75% of Standard Feed Cost / Livestock Market Value",
      kind: "percentage",
    },
    eligibility: {
      summary:
        "Livestock, dairy, and honeybee producers operating in qualifying drought/disaster counties who submit timely notice of loss and FSA Form CCC-853/CCC-851.",
    },
    dates: { isOngoing: true, renewalPeriod: "notice_of_loss_window" },
    status: "open",
    officialApplicationUrl: "https://www.fsa.usda.gov/programs-and-services/disaster-assistance-program/index",
    officialSourceUrl: "https://www.fsa.usda.gov/programs-and-services/disaster-assistance-program/index",
    keyFacts: [
      { label: "ALNs", value: "10.088 · 10.089 · 10.091", tone: "neutral" },
      { label: "Repayment", value: "None (Indemnity Payment)", tone: "highlight" },
    ],
    categorySpecificData: {
      subsection: "crop_disaster_relief",
      fundingInstrument: "disaster_indemnity_payment",
      aln: "10.089",
      farmProgramRequirements: { requiresFsaFarmNumber: true, repaymentRequired: false },
      eligibleProducerTypes: ["livestock_dairy_producer"],
    },
    mapperVersion: MAPPER_VERSION,
    lastVerifiedAt: new Date(),
  },
  {
    canonicalKey: "cat13:federal:arc-plc-subsidies",
    slug: "usda-fsa-arc-and-plc-commodity-price-and-revenue-support",
    sourceKey: SOURCE_KEY,
    externalId: "cat13-arc-plc",
    fieldOwnership: "curated",
    primaryCategory: "13",
    subsection: "agricultural_subsidies",
    tags: ["arc", "plc", "commodity", "price-support"],
    entityType: "programme",
    sourceClassification: "government",
    title: "USDA FSA Agriculture Risk Coverage (ARC) & Price Loss Coverage (PLC)",
    summary:
      "Safety-net commodity payments triggered when county revenue or national crop market prices fall below statutory reference thresholds across 22 covered commodities.",
    department: "USDA Farm Service Agency (FSA)",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
    audienceTypes: ["farmer"],
    assistanceType: "cash",
    isLoanNotGrant: false,
    benefitAmount: {
      displayText: "Per-Base-Acre Revenue / Reference Price Deficiency Payments",
      kind: "variable",
    },
    eligibility: {
      summary:
        "Producers sharing in risk of covered commodities on farms with historical base acres electing annual ARC-CO, ARC-IC, or PLC coverage at their County FSA office.",
    },
    dates: { isOngoing: true, renewalPeriod: "annual_march_election" },
    status: "open",
    officialApplicationUrl: "https://www.fsa.usda.gov/resources/programs/arc-plc",
    officialSourceUrl: "https://www.fsa.usda.gov/resources/programs/arc-plc",
    keyFacts: [
      { label: "Election", value: "Annual County FSA", tone: "highlight" },
      { label: "AGI Limit", value: "$900k (CCC-941)", tone: "neutral" },
    ],
    categorySpecificData: {
      subsection: "agricultural_subsidies",
      fundingInstrument: "price_or_revenue_subsidy",
      aln: "10.113",
      farmProgramRequirements: {
        requiresFsaFarmNumber: true,
        requiresAgiCapCompliance: true,
        repaymentRequired: false,
      },
      eligibleProducerTypes: ["beginning_farmer_under_10_yrs", "small_or_urban_farm"],
    },
    mapperVersion: MAPPER_VERSION,
    lastVerifiedAt: new Date(),
  },
  {
    canonicalKey: "cat13:federal:rural-dev-crosslinks",
    slug: "usda-rural-development-housing-reap-vapg-and-community-crosslinks",
    sourceKey: SOURCE_KEY,
    externalId: "cat13-rd-crosslinks",
    fieldOwnership: "curated",
    primaryCategory: "13",
    subsection: "rural_business_housing_development",
    tags: ["reap", "vapg", "rbdg", "rural-housing", "cross-category"],
    entityType: "programme",
    sourceClassification: "government",
    title: "USDA Rural Dev Cross-Links — REAP Solar (10.868), VAPG (10.352) & Rural Housing",
    summary:
      "Canonical guide linking producers directly to USDA REAP 50% Farm Energy Grants (Categories 05 & 10), Value-Added Producer Grants up to $250k (Cat. 10), Section 502/504 Rural Housing (Cat. 02), and Community Facilities (Cat. 11).",
    department: "USDA Rural Development (Cross-Category Hub)",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
    audienceTypes: ["farmer", "homeowner", "business", "nonprofit"],
    assistanceType: "grant",
    isLoanNotGrant: false,
    benefitAmount: {
      displayText: "Up to 50% Solar REAP · $250k VAPG Working Capital · 1%–2% 504 Housing",
      kind: "variable",
    },
    eligibility: {
      summary:
        "Agricultural producers (>=50% gross income from ag for REAP), independent producers (VAPG), rural homeowners (502/504), and rural public/nonprofit entities.",
    },
    dates: { isOngoing: true, renewalPeriod: "rolling_federal" },
    status: "open",
    officialApplicationUrl: "https://www.rd.usda.gov/programs-services",
    officialSourceUrl: "https://www.rd.usda.gov/programs-services",
    keyFacts: [
      { label: "REAP & VAPG", value: "Category 10 (Live)", tone: "highlight" },
      { label: "502/504 & 10.766", value: "Categories 02 & 11", tone: "neutral" },
    ],
    categorySpecificData: {
      subsection: "rural_business_housing_development",
      fundingInstrument: "grant",
      crossCategoryRef: {
        category: "10",
        note: "USDA VAPG (10.352), RBDG (10.351) & REAP (10.868) live in Categories 05 & 10; 502/504 live in Category 02; Community Facilities (10.766) lives in Category 11.",
      },
      eligibleProducerTypes: ["beginning_farmer_under_10_yrs", "rural_cooperative_or_youth"],
    },
    mapperVersion: MAPPER_VERSION,
    lastVerifiedAt: new Date(),
  },
];

export async function syncCuratedCat13(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  for (const programme of CURATED_CAT13_PROGRAMMES) {
    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId: programme.externalId,
      payload: { ...programme, lastVerifiedAt: undefined },
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const resUpsert = await upsertCanonicalOpportunity(programme, dryRun);
    if (resUpsert.action === "quarantined") errors.push(...resUpsert.errors);
    else if (resUpsert.action === "inserted") insertedCount += 1;
    else updatedCount += 1;
  }

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status: errors.length > 0 && insertedCount + updatedCount === 0 ? "failed" : "completed",
    fetchedCount: CURATED_CAT13_PROGRAMMES.length,
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors: errors.slice(0, 20),
    durationMs: Date.now() - startedAt,
  };
}
