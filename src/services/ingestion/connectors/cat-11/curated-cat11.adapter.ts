import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import type {
  CanonicalListingInput,
  QuarantineError,
  SyncSourceResult,
} from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "curated_cat11";

interface ProPublicaOrgRes {
  organization?: { ein?: number; name?: string };
  filings_with_data?: Array<{ totassetsend?: number; totrevenue?: number }>;
}

async function fetchLive990Stats(
  ein: string
): Promise<{ totalAssetsUsd?: number; typicalAnnualGivingUsd?: number }> {
  try {
    const res = await fetchJsonWithRetry<ProPublicaOrgRes>(
      `https://projects.propublica.org/nonprofits/api/v2/organizations/${ein}.json`,
      { timeoutMs: 8000, retries: 1, delayAfterMs: 120 }
    );
    const filing = res.filings_with_data?.[0];
    return {
      totalAssetsUsd:
        typeof filing?.totassetsend === "number" ? filing.totassetsend : undefined,
      typicalAnnualGivingUsd:
        typeof filing?.totrevenue === "number"
          ? Math.round(filing.totrevenue * 0.05)
          : undefined,
    };
  } catch {
    return {};
  }
}

export async function syncCuratedCat11(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  // Enrich private foundation tracks with live IRS 990 data from ProPublica API v2
  const [ford990, rwjf990, wkkf990, mellon990] = await Promise.all([
    fetchLive990Stats("131684331"),
    fetchLive990Stats("226029397"),
    fetchLive990Stats("381359264"),
    fetchLive990Stats("131879954"),
  ]);

  const CURATED_CAT11_PROGRAMMES: CanonicalListingInput[] = [
    // 11.1 Federal & State Nonprofit Grants
    {
      canonicalKey: "cat11:federal:fema-nsgp-97.008",
      slug: "fema-nonprofit-security-grant-program-nsgp-97-008",
      sourceKey: SOURCE_KEY,
      externalId: "cat11-fema-nsgp-97.008",
      fieldOwnership: "curated",
      primaryCategory: "11",
      subsection: "federal_state_nonprofit_grants",
      tags: ["fema-nsgp", "nonprofit-security", "state-pass-through", "aln-97.008"],
      entityType: "programme",
      sourceClassification: "government",
      title: "FEMA Nonprofit Security Grant Program (NSGP — Physical Security 97.008)",
      summary:
        "Up to $150,000–$200,000 per site for 501(c)(3) faith-based organizations, houses of worship, schools, and community nonprofits to fund security cameras, access controls, blast film, and contracted security.",
      department: "U.S. Dept. of Homeland Security (FEMA via State Administrative Agencies)",
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
      audienceTypes: ["nonprofit"],
      assistanceType: "grant",
      isLoanNotGrant: false,
      benefitAmount: {
        displayText: "Up to $150,000 – $200,000 per Site (0% Match Required)",
        maxAmount: 200000,
        kind: "fixed_or_cap",
      },
      eligibility: {
        summary:
          "501(c)(3) nonprofits at high risk of terrorist or extremist attack; MUST submit through your State Administrative Agency (SAA) rather than directly to FEMA.",
      },
      requiredDocuments: [
        "Vulnerability Assessment (site-specific security assessment)",
        "NSGP Investment Justification (IJ) submitted via State SAA",
        "IRS 501(c)(3) Determination Letter & free SAM.gov UEI",
      ],
      dates: { isOngoing: true, renewalPeriod: "annual_spring_cycle" },
      status: "open",
      officialApplicationUrl:
        "https://www.fema.gov/grants/preparedness/nonprofit-security",
      officialSourceUrl:
        "https://www.fema.gov/grants/preparedness/nonprofit-security",
      keyFacts: [
        { label: "Source Origin", value: "Official Federal Gov", tone: "highlight" },
        { label: "Submission", value: "State SAA Pass-Through", tone: "warning" },
        { label: "Match", value: "0% Cost-Share Required", tone: "highlight" },
      ],
      categorySpecificData: {
        subsection: "federal_state_nonprofit_grants",
        aln: "97.008",
        fundingSourceOrigin: "federal_government",
        eligibleOrgStatuses: ["501c3_public_charity", "faith_based_organization"],
        nteeFocusAreas: ["X", "P"],
        grantTerms: {
          awardCeilingUsd: 200000,
          requiresMatchOrCostShare: false,
          allowsGeneralOperatingSupport: false,
          requiresLetterOfInquiry: false,
        },
        complianceRequirements: {
          requiresSamUei: true,
          requiresIrs990History: false,
          submittedViaStatePassThrough: true,
        },
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    },
    {
      canonicalKey: "cat11:federal:americorps-vista-and-seniors",
      slug: "americorps-vista-and-seniors-nonprofit-host-grants",
      sourceKey: SOURCE_KEY,
      externalId: "cat11-americorps-vista-seniors",
      fieldOwnership: "curated",
      primaryCategory: "11",
      subsection: "federal_state_nonprofit_grants",
      tags: ["americorps", "vista", "senior-corps", "alns-94.013-94.011"],
      entityType: "programme",
      sourceClassification: "government",
      title: "AmeriCorps VISTA (94.013) & AmeriCorps Seniors (94.011/94.016/94.002) Sponsor Grants",
      summary:
        "Nonprofits apply to host full-time AmeriCorps VISTA capacity-building members (for anti-poverty, housing, education, and organizational growth) or receive operating grants for RSVP, Foster Grandparent, and Senior Companion programs.",
      department: "AmeriCorps (CNCS) & State Service Commissions",
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
      audienceTypes: ["nonprofit", "senior"],
      assistanceType: "grant",
      isLoanNotGrant: false,
      eligibility: {
        summary: "U.S. 501(c)(3) nonprofits, tribal governments, schools, and public agencies.",
      },
      dates: { isOngoing: true, renewalPeriod: "annual_cycles" },
      status: "open",
      officialApplicationUrl: "https://americorps.gov/partner/funding-opportunities",
      officialSourceUrl: "https://americorps.gov/partner/funding-opportunities",
      keyFacts: [
        { label: "Source Origin", value: "Official Federal Gov", tone: "highlight" },
        { label: "ALNs", value: "94.013 / 94.011 / 94.002 / 94.016", tone: "neutral" },
      ],
      categorySpecificData: {
        subsection: "federal_state_nonprofit_grants",
        aln: "94.013",
        fundingSourceOrigin: "federal_government",
        eligibleOrgStatuses: ["501c3_public_charity", "tribal_nonprofit"],
        nteeFocusAreas: ["P", "O"],
        grantTerms: { requiresMatchOrCostShare: true, allowsGeneralOperatingSupport: false },
        complianceRequirements: { requiresSamUei: true, requiresIrs990History: true },
        crossCategoryRef: {
          category: "07",
          note: "Individual AmeriCorps Education Awards and member stipends are indexed in Category 07.",
        },
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    },
    {
      canonicalKey: "cat11:state:ca-grants-portal-nonprofit",
      slug: "california-grants-portal-open-nonprofit-grants",
      sourceKey: SOURCE_KEY,
      externalId: "cat11-ca-grants-portal",
      fieldOwnership: "curated",
      primaryCategory: "11",
      subsection: "federal_state_nonprofit_grants",
      tags: ["california-grants-portal", "state-nonprofit-grants", "ckan-open-data"],
      entityType: "programme",
      sourceClassification: "government",
      title: "California Grants Portal — Daily Open State Grants for Nonprofits",
      summary:
        "Centralized official State of California portal aggregating every state-funded competitive and formula grant open to 501(c)(3) nonprofits across arts, youth, housing, climate, and community health.",
      department: "California State Library / State Agencies",
      geography: { country: "US", scope: "state", states: ["CA"], level: "state" },
      audienceTypes: ["nonprofit"],
      assistanceType: "grant",
      isLoanNotGrant: false,
      eligibility: { summary: "Nonprofits registered in good standing in California (CA Attorney General Charity Registry + Secretary of State)." },
      dates: { isOngoing: true },
      status: "open",
      officialApplicationUrl: "https://www.grants.ca.gov/",
      officialSourceUrl: "https://www.grants.ca.gov/",
      keyFacts: [
        { label: "Source Origin", value: "Official State Gov (CA)", tone: "highlight" },
        { label: "Updates", value: "Daily Open Data Feed", tone: "neutral" },
      ],
      categorySpecificData: {
        subsection: "federal_state_nonprofit_grants",
        fundingSourceOrigin: "state_local_government",
        eligibleOrgStatuses: ["501c3_public_charity", "non_501c3_nonprofit", "fiscally_sponsored_project"],
        grantTerms: { requiresMatchOrCostShare: false },
        complianceRequirements: { requiresStateCharityRegistration: true },
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    },
    // 11.2 Community Development & Capacity Grants
    {
      canonicalKey: "cat11:federal:hud-cdbg-section4-nonprofit",
      slug: "hud-cdbg-and-section-4-nonprofit-capacity-building",
      sourceKey: SOURCE_KEY,
      externalId: "cat11-hud-cdbg-sec4",
      fieldOwnership: "curated",
      primaryCategory: "11",
      subsection: "community_development_capacity",
      tags: ["hud-cdbg", "section-4", "cdc-capacity", "alns-14.218-14.252"],
      entityType: "programme",
      sourceClassification: "government",
      title: "HUD CDBG (14.218) & Section 4 CDC Nonprofit Capacity Building (14.252)",
      summary:
        "Subgrants through cities/counties (CDBG) and national intermediaries like LISC/Enterprise/Habitat (HUD Section 4) funding nonprofit community-development staffing, facility rehab, and affordable-housing capacity.",
      department: "U.S. Department of Housing and Urban Development (CPD)",
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "city" },
      audienceTypes: ["nonprofit"],
      assistanceType: "grant",
      isLoanNotGrant: false,
      eligibility: { summary: "Nonprofit Community Development Corporations (CDCs) and public-service agencies benefiting primarily low- to moderate-income residents." },
      dates: { isOngoing: true },
      status: "open",
      officialApplicationUrl: "https://www.hud.gov/program_offices/comm_planning/cdbg",
      officialSourceUrl: "https://www.hud.gov/program_offices/comm_planning/cdbg",
      keyFacts: [
        { label: "Source Origin", value: "Official Federal/Municipal Gov", tone: "highlight" },
        { label: "ALNs", value: "14.218 & 14.252", tone: "neutral" },
      ],
      categorySpecificData: {
        subsection: "community_development_capacity",
        aln: "14.218",
        fundingSourceOrigin: "federal_government",
        eligibleOrgStatuses: ["501c3_public_charity"],
        nteeFocusAreas: ["L", "S"],
        grantTerms: { allowsGeneralOperatingSupport: false, requiresMatchOrCostShare: false },
        complianceRequirements: { requiresSamUei: true, submittedViaStatePassThrough: true },
        crossCategoryRef: {
          category: "02",
          note: "Emergency Solutions Grants (ESG 14.231) and Continuum of Care (CoC 14.267) homeless service awards live in Category 02.",
        },
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    },
    {
      canonicalKey: "cat11:federal:usda-community-facilities-rcdi",
      slug: "usda-community-facilities-and-rcdi-rural-nonprofit-grants",
      sourceKey: SOURCE_KEY,
      externalId: "cat11-usda-cf-rcdi",
      fieldOwnership: "curated",
      primaryCategory: "11",
      subsection: "community_development_capacity",
      tags: ["usda-community-facilities", "rcdi", "rural-nonprofit", "alns-10.766-10.446"],
      entityType: "programme",
      sourceClassification: "government",
      title: "USDA Community Facilities (10.766) & Rural Capacity Grants (RCDI 10.446)",
      summary:
        "Grants (covering up to 15%–75% of project cost depending on rural community income) for rural nonprofit hospitals, food banks, child care centers, libraries, and community halls.",
      department: "USDA Rural Development",
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
      audienceTypes: ["nonprofit"],
      assistanceType: "grant",
      isLoanNotGrant: false,
      eligibility: { summary: "Nonprofit corporations and community-based organizations located in eligible rural cities/towns under 20,000 population." },
      dates: { isOngoing: true },
      status: "open",
      officialApplicationUrl:
        "https://www.rd.usda.gov/programs-services/community-facilities/community-facilities-direct-loan-grant-program",
      officialSourceUrl:
        "https://www.rd.usda.gov/programs-services/community-facilities/community-facilities-direct-loan-grant-program",
      keyFacts: [
        { label: "Source Origin", value: "Official Federal Gov", tone: "highlight" },
        { label: "ALNs", value: "10.766 & 10.446", tone: "neutral" },
      ],
      categorySpecificData: {
        subsection: "community_development_capacity",
        aln: "10.766",
        fundingSourceOrigin: "federal_government",
        eligibleOrgStatuses: ["501c3_public_charity", "tribal_nonprofit"],
        nteeFocusAreas: ["S", "P", "E"],
        grantTerms: { requiresMatchOrCostShare: true, matchPercent: 25 },
        complianceRequirements: { requiresSamUei: true },
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    },
    // 11.4 Arts, Humanities, Museums & Research Institutional Grants
    {
      canonicalKey: "cat11:federal:nea-grants-for-arts-projects",
      slug: "nea-grants-for-arts-projects-nonprofit-arts-orgs",
      sourceKey: SOURCE_KEY,
      externalId: "cat11-nea-arts-projects",
      fieldOwnership: "curated",
      primaryCategory: "11",
      subsection: "arts_humanities_science_research",
      tags: ["nea", "arts-grants", "501c3-arts", "aln-45.024"],
      entityType: "programme",
      sourceClassification: "government",
      title: "NEA Grants for Arts Projects & Our Town ($10,000–$100,000 Matching)",
      summary:
        "Federal grants supporting 501(c)(3) nonprofit arts organizations, community theaters, public art, arts education, and creative placemaking projects nationwide (1:1 cost share).",
      department: "National Endowment for the Arts (NEA)",
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
      audienceTypes: ["nonprofit"],
      assistanceType: "grant",
      isLoanNotGrant: false,
      benefitAmount: {
        displayText: "$10,000 – $100,000 Project Grant (1:1 Cost Share)",
        minAmount: 10000,
        maxAmount: 100000,
        kind: "fixed_or_cap",
      },
      eligibility: { summary: "U.S. 501(c)(3) nonprofit organizations with at least a 3-year arts programming track record (5 years for Challenge America)." },
      dates: { isOngoing: true, renewalPeriod: "semi_annual_feb_july" },
      status: "open",
      officialApplicationUrl: "https://www.arts.gov/grants",
      officialSourceUrl: "https://www.arts.gov/grants",
      keyFacts: [
        { label: "Source Origin", value: "Official Federal Gov (NEA)", tone: "highlight" },
        { label: "Award Range", value: "$10k–$100k (1:1 Match)", tone: "neutral" },
      ],
      categorySpecificData: {
        subsection: "arts_humanities_science_research",
        aln: "45.024",
        fundingSourceOrigin: "federal_government",
        eligibleOrgStatuses: ["501c3_public_charity", "tribal_nonprofit"],
        nteeFocusAreas: ["A"],
        grantTerms: {
          awardFloorUsd: 10000,
          awardCeilingUsd: 100000,
          requiresMatchOrCostShare: true,
          matchPercent: 100,
          allowsGeneralOperatingSupport: false,
        },
        complianceRequirements: { requiresSamUei: true },
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    },
    {
      canonicalKey: "cat11:federal:neh-and-imls-institutional-grants",
      slug: "neh-humanities-and-imls-museum-library-grants",
      sourceKey: SOURCE_KEY,
      externalId: "cat11-neh-imls-grants",
      fieldOwnership: "curated",
      primaryCategory: "11",
      subsection: "arts_humanities_science_research",
      tags: ["neh", "imls", "museums-for-america", "humanities", "alns-45.164-45.301"],
      entityType: "programme",
      sourceClassification: "government",
      title: "NEH Public Humanities (45.164) & IMLS Museums for America (45.301)",
      summary:
        "Federal institutional grants for nonprofit museums, historical societies, public libraries, and humanities centers funding exhibitions, digital archives, preservation, and community programs.",
      department: "NEH & Institute of Museum and Library Services (IMLS)",
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
      audienceTypes: ["nonprofit"],
      assistanceType: "grant",
      isLoanNotGrant: false,
      benefitAmount: {
        displayText: "$5,000 – $250,000+ Institutional Grants",
        minAmount: 5000,
        maxAmount: 250000,
        kind: "fixed_or_cap",
      },
      eligibility: { summary: "Nonprofit museums, archives, state humanities councils, libraries, and 501(c)(3) educational institutions." },
      dates: { isOngoing: true },
      status: "open",
      officialApplicationUrl: "https://www.neh.gov/grants",
      officialSourceUrl: "https://www.imls.gov/grants",
      keyFacts: [
        { label: "Source Origin", value: "Official Federal Gov (NEH/IMLS)", tone: "highlight" },
        { label: "ALNs", value: "45.149 / 45.164 / 45.301 / 45.312", tone: "neutral" },
      ],
      categorySpecificData: {
        subsection: "arts_humanities_science_research",
        aln: "45.301",
        fundingSourceOrigin: "federal_government",
        eligibleOrgStatuses: ["501c3_public_charity", "museum_or_library"],
        nteeFocusAreas: ["A", "B"],
        grantTerms: { requiresMatchOrCostShare: true, matchPercent: 100 },
        complianceRequirements: { requiresSamUei: true },
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    },
    {
      canonicalKey: "cat11:state:nasaa-50-state-arts-agencies",
      slug: "nasaa-50-state-arts-agencies-operating-and-project-grants",
      sourceKey: SOURCE_KEY,
      externalId: "cat11-nasaa-state-arts",
      fieldOwnership: "curated",
      primaryCategory: "11",
      subsection: "arts_humanities_science_research",
      tags: ["state-arts-agency", "general-operating-support", "nasaa", "arts-grants"],
      entityType: "programme",
      sourceClassification: "government",
      title: "50-State Arts Agencies — General Operating & Arts Project Grants",
      summary:
        "All 50 state + DC arts councils distribute state & NEA partnership funding—often awarding unrestricted General Operating Support (GOS) to community arts nonprofits with lower red tape than direct federal NOFOs.",
      department: "State Arts Agencies (via NASAA Directory)",
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "state" },
      audienceTypes: ["nonprofit"],
      assistanceType: "grant",
      isLoanNotGrant: false,
      eligibility: { summary: "Registered nonprofit arts, cultural, and community organizations operating in their respective state." },
      dates: { isOngoing: true },
      status: "open",
      officialApplicationUrl: "https://nasaa-arts.org/",
      officialSourceUrl: "https://nasaa-arts.org/",
      keyFacts: [
        { label: "Source Origin", value: "Official State Gov Agencies", tone: "highlight" },
        { label: "Support Type", value: "Allows General Operating Support", tone: "highlight" },
      ],
      categorySpecificData: {
        subsection: "arts_humanities_science_research",
        fundingSourceOrigin: "state_local_government",
        eligibleOrgStatuses: ["501c3_public_charity", "fiscally_sponsored_project"],
        nteeFocusAreas: ["A"],
        grantTerms: { allowsGeneralOperatingSupport: true, requiresMatchOrCostShare: false },
        complianceRequirements: { requiresSamUei: false, requiresStateCharityRegistration: true },
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    },
    // 11.5 Direct Private Foundation Grants — STRICTLY LABELED sourceClassification: "private_foundation" + 990-PF enriched
    {
      canonicalKey: "cat11:foundation:ford-foundation-direct",
      slug: "ford-foundation-direct-social-justice-and-arts-grants",
      sourceKey: SOURCE_KEY,
      externalId: "cat11-foundation-ford",
      fieldOwnership: "curated",
      primaryCategory: "11",
      subsection: "foundation_direct_opportunities",
      tags: ["private-foundation", "ford-foundation", "social-justice", "general-operating"],
      entityType: "programme",
      sourceClassification: "private_foundation",
      title: "Ford Foundation — Direct Grants (Private Foundation · Non-Gov)",
      summary:
        "PRIVATE FOUNDATION (Not Gov): Multi-year general-operating and BUILD capacity grants across civic engagement, arts/culture, economic fairness, and technology justice. Submit open inquiry/LOI directly on FordFoundation.org.",
      department: "Ford Foundation (IRS 990-PF EIN 13-1684331 · Private Foundation)",
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
      audienceTypes: ["nonprofit"],
      assistanceType: "grant",
      isLoanNotGrant: false,
      eligibility: { summary: "501(c)(3) nonprofits and fiscally sponsored social-justice, civic, or arts organizations aligned with Ford Foundation thematic areas." },
      requiredDocuments: [
        "IRS 501(c)(3) Letter or Fiscal Sponsorship Agreement",
        "Most recent IRS Form 990 & organizational operating budget",
        "Brief Project/Operating Idea submission on Ford Foundation portal",
      ],
      dates: { isOngoing: true },
      status: "open",
      officialApplicationUrl: "https://www.fordfoundation.org/work/our-grants/",
      officialSourceUrl: "https://www.fordfoundation.org/work/our-grants/",
      keyFacts: [
        { label: "Source Type", value: "PRIVATE FOUNDATION (Non-Gov)", tone: "warning" },
        { label: "990 EIN", value: "13-1684331", tone: "neutral" },
        { label: "General Operating", value: "Often Permitted (BUILD)", tone: "highlight" },
      ],
      categorySpecificData: {
        subsection: "foundation_direct_opportunities",
        fundingSourceOrigin: "private_foundation",
        eligibleOrgStatuses: ["501c3_public_charity", "fiscally_sponsored_project"],
        nteeFocusAreas: ["A", "R", "S"],
        grantTerms: {
          allowsGeneralOperatingSupport: true,
          requiresLetterOfInquiry: true,
          requiresMatchOrCostShare: false,
        },
        funderProfile990Ref: { funderEin: "13-1684331", ...ford990 },
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    },
    {
      canonicalKey: "cat11:foundation:rwjf-health-equity-grants",
      slug: "robert-wood-johnson-foundation-open-health-equity-cfps",
      sourceKey: SOURCE_KEY,
      externalId: "cat11-foundation-rwjf",
      fieldOwnership: "curated",
      primaryCategory: "11",
      subsection: "foundation_direct_opportunities",
      tags: ["private-foundation", "rwjf", "public-health", "open-cfps"],
      entityType: "programme",
      sourceClassification: "private_foundation",
      title: "Robert Wood Johnson Foundation (RWJF) Open CFPs (Private Foundation)",
      summary:
        "PRIVATE FOUNDATION (Not Gov): Open Calls for Proposals (CFPs) supporting nonprofits working on health equity, community wellbeing, early childhood, and structural health policy. No paid database needed.",
      department: "Robert Wood Johnson Foundation (IRS 990-PF EIN 22-6029397)",
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
      audienceTypes: ["nonprofit"],
      assistanceType: "grant",
      isLoanNotGrant: false,
      eligibility: { summary: "U.S. 501(c)(3) nonprofits, public agencies, and academic research institutions aligned with open RWJF CFP tracks." },
      dates: { isOngoing: true },
      status: "open",
      officialApplicationUrl: "https://www.rwjf.org/en/grants.html",
      officialSourceUrl: "https://www.rwjf.org/en/grants.html",
      keyFacts: [
        { label: "Source Type", value: "PRIVATE FOUNDATION (Non-Gov)", tone: "warning" },
        { label: "990 EIN", value: "22-6029397", tone: "neutral" },
      ],
      categorySpecificData: {
        subsection: "foundation_direct_opportunities",
        fundingSourceOrigin: "private_foundation",
        eligibleOrgStatuses: ["501c3_public_charity"],
        nteeFocusAreas: ["E", "P"],
        grantTerms: { requiresLetterOfInquiry: true, requiresMatchOrCostShare: false },
        funderProfile990Ref: { funderEin: "22-6029397", ...rwjf990 },
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    },
    {
      canonicalKey: "cat11:foundation:wk-kellogg-foundation-direct",
      slug: "wk-kellogg-foundation-online-grant-inquiry-portal",
      sourceKey: SOURCE_KEY,
      externalId: "cat11-foundation-wkkf",
      fieldOwnership: "curated",
      primaryCategory: "11",
      subsection: "foundation_direct_opportunities",
      tags: ["private-foundation", "kellogg-foundation", "children-families", "loi"],
      entityType: "programme",
      sourceClassification: "private_foundation",
      title: "W.K. Kellogg Foundation — Direct Grant Applications (Private Foundation)",
      summary:
        "PRIVATE FOUNDATION (Not Gov): Accepts direct unsolicited nonprofit online applications year-round focused on thriving children, working families, equitable communities, and priority places (MI, MS, NM, New Orleans).",
      department: "W.K. Kellogg Foundation (IRS 990-PF EIN 38-1359264)",
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
      audienceTypes: ["nonprofit"],
      assistanceType: "grant",
      isLoanNotGrant: false,
      eligibility: { summary: "501(c)(3) charitable organizations and nonprofits aligned with child health, early education, or community racial equity." },
      dates: { isOngoing: true },
      status: "open",
      officialApplicationUrl: "https://www.wkkf.org/grants/",
      officialSourceUrl: "https://www.wkkf.org/grants/",
      keyFacts: [
        { label: "Source Type", value: "PRIVATE FOUNDATION (Non-Gov)", tone: "warning" },
        { label: "990 EIN", value: "38-1359264", tone: "neutral" },
      ],
      categorySpecificData: {
        subsection: "foundation_direct_opportunities",
        fundingSourceOrigin: "private_foundation",
        eligibleOrgStatuses: ["501c3_public_charity", "tribal_nonprofit"],
        nteeFocusAreas: ["B", "O", "P"],
        grantTerms: { requiresLetterOfInquiry: true, requiresMatchOrCostShare: false },
        funderProfile990Ref: { funderEin: "38-1359264", ...wkkf990 },
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    },
    {
      canonicalKey: "cat11:foundation:mellon-foundation-arts-humanities",
      slug: "andrew-w-mellon-foundation-humanities-and-arts-grants",
      sourceKey: SOURCE_KEY,
      externalId: "cat11-foundation-mellon",
      fieldOwnership: "curated",
      primaryCategory: "11",
      subsection: "foundation_direct_opportunities",
      tags: ["private-foundation", "mellon-foundation", "arts-culture", "humanities"],
      entityType: "programme",
      sourceClassification: "private_foundation",
      title: "Andrew W. Mellon Foundation Grants (Private Foundation · Arts & Humanities)",
      summary:
        "PRIVATE FOUNDATION (Not Gov): Largest U.S. funder of arts, culture, and humanities—supports museums, archives, higher-education humanities, and public monuments via direct program inquiries.",
      department: "Andrew W. Mellon Foundation (IRS 990-PF EIN 13-1879954)",
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
      audienceTypes: ["nonprofit"],
      assistanceType: "grant",
      isLoanNotGrant: false,
      eligibility: { summary: "U.S. 501(c)(3) arts, humanities, library, archive, and public-knowledge institutions." },
      dates: { isOngoing: true },
      status: "open",
      officialApplicationUrl: "https://www.mellon.org/grants",
      officialSourceUrl: "https://www.mellon.org/grants",
      keyFacts: [
        { label: "Source Type", value: "PRIVATE FOUNDATION (Non-Gov)", tone: "warning" },
        { label: "990 EIN", value: "13-1879954", tone: "neutral" },
      ],
      categorySpecificData: {
        subsection: "foundation_direct_opportunities",
        fundingSourceOrigin: "private_foundation",
        eligibleOrgStatuses: ["501c3_public_charity", "museum_or_library"],
        nteeFocusAreas: ["A", "B"],
        grantTerms: { allowsGeneralOperatingSupport: true, requiresLetterOfInquiry: true },
        funderProfile990Ref: { funderEin: "13-1879954", ...mellon990 },
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    },
  ];

  for (const item of CURATED_CAT11_PROGRAMMES) {
    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId: item.externalId,
      payload: item,
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const res = await upsertCanonicalOpportunity(item, dryRun);
    if (res.action === "quarantined") errors.push(...res.errors);
    else if (res.action === "inserted") insertedCount += 1;
    else updatedCount += 1;
  }

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status: "completed",
    fetchedCount: CURATED_CAT11_PROGRAMMES.length,
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
