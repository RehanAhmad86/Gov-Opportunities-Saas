import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import type {
  CanonicalListingInput,
  QuarantineError,
  SyncSourceResult,
} from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "curated_cat14";

const CURATED_CAT14_PROGRAMMES: CanonicalListingInput[] = [
  {
    canonicalKey: "cat14:federal:epa-brownfields-66.818",
    slug: "epa-brownfields-assessment-cleanup-and-rlf-grants-66-818",
    sourceKey: SOURCE_KEY,
    externalId: "cat14-epa-brownfields-66.818",
    fieldOwnership: "curated",
    primaryCategory: "14",
    subsection: "environmental_grants_epa",
    tags: ["epa", "brownfields", "remediation", "66.818"],
    entityType: "programme",
    sourceClassification: "government",
    title: "EPA Brownfields Assessment, Cleanup & Revolving Loan Fund Grants (66.818)",
    summary:
      "$400,000 to $5,000,000 competitive EPA grants enabling municipalities, tribes, land banks, and nonprofits to assess, safely clean up, and sustainably reuse contaminated former industrial properties.",
    department: "U.S. Environmental Protection Agency (EPA Office of Brownfields)",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
    audienceTypes: ["nonprofit", "business"],
    assistanceType: "grant",
    isLoanNotGrant: false,
    benefitAmount: {
      displayText: "$400,000 – $5,000,000 Competitive Remediation Grants",
      minAmount: 400000,
      maxAmount: 5000000,
      kind: "fixed_or_cap",
    },
    eligibility: {
      summary:
        "Local governments, states, tribes, regional councils, land clearance authorities, and 501(c)(3) nonprofits with Phase I/II environmental site status.",
    },
    requiredDocuments: [
      "Active SAM.gov UEI & Grants.gov Workspace",
      "Phase I / Phase II Environmental Site Assessment (ASTM E1527)",
      "Threshold eligibility & state environmental agency acknowledgment letter",
    ],
    dates: { isOngoing: true, renewalPeriod: "annual_fall_nofo" },
    status: "open",
    officialApplicationUrl: "https://www.epa.gov/brownfields",
    officialSourceUrl: "https://www.epa.gov/grants",
    keyFacts: [
      { label: "ALN", value: "66.818", tone: "neutral" },
      { label: "Award Cap", value: "Up to $5,000,000", tone: "highlight" },
    ],
    categorySpecificData: {
      subsection: "environmental_grants_epa",
      environmentalDomain: ["brownfields_remediation"],
      aln: "66.818",
      rebateOrGrantTerms: { awardFloorUsd: 400000, awardCeilingUsd: 5000000, matchRequired: true, matchPercent: 20 },
      eligibleApplicants: ["municipality_or_water_district", "nonprofit_or_watershed_group", "tribal_nation"],
    },
    mapperVersion: MAPPER_VERSION,
    lastVerifiedAt: new Date(),
  },
  {
    canonicalKey: "cat14:federal:epa-swifr-recycling-66.920",
    slug: "epa-solid-waste-infrastructure-for-recycling-swifr-66-920",
    sourceKey: SOURCE_KEY,
    externalId: "cat14-epa-swifr-66.920",
    fieldOwnership: "curated",
    primaryCategory: "14",
    subsection: "water_recycling_rebates",
    tags: ["swifr", "recycling", "circular-economy", "66.920"],
    entityType: "programme",
    sourceClassification: "government",
    title: "EPA SWIFR — Solid Waste Infrastructure for Recycling Grants (66.920)",
    summary:
      "$500,000 to $5,000,000 non-matching federal grants upgrading municipal recycling facilities, organics composting hubs, anaerobic digesters, and zero-waste collection programs.",
    department: "U.S. Environmental Protection Agency (EPA)",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
    audienceTypes: ["nonprofit"],
    assistanceType: "grant",
    isLoanNotGrant: false,
    benefitAmount: {
      displayText: "$500,000 – $5,000,000 (Zero Match Required)",
      minAmount: 500000,
      maxAmount: 5000000,
      kind: "fixed_or_cap",
    },
    eligibility: {
      summary:
        "Political subdivisions (cities, counties, solid waste districts), states, and federally recognized Indian tribes.",
    },
    dates: { isOngoing: true, renewalPeriod: "periodic_federal_nofo" },
    status: "open",
    officialApplicationUrl: "https://www.epa.gov/infrastructure/solid-waste-infrastructure-recycling-grants",
    officialSourceUrl: "https://www.epa.gov/grants",
    keyFacts: [
      { label: "Cost-Share Match", value: "None Required (100% Grant)", tone: "highlight" },
      { label: "ALN", value: "66.920", tone: "neutral" },
    ],
    categorySpecificData: {
      subsection: "water_recycling_rebates",
      environmentalDomain: ["recycling_circular_economy"],
      aln: "66.920",
      rebateOrGrantTerms: { awardFloorUsd: 500000, awardCeilingUsd: 5000000, matchRequired: false },
      eligibleApplicants: ["municipality_or_water_district", "tribal_nation"],
    },
    mapperVersion: MAPPER_VERSION,
    lastVerifiedAt: new Date(),
  },
  {
    canonicalKey: "cat14:federal:epa-p2-grants-66.708",
    slug: "epa-pollution-prevention-p2-source-reduction-grants-66-708",
    sourceKey: SOURCE_KEY,
    externalId: "cat14-epa-p2-66.708",
    fieldOwnership: "curated",
    primaryCategory: "14",
    subsection: "clean_tech_green_business_incentives",
    tags: ["pollution-prevention", "p2", "green-business", "66.708"],
    entityType: "programme",
    sourceClassification: "government",
    title: "EPA Pollution Prevention (P2) Technical Assistance & Green Business Grants (66.708)",
    summary:
      "Up to $350,000–$800,000 grants funding state/university technical assistance centers that help manufacturers & small green businesses eliminate hazardous waste, water waste, and toxic chemicals at the source.",
    department: "U.S. Environmental Protection Agency (EPA)",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
    audienceTypes: ["business", "nonprofit"],
    assistanceType: "grant",
    benefitAmount: {
      displayText: "Up to $800,000 P2 Regional/State Assistance Grants",
      maxAmount: 800000,
      kind: "fixed_or_cap",
    },
    eligibility: {
      summary:
        "States, tribes, land-grant universities, and technical assistance nonprofits partnering with manufacturing or commercial green businesses.",
    },
    dates: { isOngoing: true, renewalPeriod: "annual_cycle" },
    status: "open",
    officialApplicationUrl: "https://www.epa.gov/p2/grant-programs-pollution-prevention",
    officialSourceUrl: "https://www.epa.gov/p2",
    keyFacts: [
      { label: "ALN", value: "66.708", tone: "neutral" },
      { label: "Focus", value: "Source Reduction & Green Tech", tone: "highlight" },
    ],
    categorySpecificData: {
      subsection: "clean_tech_green_business_incentives",
      environmentalDomain: ["recycling_circular_economy"],
      aln: "66.708",
      rebateOrGrantTerms: { awardCeilingUsd: 800000, matchRequired: false },
      eligibleApplicants: ["commercial_or_green_business", "nonprofit_or_watershed_group"],
    },
    mapperVersion: MAPPER_VERSION,
    lastVerifiedAt: new Date(),
  },
  {
    canonicalKey: "cat14:federal:usbr-watersmart-15.507",
    slug: "usbr-watersmart-water-and-energy-efficiency-grants-15-507",
    sourceKey: SOURCE_KEY,
    externalId: "cat14-usbr-watersmart-15.507",
    fieldOwnership: "curated",
    primaryCategory: "14",
    subsection: "water_recycling_rebates",
    tags: ["watersmart", "usbr", "turf", "water-conservation", "15.507"],
    entityType: "programme",
    sourceClassification: "government",
    title: "US Bureau of Reclamation WaterSMART Grants (Turf, Water Recycling & Irrigation · 15.507)",
    summary:
      "$100,000 to $5,000,000 cost-share grants across 17 Western states supporting smart water meters, canal lining, municipal water-recycling plants, and utility turf-replacement rebate funds.",
    department: "U.S. Department of the Interior (Bureau of Reclamation)",
    geography: {
      country: "US",
      scope: "multi_state",
      states: ["AZ", "CA", "CO", "ID", "KS", "MT", "NE", "NV", "NM", "ND", "OK", "OR", "SD", "TX", "UT", "WA", "WY"],
      level: "federal",
    },
    audienceTypes: ["nonprofit", "farmer", "business"],
    assistanceType: "grant",
    benefitAmount: {
      displayText: "$100,000 – $5,000,000 (50% Cost-Share)",
      minAmount: 100000,
      maxAmount: 5000000,
      kind: "fixed_or_cap",
    },
    eligibility: {
      summary:
        "States, Indian tribes, irrigation districts, water districts, municipalities, and organizations with water or power delivery authority in Western Reclamation states.",
    },
    dates: { isOngoing: true, renewalPeriod: "annual_nofo_windows" },
    status: "open",
    officialApplicationUrl: "https://www.usbr.gov/watersmart/",
    officialSourceUrl: "https://www.usbr.gov/watersmart/",
    keyFacts: [
      { label: "ALN", value: "15.507", tone: "neutral" },
      { label: "Territory", value: "17 Western Reclamation States", tone: "highlight" },
    ],
    categorySpecificData: {
      subsection: "water_recycling_rebates",
      environmentalDomain: ["water_conservation_turf_rebate"],
      aln: "15.507",
      rebateOrGrantTerms: { awardFloorUsd: 100000, awardCeilingUsd: 5000000, matchRequired: true, matchPercent: 50 },
      eligibleApplicants: ["municipality_or_water_district", "tribal_nation"],
    },
    mapperVersion: MAPPER_VERSION,
    lastVerifiedAt: new Date(),
  },
  {
    canonicalKey: "cat14:federal:epa-watersense-rebate-finder",
    slug: "epa-watersense-local-water-utility-and-turf-rebates",
    sourceKey: SOURCE_KEY,
    externalId: "cat14-watersense-rebates",
    fieldOwnership: "curated",
    primaryCategory: "14",
    subsection: "water_recycling_rebates",
    tags: ["watersense", "toilet-rebate", "turf-removal", "xeriscape", "rain-barrel"],
    entityType: "programme",
    sourceClassification: "government",
    title: "EPA WaterSense Local Water-District Rebate Directory (Toilets, Irrigation & Turf)",
    summary:
      "Connects residential & commercial water customers to local water-utility rebates: $100–$250 WaterSense toilets, $75–$200 smart weather-based irrigation controllers, rain barrels, and $2–$5/sq ft turf replacement.",
    department: "U.S. Environmental Protection Agency (WaterSense) & Local Water Utilities",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "city" },
    audienceTypes: ["homeowner", "business"],
    assistanceType: "rebate",
    benefitAmount: {
      displayText: "$100–$250 Toilets · $2–$5/sq ft Turf Removal · Smart Controllers",
      minAmount: 100,
      maxAmount: 5000,
      kind: "fixed_or_cap",
    },
    eligibility: {
      summary:
        "Residential homeowners, renters (with landlord approval), and commercial properties with an active metered water account at a participating municipal utility.",
    },
    requiredDocuments: [
      "Recent municipal water utility bill showing active service account",
      "Before & after site photos (required prior to turf removal in most cities)",
      "Itemized paid receipt showing WaterSense labeled SKU / model number",
    ],
    dates: { isOngoing: true, renewalPeriod: "rolling_utility_budget" },
    status: "open",
    officialApplicationUrl: "https://lookforwatersense.epa.gov/rebates/",
    officialSourceUrl: "https://lookforwatersense.epa.gov/rebates/",
    keyFacts: [
      { label: "Turf Rebate Range", value: "$2 – $5 / sq ft (varies by utility)", tone: "highlight" },
      { label: "Finder Portal", value: "lookforwatersense.epa.gov", tone: "neutral" },
    ],
    categorySpecificData: {
      subsection: "water_recycling_rebates",
      environmentalDomain: ["water_conservation_turf_rebate"],
      rebateOrGrantTerms: {
        awardFloorUsd: 100,
        awardCeilingUsd: 5000,
        rebatePerUnitNote: "$2–$3/sq ft turf replacement; $100–$250 WaterSense toilet",
        matchRequired: false,
      },
      eligibleApplicants: ["residential_water_customer", "commercial_or_green_business"],
    },
    mapperVersion: MAPPER_VERSION,
    lastVerifiedAt: new Date(),
  },
  {
    canonicalKey: "cat14:federal:usfws-partners-wildlife-15.631",
    slug: "usfws-partners-for-fish-and-wildlife-habitat-15-631",
    sourceKey: SOURCE_KEY,
    externalId: "cat14-usfws-15.631",
    fieldOwnership: "curated",
    primaryCategory: "14",
    subsection: "conservation_programmes",
    tags: ["usfws", "habitat", "wetlands", "landowner", "15.631"],
    entityType: "programme",
    sourceClassification: "government",
    title: "USFWS Partners for Fish and Wildlife — Private Land Habitat Restoration (15.631)",
    summary:
      "Up to $50,000+ voluntary technical and financial cost-share assistance for private landowners, tribes, and conservation groups to restore wetlands, native prairies, streams, and pollinator habitats.",
    department: "U.S. Fish and Wildlife Service (DOI)",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
    audienceTypes: ["homeowner", "farmer", "nonprofit"],
    assistanceType: "grant",
    benefitAmount: {
      displayText: "Up to $50,000 Habitat Cost-Share & Technical Design",
      maxAmount: 50000,
      kind: "fixed_or_cap",
    },
    eligibility: {
      summary:
        "Private non-farm landowners, family ranchers, tribes, and NGOs entering voluntary 10-year habitat restoration agreements (no public access required).",
    },
    dates: { isOngoing: true, renewalPeriod: "rolling_state_biologists" },
    status: "open",
    officialApplicationUrl: "https://www.fws.gov/program/partners-fish-and-wildlife",
    officialSourceUrl: "https://www.fws.gov/program/partners-fish-and-wildlife",
    keyFacts: [
      { label: "ALN", value: "15.631", tone: "neutral" },
      { label: "Public Access", value: "Not Required (Voluntary)", tone: "highlight" },
    ],
    categorySpecificData: {
      subsection: "conservation_programmes",
      environmentalDomain: ["wildlife_wetlands_urban_forestry"],
      aln: "15.631",
      rebateOrGrantTerms: { awardCeilingUsd: 50000, matchRequired: false },
      eligibleApplicants: ["private_nonfarm_landowner", "nonprofit_or_watershed_group", "tribal_nation"],
    },
    mapperVersion: MAPPER_VERSION,
    lastVerifiedAt: new Date(),
  },
  {
    canonicalKey: "cat14:federal:usfs-urban-forestry-10.675",
    slug: "usda-usfs-urban-and-community-forestry-tree-grants-10-675",
    sourceKey: SOURCE_KEY,
    externalId: "cat14-usfs-10.675",
    fieldOwnership: "curated",
    primaryCategory: "14",
    subsection: "conservation_programmes",
    tags: ["urban-forestry", "tree-canopy", "usfs", "heat-island", "10.675"],
    entityType: "programme",
    sourceClassification: "government",
    title: "USFS Urban & Community Forestry & Tree-Canopy Grants (10.675)",
    summary:
      "Federal and state subgrants planting shade trees in urban heat islands, funding city tree inventories, storm-canopy recovery, and community green-space stewardship.",
    department: "USDA Forest Service (Urban & Community Forestry)",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
    audienceTypes: ["nonprofit"],
    assistanceType: "grant",
    benefitAmount: {
      displayText: "$25,000 – $500,000+ State & Municipal Canopy Subgrants",
      minAmount: 25000,
      maxAmount: 500000,
      kind: "fixed_or_cap",
    },
    eligibility: {
      summary:
        "State forestry agencies, municipalities, counties, tribal organizations, and community tree-planting nonprofits.",
    },
    dates: { isOngoing: true, renewalPeriod: "state_forestry_cycles" },
    status: "open",
    officialApplicationUrl: "https://www.fs.usda.gov/managing-land/urban-forests/ucf",
    officialSourceUrl: "https://www.fs.usda.gov/managing-land/urban-forests/ucf",
    keyFacts: [
      { label: "ALN", value: "10.675", tone: "neutral" },
      { label: "Focus", value: "Urban Heat Islands & Canopy", tone: "highlight" },
    ],
    categorySpecificData: {
      subsection: "conservation_programmes",
      environmentalDomain: ["wildlife_wetlands_urban_forestry"],
      aln: "10.675",
      rebateOrGrantTerms: { awardFloorUsd: 25000, awardCeilingUsd: 500000 },
      eligibleApplicants: ["municipality_or_water_district", "nonprofit_or_watershed_group"],
    },
    mapperVersion: MAPPER_VERSION,
    lastVerifiedAt: new Date(),
  },
  {
    canonicalKey: "cat14:nonprofit:nfwf-conservation-rfps",
    slug: "nfwf-national-fish-and-wildlife-foundation-conservation-grants",
    sourceKey: SOURCE_KEY,
    externalId: "cat14-nfwf-rfps",
    fieldOwnership: "curated",
    primaryCategory: "14",
    subsection: "conservation_programmes",
    tags: ["nfwf", "watershed", "coastal-resilience", "nonprofit-partner"],
    entityType: "programme",
    sourceClassification: "nonprofit_community",
    title: "National Fish and Wildlife Foundation (NFWF) Public-Private Conservation Grants",
    summary:
      "Seasonal conservation grant cycles (National Coastal Resilience Fund, Five Star & Urban Waters, Acres for America, Chesapeake Bay) leveraging federal agencies and corporate partners.",
    department: "National Fish and Wildlife Foundation (Congressional Charter Partner)",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
    audienceTypes: ["nonprofit"],
    assistanceType: "grant",
    benefitAmount: {
      displayText: "$25,000 – $5,000,000+ Competitive Conservation RFPs",
      minAmount: 25000,
      maxAmount: 5000000,
      kind: "fixed_or_cap",
    },
    eligibility: {
      summary:
        "501(c)(3) nonprofits, state/local/tribal governments, and educational institutions with matching non-federal resources (varies by RFP).",
    },
    dates: { isOngoing: true, renewalPeriod: "seasonal_nfwf_cycles" },
    status: "open",
    officialApplicationUrl: "https://www.nfwf.org/programs",
    officialSourceUrl: "https://www.nfwf.org/",
    keyFacts: [
      { label: "Classification", value: "Public-Private Partner (NFWF)", tone: "highlight" },
      { label: "Portfolios", value: "Coastal · Urban Waters · Wildlife", tone: "neutral" },
    ],
    categorySpecificData: {
      subsection: "conservation_programmes",
      environmentalDomain: ["wildlife_wetlands_urban_forestry"],
      rebateOrGrantTerms: { awardFloorUsd: 25000, awardCeilingUsd: 5000000, matchRequired: true, matchPercent: 50 },
      eligibleApplicants: ["nonprofit_or_watershed_group", "municipality_or_water_district", "tribal_nation"],
    },
    mapperVersion: MAPPER_VERSION,
    lastVerifiedAt: new Date(),
  },
  {
    canonicalKey: "cat14:federal:irs-45y-48e-clean-electricity",
    slug: "irs-section-45y-and-48e-tech-neutral-clean-electricity-credits",
    sourceKey: SOURCE_KEY,
    externalId: "cat14-irs-45y-48e",
    fieldOwnership: "curated",
    primaryCategory: "14",
    subsection: "renewable_energy_climate_funding",
    tags: ["irs-45y", "irs-48e", "obbba-cutoff", "pfe-rules", "clean-electricity"],
    entityType: "programme",
    sourceClassification: "government",
    title: "IRS §45Y & §48E Clean Electricity Tax Credits (2026 OBBBA Safe Harbor Rules)",
    summary:
      "30% Investment (§48E) or Production (§45Y) zero-emission tax credits (Direct Pay for nonprofits/cities). OBBBA cutoff: wind/solar placed in service after Dec 31, 2027 excluded unless started by Jul 4, 2026; strict PFE rules apply.",
    department: "U.S. Department of the Treasury & IRS",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
    audienceTypes: ["business", "nonprofit"],
    assistanceType: "tax_credit",
    benefitAmount: {
      displayText: "Up to 30% Base ITC (§48E) + Energy Community / Domestic Bonus",
      kind: "percentage",
    },
    eligibility: {
      summary:
        "Commercial clean-power developers, municipal utilities, tribes, and 501(c)(3) nonprofits (via Elective Direct Pay §6417) satisfying prevailing wage, Prohibited Foreign Entity (PFE), and OBBBA wind/solar deadlines.",
    },
    notices: [
      {
        severity: "cutoff",
        title: "2026 OBBBA Statutory Wind/Solar Cutoff & PFE Rules",
        body: "Under 2025 OBBBA legislation, commercial wind and solar projects placed in service after Dec 31, 2027 lose eligibility unless construction commenced by July 4, 2026. Strict Prohibited Foreign Entity (PFE) sourcing restrictions apply across all technologies.",
      },
    ],
    dates: {
      closeDate: new Date("2026-07-04T00:00:00.000Z"),
      isOngoing: false,
    },
    status: "open",
    officialApplicationUrl: "https://www.irs.gov/credits-deductions/clean-electricity-investment-credit",
    officialSourceUrl: "https://www.irs.gov/credits-deductions/businesses",
    keyFacts: [
      { label: "Wind/Solar Constr. Safe Harbor", value: "July 4, 2026", tone: "warning" },
      { label: "Placed-in-Service Cutoff", value: "Dec 31, 2027", tone: "warning" },
      { label: "Direct Pay (§6417)", value: "Nonprofits / Cities Eligible", tone: "highlight" },
    ],
    categorySpecificData: {
      subsection: "renewable_energy_climate_funding",
      environmentalDomain: ["industrial_or_utility_clean_energy"],
      statutoryDeadlineAndCompliance: {
        isTerminatedOrRepealed: false,
        constructionStartDeadline: "2026-07-04",
        placedInServiceCutoff: "2027-12-31",
        prohibitedForeignEntityRulesApply: true,
      },
      eligibleApplicants: ["commercial_or_green_business", "municipality_or_water_district", "nonprofit_or_watershed_group"],
    },
    mapperVersion: MAPPER_VERSION,
    lastVerifiedAt: new Date(),
  },
  {
    canonicalKey: "cat14:federal:irs-45v-45z-45q-clean-tech",
    slug: "irs-45v-hydrogen-45z-clean-fuel-and-45q-carbon-credits",
    sourceKey: SOURCE_KEY,
    externalId: "cat14-irs-45v-45z-45q",
    fieldOwnership: "curated",
    primaryCategory: "14",
    subsection: "clean_tech_green_business_incentives",
    tags: ["45v", "45z", "45q", "clean-hydrogen", "saf", "carbon-capture"],
    entityType: "programme",
    sourceClassification: "government",
    title: "IRS §45V Clean Hydrogen, §45Z Clean Fuel & §45Q Carbon Credits (2026 Rules)",
    summary:
      "Production tax credits for green/blue hydrogen (§45V — OBBBA moved construction cutoff to Jan 1, 2028), domestic SAF/clean fuels (§45Z — GREET + PFE rules), and industrial carbon capture (§45Q).",
    department: "U.S. Department of the Treasury & IRS",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
    audienceTypes: ["business"],
    assistanceType: "tax_credit",
    benefitAmount: {
      displayText: "Up to $3/kg Hydrogen (§45V) · Up to $85/ton Carbon (§45Q)",
      kind: "variable",
    },
    eligibility: {
      summary:
        "U.S. clean-technology facilities meeting GREET lifecycle emissions modeling, prevailing wage/apprenticeship rules, and 2026 Prohibited Foreign Entity (PFE) domestic compliance.",
    },
    notices: [
      {
        severity: "warning",
        title: "2026 OBBBA §45V Deadline & §45Z Foreign Entity Restrictions",
        body: "§45V Clean Hydrogen construction must begin before Jan 1, 2028. §45Z prohibits foreign feedstocks outside US/Mexico/Canada and bars PFE ownership.",
      },
    ],
    dates: {
      closeDate: new Date("2028-01-01T00:00:00.000Z"),
      isOngoing: false,
    },
    status: "open",
    officialApplicationUrl: "https://www.irs.gov/credits-deductions/businesses",
    officialSourceUrl: "https://www.irs.gov/credits-deductions/businesses",
    keyFacts: [
      { label: "§45V Construction Cutoff", value: "Jan 1, 2028 (OBBBA)", tone: "warning" },
      { label: "Compliance", value: "GREET + PFE Supply Chain", tone: "warning" },
    ],
    categorySpecificData: {
      subsection: "clean_tech_green_business_incentives",
      environmentalDomain: ["clean_hydrogen_fuel_carbon_tech"],
      statutoryDeadlineAndCompliance: {
        isTerminatedOrRepealed: false,
        constructionStartDeadline: "2028-01-01",
        prohibitedForeignEntityRulesApply: true,
      },
      eligibleApplicants: ["commercial_or_green_business"],
    },
    mapperVersion: MAPPER_VERSION,
    lastVerifiedAt: new Date(),
  },
  // CRITICAL 2026 ACCURACY RULE: Mark GGRF & Community Change Grants CLOSED (terminated under 2025 OBBBA)
  {
    canonicalKey: "cat14:closed-historical:epa-ggrf-solar-for-all",
    slug: "closed-historical-epa-greenhouse-gas-reduction-fund-ggrf",
    sourceKey: SOURCE_KEY,
    externalId: "cat14-closed-ggrf",
    fieldOwnership: "curated",
    primaryCategory: "14",
    subsection: "renewable_energy_climate_funding",
    tags: ["closed-historical", "ggrf", "solar-for-all", "obbba-repealed"],
    entityType: "programme",
    sourceClassification: "government",
    title: "[CLOSED / REPEALED] EPA Greenhouse Gas Reduction Fund (GGRF · Solar for All / NCIF)",
    summary:
      "TERMINATED / REPEALED UNDER 2025 OBBBA: EPA GGRF (Solar for All, NCIF, CCIA) statutory authority and unobligated balances were repealed/terminated in 2025–2026 (subject to ongoing litigation). Closed to new applicants.",
    department: "U.S. Environmental Protection Agency (Historical Record)",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
    audienceTypes: ["nonprofit", "business"],
    assistanceType: "grant",
    isLoanNotGrant: false,
    benefitAmount: {
      displayText: "Program Terminated / Repealed (Historical Reference Only)",
      kind: "variable",
    },
    eligibility: {
      summary:
        "No longer open for new applications. See active State Green Banks or Category 05 residential energy credits.",
    },
    notices: [
      {
        severity: "cutoff",
        title: "Repealed & Closed — Do Not Expect Open Federal Awards",
        body: "Maintained strictly as a closed historical record per 2025 OBBBA statutory repeal and EPA closeout directives.",
      },
    ],
    dates: { closeDate: new Date("2025-07-04T00:00:00.000Z"), isOngoing: false },
    status: "closed",
    officialApplicationUrl: "https://www.epa.gov/greenhouse-gas-reduction-fund",
    officialSourceUrl: "https://www.epa.gov/grants",
    keyFacts: [
      { label: "Program Status", value: "CLOSED (OBBBA Repeal)", tone: "warning" },
    ],
    categorySpecificData: {
      subsection: "renewable_energy_climate_funding",
      environmentalDomain: ["industrial_or_utility_clean_energy"],
      statutoryDeadlineAndCompliance: { isTerminatedOrRepealed: true },
      eligibleApplicants: ["nonprofit_or_watershed_group", "municipality_or_water_district"],
    },
    mapperVersion: MAPPER_VERSION,
    lastVerifiedAt: new Date(),
  },
  {
    canonicalKey: "cat14:closed-historical:epa-community-change-grants-66.616",
    slug: "closed-historical-epa-community-change-grants-66-616",
    sourceKey: SOURCE_KEY,
    externalId: "cat14-closed-ccg-66.616",
    fieldOwnership: "curated",
    primaryCategory: "14",
    subsection: "environmental_grants_epa",
    tags: ["closed-historical", "community-change-grants", "66.616", "obbba-repealed"],
    entityType: "programme",
    sourceClassification: "government",
    title: "[CLOSED / TERMINATED] EPA Community Change Grants (ALN 66.616)",
    summary:
      "TERMINATED UNDER 2025 OBBBA: Statutory funding for EPA Environmental & Climate Justice Community Change Grants (66.616) was rescinded/closed. Hidden by default; displayed only with Closed filter enabled.",
    department: "U.S. Environmental Protection Agency (Historical Record)",
    geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
    audienceTypes: ["nonprofit"],
    assistanceType: "grant",
    benefitAmount: {
      displayText: "Rescinded / Closed (Historical Reference Only)",
      kind: "variable",
    },
    eligibility: {
      summary: "Closed to new applications following 2025–2026 statutory rescission.",
    },
    notices: [
      {
        severity: "cutoff",
        title: "Closed & Rescinded (ALN 66.616)",
        body: "Use active EPA Brownfields (66.818), SWIFR (66.920), or USFWS/NFWF grants instead.",
      },
    ],
    dates: { closeDate: new Date("2025-07-04T00:00:00.000Z"), isOngoing: false },
    status: "closed",
    officialApplicationUrl: "https://www.epa.gov/grants",
    officialSourceUrl: "https://www.epa.gov/grants",
    keyFacts: [
      { label: "ALN", value: "66.616 (Terminated)", tone: "warning" },
    ],
    categorySpecificData: {
      subsection: "environmental_grants_epa",
      environmentalDomain: ["brownfields_remediation"],
      aln: "66.616",
      statutoryDeadlineAndCompliance: { isTerminatedOrRepealed: true },
      eligibleApplicants: ["nonprofit_or_watershed_group"],
    },
    mapperVersion: MAPPER_VERSION,
    lastVerifiedAt: new Date(),
  },
];

export async function syncCuratedCat14(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  for (const programme of CURATED_CAT14_PROGRAMMES) {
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
    fetchedCount: CURATED_CAT14_PROGRAMMES.length,
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors: errors.slice(0, 20),
    durationMs: Date.now() - startedAt,
  };
}
