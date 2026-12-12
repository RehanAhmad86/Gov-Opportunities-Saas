import { buildFplIncomeTables } from "@/services/ingestion/lib/fpl-table-builder";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import type {
  CanonicalListingInput,
  QuarantineError,
  SyncSourceResult,
} from "@/types/ingestion";

const MAPPER_VERSION = 1;
const FPL_YEAR = 2026;

interface CuratedSeedDef {
  canonicalKey: string;
  externalId: string;
  slug: string;
  subsection: string;
  crossListedCategories: string[];
  title: string;
  summary: string;
  department: string;
  audienceTypes: CanonicalListingInput["audienceTypes"];
  assistanceType: CanonicalListingInput["assistanceType"];
  benefitDisplayText: string;
  fplPercent?: number;
  programShortLabel?: string;
  incomeRequirements: string;
  requiredDocuments: string[];
  applicationProcedure: string[];
  officialApplicationUrl: string;
  officialSourceUrl: string;
  aln?: string;
  notices?: CanonicalListingInput["notices"];
}

const CURATED_SEEDS: CuratedSeedDef[] = [
  {
    canonicalKey: "cat01:federal:10.551",
    externalId: "10.551",
    slug: "snap-food-assistance-federal",
    subsection: "food_assistance",
    crossListedCategories: ["04", "15"],
    aln: "10.551",
    title: "SNAP (Supplemental Nutrition Assistance Program)",
    summary: "Monthly EBT food benefits for low-income individuals and families based on household size and income limits.",
    department: "USDA Food and Nutrition Service",
    audienceTypes: ["individual", "family", "senior", "disability"],
    assistanceType: "voucher",
    benefitDisplayText: "Monthly EBT by Household Size",
    fplPercent: 130,
    programShortLabel: "SNAP",
    incomeRequirements: "Generally <= 130% FPL gross monthly income (many states extend via Broad-Based Categorical Eligibility).",
    requiredDocuments: ["Government photo ID", "Proof of address/residency", "Last 30 days pay stubs or benefit letters", "Monthly rent & utility bills"],
    applicationProcedure: ["Locate your state SNAP agency via USA.gov or FNS directory", "Submit online or local county DSS application", "Complete eligibility interview & upload verification docs"],
    officialApplicationUrl: "https://www.usa.gov/food-assistance",
    officialSourceUrl: "https://www.fns.usda.gov/snap/recipient/eligibility",
  },
  {
    canonicalKey: "cat01:federal:10.557",
    externalId: "10.557",
    slug: "wic-nutrition-program-federal",
    subsection: "food_assistance",
    crossListedCategories: ["03", "04"],
    aln: "10.557",
    title: "WIC (Women, Infants, and Children Nutrition Program)",
    summary: "Nutrition grants, healthy food benefits, and breastfeeding support for pregnant/postpartum women and children under 5.",
    department: "USDA Food and Nutrition Service",
    audienceTypes: ["family", "individual"],
    assistanceType: "voucher",
    benefitDisplayText: "Monthly WIC Food Package",
    fplPercent: 185,
    programShortLabel: "WIC",
    incomeRequirements: "<= 185% FPL (or automatic income eligibility via SNAP, Medicaid, or TANF).",
    requiredDocuments: ["Photo ID", "Proof of pregnancy or child birth record", "Proof of residence", "Proof of household income or Medicaid/SNAP letter"],
    applicationProcedure: ["Find your local county/state WIC clinic", "Schedule an intake nutrition assessment", "Receive WIC eWIC card on approval"],
    officialApplicationUrl: "https://www.fns.usda.gov/wic/wic-eligibility-requirements",
    officialSourceUrl: "https://www.fns.usda.gov/pd/wic-program",
  },
  {
    canonicalKey: "cat01:federal:93.558",
    externalId: "93.558",
    slug: "tanf-temporary-cash-assistance-federal",
    subsection: "cash_assistance",
    crossListedCategories: ["04"],
    aln: "93.558",
    title: "TANF (Temporary Assistance for Needy Families)",
    summary: "Time-limited monthly cash assistance and family support administered by states for low-income families with children.",
    department: "HHS Administration for Children and Families",
    audienceTypes: ["family"],
    assistanceType: "cash",
    benefitDisplayText: "Monthly Cash Assistance (Varies by State)",
    incomeRequirements: "Determined by each state's need standard for families with minor children or expectant parents.",
    requiredDocuments: ["Photo ID & Social Security numbers", "Birth certificates of dependent children", "Last 30–60 days income & asset verification", "Lease or shelter proof"],
    applicationProcedure: ["Visit your state social services portal", "Submit cash assistance intake & complete assessment interview"],
    officialApplicationUrl: "https://www.usa.gov/state-social-services",
    officialSourceUrl: "https://www.acf.hhs.gov/ofa/help-families",
  },
  {
    canonicalKey: "cat01:federal:93.568",
    externalId: "93.568",
    slug: "liheap-crisis-utility-assistance-federal",
    subsection: "utility_emergency_relief",
    crossListedCategories: ["05"],
    aln: "93.568",
    title: "LIHEAP Crisis & Emergency Utility Bill Assistance",
    summary: "Federal block-grant utility bill relief and shutoff prevention for eligible low-income households via state and CAA offices.",
    department: "HHS Administration for Children and Families",
    audienceTypes: ["individual", "family", "homeowner", "senior", "disability"],
    assistanceType: "cash",
    benefitDisplayText: "Direct Utility Vendor Payment",
    fplPercent: 150,
    programShortLabel: "LIHEAP",
    incomeRequirements: "Federal maximum <= 150% FPL (or 60% State Median Income; some states cap lower).",
    requiredDocuments: ["Past-due utility bill or disconnection notice", "Household income proof (last 30 days)", "Photo ID & residence proof"],
    applicationProcedure: ["Check seasonal LIHEAP open window via your state agency or local Community Action Agency", "Submit application with utility disconnect notice for priority crisis intake"],
    officialApplicationUrl: "https://www.usa.gov/help-with-utility-bills",
    officialSourceUrl: "https://liheappm.acf.gov/",
    notices: [{ severity: "info", title: "Standard Energy & Weatherization", body: "Routine HVAC, solar, and home weatherization programmes live in Category 05." }],
  },
  {
    canonicalKey: "cat01:federal:93.569",
    externalId: "93.569",
    slug: "csbg-community-services-family-support",
    subsection: "low_income_family_support",
    crossListedCategories: ["17"],
    aln: "93.569",
    title: "CSBG (Community Services Block Grant — Local CAA Aid)",
    summary: "Funds local Community Action Agencies providing emergency family stabilization, nutrition, and anti-poverty support.",
    department: "HHS Office of Community Services",
    audienceTypes: ["individual", "family"],
    assistanceType: "free_service",
    benefitDisplayText: "Emergency Stabilization & Services",
    fplPercent: 200,
    programShortLabel: "CSBG",
    incomeRequirements: "Up to 125%–200% FPL depending on current federal/state authorization.",
    requiredDocuments: ["Photo ID", "Proof of household income & address", "Crisis documentation if seeking emergency aid"],
    applicationProcedure: ["Locate your county Community Action Agency via state OCS directory", "Schedule direct household intake"],
    officialApplicationUrl: "https://www.acf.hhs.gov/ocs/map-state-and-territory-contact-listing",
    officialSourceUrl: "https://www.usa.gov/welfare-and-financial-assistance",
  },
  {
    canonicalKey: "cat01:federal:10.646",
    externalId: "10.646",
    slug: "summer-ebt-sun-bucks-federal",
    subsection: "food_assistance",
    crossListedCategories: ["04"],
    aln: "10.646",
    title: "Summer EBT (SUN Bucks) Child Food Benefits",
    summary: "Summer grocery benefits per school-aged child in income-eligible households across participating states and territories.",
    department: "USDA Food and Nutrition Service",
    audienceTypes: ["family", "student"],
    assistanceType: "voucher",
    benefitDisplayText: "Per-Child Summer Grocery Benefit",
    fplPercent: 185,
    programShortLabel: "Summer EBT",
    incomeRequirements: "Household income <= 185% FPL (free/reduced-price school meal threshold) or categorical SNAP/TANF.",
    requiredDocuments: ["School enrollment verification (many children auto-enrolled)", "Income or SNAP/TANF documentation if applying manually"],
    applicationProcedure: ["Verify automatic enrollment through your child's school district", "Apply through your state Summer EBT portal if not auto-enrolled"],
    officialApplicationUrl: "https://www.fns.usda.gov/sebt/summer-ebt-implementing-agency-resources",
    officialSourceUrl: "https://www.fns.usda.gov/sebt/summer-ebt-implementing-agency-resources",
  },
  {
    canonicalKey: "cat01:federal:10.569",
    externalId: "10.569",
    slug: "tefap-emergency-food-assistance-federal",
    subsection: "food_assistance",
    crossListedCategories: ["17"],
    aln: "10.569",
    title: "TEFAP (The Emergency Food Assistance Program)",
    summary: "USDA food commodities distributed at no cost through state agencies to local food banks, pantries, and meal sites.",
    department: "USDA Food and Nutrition Service",
    audienceTypes: ["individual", "family", "senior"],
    assistanceType: "free_service",
    benefitDisplayText: "Emergency USDA Food Distribution",
    incomeRequirements: "Set by each state distributing agency (commonly 130%–185% FPL or categorical SNAP/TANF/SSI).",
    requiredDocuments: ["Name and household size declaration", "Self-attestation of income or categorical aid (varies by food bank)"],
    applicationProcedure: ["Locate your state TEFAP agency or local food bank", "Visit a participating pantry during distribution hours"],
    officialApplicationUrl: "https://www.fns.usda.gov/tefap/state-local-agency",
    officialSourceUrl: "https://www.fns.usda.gov/tefap/state-local-agency",
  },
  {
    canonicalKey: "cat01:federal:97.024",
    externalId: "97.024",
    slug: "fema-efsp-emergency-food-shelter-federal",
    subsection: "emergency_financial_aid",
    crossListedCategories: ["02", "17"],
    aln: "97.024",
    title: "FEMA Emergency Food and Shelter Program (EFSP)",
    summary: "Federal funds allocated to local recipient organizations for emergency rent, mortgage, utility bills, meals, and shelter.",
    department: "FEMA / EFSP National Board",
    audienceTypes: ["individual", "family", "nonprofit"],
    assistanceType: "cash",
    benefitDisplayText: "Local Emergency Rent, Utility & Food Aid",
    incomeRequirements: "Assessed locally by funded Emergency Food & Shelter local boards and community service organizations.",
    requiredDocuments: ["Government photo ID", "Lease, utility shutoff notice, or past-due rent statement", "Proof of household income/crisis"],
    applicationProcedure: ["Check local EFSP funded agencies via EFSP portal or county CAA", "Apply directly with a designated Local Recipient Organization (LRO)"],
    officialApplicationUrl: "https://www.efsp.unitedway.org/efsp/website/index.cfm",
    officialSourceUrl: "https://www.efsp.unitedway.org/efsp/website/index.cfm",
  },
  {
    canonicalKey: "cat01:federal:97.048",
    externalId: "97.048",
    slug: "fema-ihp-disaster-housing-assistance-federal",
    subsection: "emergency_financial_aid",
    crossListedCategories: ["02", "17"],
    aln: "97.048",
    title: "FEMA Individuals and Households Program (Disaster Aid)",
    summary: "Direct federal grants for temporary housing, home repair, and urgent non-housing disaster needs in presidentially declared counties.",
    department: "Federal Emergency Management Agency (FEMA)",
    audienceTypes: ["individual", "family", "homeowner"],
    assistanceType: "cash",
    benefitDisplayText: "Up to $44,800–$46,400 Housing + ONA",
    incomeRequirements: "No household income cap for Housing/Repair IHP; must have uninsured disaster loss in a declared IA county.",
    requiredDocuments: ["SSN & government ID", "Proof of occupancy or ownership", "Insurance settlement or denial notice"],
    applicationProcedure: ["Confirm county IA declaration on FEMA.gov", "Submit application online at DisasterAssistance.gov or at a local DRC"],
    officialApplicationUrl: "https://www.disasterassistance.gov/",
    officialSourceUrl: "https://www.fema.gov/assistance/individual",
  },
  {
    canonicalKey: "cat01:federal:97.050",
    externalId: "97.050",
    slug: "fema-presidential-disaster-individual-households-federal",
    subsection: "emergency_financial_aid",
    crossListedCategories: ["02", "17"],
    aln: "97.050",
    title: "FEMA Presidentially Declared Disaster Individual Assistance",
    summary: "Direct federal recovery grants to disaster survivors for displacement, repair, personal property, and critical needs.",
    department: "Federal Emergency Management Agency (FEMA)",
    audienceTypes: ["individual", "family", "homeowner"],
    assistanceType: "cash",
    benefitDisplayText: "Up to $44,800–$46,400 Statutory Cap",
    incomeRequirements: "Available to eligible individuals and households in declared disaster areas without a fixed income cap.",
    requiredDocuments: ["Government ID & SSN", "Proof of primary residence", "Insurance coverage documentation"],
    applicationProcedure: ["Apply directly on DisasterAssistance.gov after a presidential Individual Assistance declaration"],
    officialApplicationUrl: "https://www.disasterassistance.gov/",
    officialSourceUrl: "https://www.fema.gov/assistance/individual",
  },
  {
    canonicalKey: "cat01:federal:irs-eitc",
    externalId: "irs-eitc",
    slug: "irs-earned-income-tax-credit-eitc",
    subsection: "tax_credits",
    crossListedCategories: ["04"],
    title: "IRS Earned Income Tax Credit (Federal EITC)",
    summary: "Refundable federal tax credit for low- to moderate-income working individuals and families; over 30 states offer matching EITCs.",
    department: "Internal Revenue Service (IRS)",
    audienceTypes: ["individual", "family"],
    assistanceType: "tax_credit",
    benefitDisplayText: "Refundable Federal Tax Credit",
    incomeRequirements: "Earned income & AGI limits vary annually by filing status and qualifying children.",
    requiredDocuments: ["Valid SSNs for filers and qualifying children", "Forms W-2 / 1099", "Prior-year return & dependent residency proof"],
    applicationProcedure: ["Check annual EITC tables on IRS.gov", "File Form 1040 (and Schedule EIC if claiming children) directly or via free VITA tax prep"],
    officialApplicationUrl: "https://www.irs.gov/credits-deductions/individuals/earned-income-tax-credit-eitc",
    officialSourceUrl: "https://www.irs.gov/credits-deductions/individuals/earned-income-tax-credit/states-and-local-governments-with-earned-income-tax-credit",
  },
  {
    canonicalKey: "cat01:federal:irs-ctc",
    externalId: "irs-ctc",
    slug: "irs-child-tax-credit-ctc",
    subsection: "tax_credits",
    crossListedCategories: ["04"],
    title: "IRS Child Tax Credit (CTC) & Additional CTC",
    summary: "Federal tax credit (with refundable Additional CTC portion) per qualifying child under age 17, plus state CTCs in 15 states + DC.",
    department: "Internal Revenue Service (IRS)",
    audienceTypes: ["family"],
    assistanceType: "tax_credit",
    benefitDisplayText: "Per-Child Tax Credit",
    incomeRequirements: "Phases out above MAGI $200,000 (single) / $400,000 (married filing jointly).",
    requiredDocuments: ["Valid SSN for each qualifying child", "W-2 / 1099 income statements", "Form 1040 & Schedule 8812"],
    applicationProcedure: ["Verify qualifying child rules on IRS.gov", "File Form 1040 with Schedule 8812 (or use free IRS VITA sites)"],
    officialApplicationUrl: "https://www.irs.gov/credits-deductions/individuals/child-tax-credit",
    officialSourceUrl: "https://www.irs.gov/credits-deductions/individuals/child-tax-credit",
  },
  {
    canonicalKey: "cat01:federal:irs-vita",
    externalId: "irs-vita-tce",
    slug: "irs-free-vita-tce-tax-preparation",
    subsection: "tax_credits",
    crossListedCategories: ["15", "16"],
    title: "IRS VITA & TCE Free Tax Preparation",
    summary: "Free IRS-certified volunteer tax preparation helping eligible households, seniors (60+), and persons with disabilities claim EITC and CTC.",
    department: "Internal Revenue Service (IRS)",
    audienceTypes: ["individual", "family", "senior", "disability"],
    assistanceType: "free_service",
    benefitDisplayText: "$0 Tax Return Preparation",
    incomeRequirements: "VITA serves moderate-to-low-income taxpayers, persons with disabilities, and limited-English speakers; TCE serves adults age 60+.",
    requiredDocuments: ["Government photo ID", "Social Security cards / ITIN notices for household", "All W-2, 1099, and Form 1095-A tax statements"],
    applicationProcedure: ["Use the official IRS VITA/TCE Locator tool during tax season", "Bring required documents to an in-person or drop-off coalition site"],
    officialApplicationUrl: "https://www.irs.gov/individuals/free-tax-return-preparation-for-qualifying-taxpayers",
    officialSourceUrl: "https://www.irs.gov/individuals/free-tax-return-preparation-for-qualifying-taxpayers",
  },
];

export async function syncCuratedCat01(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let fetchedCount = 0;
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  let needsReviewCount = 0;
  const errors: QuarantineError[] = [];

  for (const seed of CURATED_SEEDS) {
    fetchedCount++;
    const structuredTables =
      seed.fplPercent && seed.programShortLabel
        ? await buildFplIncomeTables({
            year: FPL_YEAR,
            percentFpl: seed.fplPercent,
            programLabel: seed.programShortLabel,
          })
        : undefined;

    const candidate: CanonicalListingInput = {
      canonicalKey: seed.canonicalKey,
      slug: seed.slug,
      sourceKey: "curated_cat01",
      externalId: seed.externalId,
      fieldOwnership: "curated",
      primaryCategory: "01",
      crossListedCategories: seed.crossListedCategories,
      subsection: seed.subsection,
      tags: [seed.subsection, ...(seed.aln ? [`ALN ${seed.aln}`] : [])],
      entityType: "programme",
      sourceClassification: "government",
      title: seed.title,
      summary: seed.summary,
      department: seed.department,
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
      audienceTypes: seed.audienceTypes,
      assistanceType: seed.assistanceType,
      isLoanNotGrant: false,
      benefitAmount: { displayText: seed.benefitDisplayText, kind: "variable" },
      eligibility: { incomeRequirements: seed.incomeRequirements },
      requiredDocuments: seed.requiredDocuments,
      applicationProcedure: seed.applicationProcedure,
      dates: { isOngoing: true },
      status: "ongoing",
      officialApplicationUrl: seed.officialApplicationUrl,
      officialSourceUrl: seed.officialSourceUrl,
      keyFacts: [
        { label: "Coverage", value: "All 50 States + DC", tone: "highlight" },
        ...(seed.fplPercent ? [{ label: "Income Rule", value: `<=${seed.fplPercent}% FPL`, tone: "neutral" as const }] : []),
        ...(seed.aln ? [{ label: "Assistance Listing", value: seed.aln }] : []),
      ],
      structuredTables,
      notices: seed.notices,
      categorySpecificData: {
        subsection: seed.subsection,
        assistanceListingNumber: seed.aln,
        fplThresholdPercent: seed.fplPercent,
        fplReferenceYear: seed.fplPercent ? FPL_YEAR : undefined,
      },
      mapperVersion: MAPPER_VERSION,
      fplReferenceYear: seed.fplPercent ? FPL_YEAR : undefined,
      lastVerifiedAt: new Date(),
    };

    const stage = await checkAndStageRawPayload({
      sourceKey: "curated_cat01",
      externalId: seed.externalId,
      payload: { ...seed, tableRows: structuredTables?.length ?? 0 },
      mapperVersion: MAPPER_VERSION,
      fplReferenceYear: seed.fplPercent ? FPL_YEAR : undefined,
      dryRun,
    });
    if (!stage.shouldProcess) {
      unchangedSkipped++;
      continue;
    }

    const res = await upsertCanonicalOpportunity(candidate, dryRun);
    if (res.action === "inserted") insertedCount++;
    else if (res.action === "updated") updatedCount++;
    else errors.push(...res.errors);
    if (res.needsReview) needsReviewCount++;
  }

  return {
    sourceKey: "curated_cat01",
    dryRun,
    status: "completed",
    fetchedCount,
    unchangedSkipped,
    insertedCount,
    updatedCount,
    needsReviewCount,
    quarantinedCount: errors.length,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
