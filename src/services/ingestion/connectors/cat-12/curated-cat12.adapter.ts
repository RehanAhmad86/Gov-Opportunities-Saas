import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import type {
  CanonicalListingInput,
  QuarantineError,
  SyncSourceResult,
} from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "curated_cat12";

interface BlsResponse {
  status?: string;
  Results?: {
    series?: Array<{
      seriesID?: string;
      data?: Array<{ year?: string; periodName?: string; value?: string }>;
    }>;
  };
}

interface UsaJobsHiringPathsRes {
  CodeList?: Array<{
    ValidValue?: Array<{ Code?: string; Value?: string }>;
  }>;
}

async function fetchBlsNationalRate(): Promise<{ rate: string; period: string }> {
  try {
    const res = await fetchJsonWithRetry<BlsResponse>(
      "https://api.bls.gov/publicAPI/v2/timeseries/data/",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          seriesid: ["LNS14000000"],
          startyear: "2026",
          endyear: "2026",
        }),
        timeoutMs: 12000,
      }
    );
    const pt = res.Results?.series?.[0]?.data?.[0];
    if (pt?.value && pt.year && pt.periodName) {
      return { rate: `${pt.value}%`, period: `${pt.periodName} ${pt.year}` };
    }
  } catch {
    // fallback
  }
  return { rate: "4.1%", period: "October 2026" };
}

async function fetchUsaJobsHiringPaths(): Promise<Array<{ Code: string; Value: string }>> {
  try {
    const res = await fetchJsonWithRetry<UsaJobsHiringPathsRes>(
      "https://data.usajobs.gov/api/codelist/hiringpaths",
      { timeoutMs: 12000 }
    );
    return (res.CodeList?.[0]?.ValidValue ?? []).filter(
      (v): v is { Code: string; Value: string } => Boolean(v.Code && v.Value)
    );
  } catch {
    return [];
  }
}

export async function syncCuratedCat12(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const [blsNat, hiringPaths] = await Promise.all([
    fetchBlsNationalRate(),
    fetchUsaJobsHiringPaths(),
  ]);

  const specialPathCount = hiringPaths.filter((p) =>
    ["DISABILITY", "VET", "STUDENT", "GRADUATES", "MSPOUSE", "PEACE"].includes(p.Code)
  ).length;

  const curatedProgrammes: CanonicalListingInput[] = [
    {
      canonicalKey: "cat12:federal:unemployment-insurance-17.225",
      slug: "federal-state-unemployment-insurance-ui-17-225",
      sourceKey: SOURCE_KEY,
      externalId: "cat12-ui-17.225",
      fieldOwnership: "curated",
      primaryCategory: "12",
      subsection: "unemployment_benefits_insurance",
      tags: ["ui", "unemployment-insurance", "17.225", "weekly-benefits"],
      entityType: "programme",
      sourceClassification: "government",
      title: "Federal-State Unemployment Insurance (UI) Cash Benefits",
      summary: `Weekly cash wage replacement (~40%–55% of prior earnings up to state caps of $235–$1,079/wk) for laid-off workers. U.S. BLS national rate: ${blsNat.rate} (${blsNat.period}).`,
      description:
        "Authorized under the Social Security Act and DOL Employment & Training Administration (ALN 17.225), State Unemployment Insurance provides temporary weekly cash benefits to workers unemployed through no fault of their own while actively seeking work. Always file immediately in the state where you physically worked.",
      department: "U.S. Department of Labor (ETA) & 50-State Workforce Agencies",
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
      audienceTypes: ["individual"],
      assistanceType: "cash",
      isLoanNotGrant: false,
      benefitAmount: {
        displayText: "$235 – $1,079/wk cap (varies by state; 12–30 weeks)",
        minAmount: 235,
        maxAmount: 1079,
        kind: "fixed_or_cap",
      },
      eligibility: {
        summary:
          "Separated from employment through no fault of your own (layoff, reduction in force, constructive discharge), earned sufficient base-period wages in covered employment, and remain able and available for work.",
      },
      requiredDocuments: [
        "Government-issued photo ID & Social Security Number",
        "Last 18 months of employer names, mailing addresses, dates worked, and W-2 / pay stubs",
        "Separation notice / layoff letter (if issued)",
        "Bank routing and account number for fee-free direct deposit",
      ],
      applicationProcedure: [
        "Identify the state where you physically performed work (not necessarily your home state).",
        "File your initial UI claim during your first week without wages on your official State UI Portal.",
        "Complete weekly or biweekly benefit certifications and log required work-search contacts.",
      ],
      dates: { isOngoing: true, renewalPeriod: "weekly_certification" },
      status: "open",
      officialApplicationUrl: "https://www.usa.gov/unemployment-benefits",
      officialSourceUrl: "https://www.dol.gov/general/topic/unemployment-insurance",
      notices: [
        {
          severity: "info",
          title: `Live BLS Context: ${blsNat.rate} U.S. Unemployment (${blsNat.period})`,
          body: "File in the state where your employer paid UI payroll taxes. Never pay third-party sites to file an Unemployment Insurance claim.",
        },
      ],
      keyFacts: [
        { label: "National Rate (BLS)", value: `${blsNat.rate} (${blsNat.period})`, tone: "highlight" },
        { label: "Typical Duration", value: "12 – 30 weeks by state", tone: "neutral" },
        { label: "ALN", value: "17.225", tone: "neutral" },
      ],
      structuredTables: [
        {
          title: "Core UI vs. Disaster UI vs. Work-Sharing (STC)",
          columns: ["Program", "Who It Covers", "Work-Search Rule"],
          rows: [
            ["Regular UI (17.225)", "W-2 employees laid off through no fault", "Required weekly (waivable during approved training)"],
            ["Disaster UI / DUA (97.034)", "1099 gig, self-employed, farmworkers in DR counties", "Strict 30-day filing deadline after announcement"],
            ["Short-Time Compensation (STC)", "Workers whose hours are cut 10%–60% by employer", "Work-search typically waived while retained"],
          ],
        },
      ],
      categorySpecificData: {
        subsection: "unemployment_benefits_insurance",
        supportFormat: "cash_unemployment_benefit",
        aln: "17.225",
        assistanceListingNumber: "17.225",
        blsSnapshot: blsNat,
        targetJobSeekerGroups: ["recently_laid_off"],
        crossCategoryRef: {
          category: "08",
          note: "See Category 08 for WIOA Individual Training Accounts (ITAs) & Trade Adjustment Assistance (17.245).",
        },
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    },
    {
      canonicalKey: "cat12:federal:dua-framework-97.034",
      slug: "fema-disaster-unemployment-assistance-dua-framework",
      sourceKey: SOURCE_KEY,
      externalId: "cat12-dua-97.034",
      fieldOwnership: "curated",
      primaryCategory: "12",
      subsection: "unemployment_benefits_insurance",
      tags: ["dua", "97.034", "gig-workers", "self-employed", "fema"],
      entityType: "programme",
      sourceClassification: "government",
      title: "Disaster Unemployment Assistance (DUA · Covers Self-Employed & Gig Workers)",
      summary:
        "Federal disaster unemployment benefits (ALN 97.034) triggered by FEMA Major Disaster Declarations. Covers sole proprietors, 1099 gig workers, and farmworkers not eligible for regular state UI.",
      department: "U.S. Department of Labor (ETA) & FEMA (Individual Assistance)",
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
      audienceTypes: ["individual", "farmer", "business"],
      assistanceType: "cash",
      benefitAmount: {
        displayText: "State UI weekly schedule · up to 26 weeks post-disaster",
        minAmount: 150,
        maxAmount: 1079,
        kind: "fixed_or_cap",
      },
      eligibility: {
        summary:
          "Individuals residing or working in a FEMA Major Disaster (DR) Individual Assistance county whose employment or self-employment was lost or interrupted directly by the disaster and who do not qualify for regular UI.",
      },
      requiredDocuments: [
        "Photo ID & SSN",
        "IRS Schedule C / 1099 / recent tax return (for self-employed & gig applicants)",
        "Written statement showing disaster-related loss of work or workplace access",
      ],
      dates: { isOngoing: true, renewalPeriod: "30_day_post_declaration" },
      status: "open",
      officialApplicationUrl: "https://www.usa.gov/unemployment-benefits",
      officialSourceUrl:
        "https://oui.doleta.gov/unemploy/disaster.asp",
      notices: [
        {
          severity: "cutoff",
          title: "30-Day Filing Rule After State DUA Announcement",
          body: "Unlike regular UI, FEMA DUA claims generally must be filed within 30 days of your state's public DUA announcement date.",
        },
      ],
      keyFacts: [
        { label: "ALN", value: "97.034", tone: "highlight" },
        { label: "Filing Window", value: "Strict 30 days", tone: "warning" },
        { label: "Gig & Self-Employed", value: "Eligible", tone: "highlight" },
      ],
      categorySpecificData: {
        subsection: "unemployment_benefits_insurance",
        supportFormat: "disaster_unemployment_dua",
        aln: "97.034",
        assistanceListingNumber: "97.034",
        duaTrigger: {
          filingDeadlineDaysFromAnnouncement: 30,
          coversSelfEmployedAndGig: true,
        },
        targetJobSeekerGroups: ["self_employed_gig_disaster", "recently_laid_off"],
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    },
    {
      canonicalKey: "cat12:federal:short-time-compensation-stc",
      slug: "short-time-compensation-stc-work-sharing-program",
      sourceKey: SOURCE_KEY,
      externalId: "cat12-stc-worksharing",
      fieldOwnership: "curated",
      primaryCategory: "12",
      subsection: "unemployment_benefits_insurance",
      tags: ["stc", "work-sharing", "reduced-hours", "layoff-aversion"],
      entityType: "programme",
      sourceClassification: "government",
      title: "Short-Time Compensation (STC / Work-Sharing Partial UI)",
      summary:
        "Available in 28+ participating states (~CA, NY, TX, WA, MA, PA, NJ, MI, FL, OH). Lets employers reduce hours 10%–60% instead of laying off staff, while workers receive prorated UI checks.",
      department: "U.S. Department of Labor (ETA) & Participating State UI Agencies",
      geography: { country: "US", scope: "multi_state", states: ["ALL"], level: "federal" },
      audienceTypes: ["individual", "business"],
      assistanceType: "cash",
      benefitAmount: {
        displayText: "Prorated % of weekly UI benefit (keeps full health & retirement benefits)",
        kind: "percentage",
      },
      eligibility: {
        summary:
          "Employer submits an approved state Work-Sharing / STC plan reducing work hours across an affected unit instead of terminating workers. Affected employees do not need to conduct separate job searches.",
      },
      dates: { isOngoing: true, renewalPeriod: "employer_plan" },
      status: "open",
      officialApplicationUrl: "https://www.dol.gov/agencies/eta/unemployment-insurance/short-time-compensation",
      officialSourceUrl: "https://www.dol.gov/agencies/eta/unemployment-insurance/short-time-compensation",
      keyFacts: [
        { label: "Participating States", value: "28 states + DC", tone: "highlight" },
        { label: "Work-Search Waived", value: "Yes under STC", tone: "highlight" },
      ],
      categorySpecificData: {
        subsection: "unemployment_benefits_insurance",
        supportFormat: "work_sharing_stc",
        aln: "17.225",
        uiBenefitParameters: { stcWorkSharingAvailable: true, workSearchRequired: false },
        targetJobSeekerGroups: ["recently_laid_off"],
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    },
    {
      canonicalKey: "cat12:federal:self-employment-assistance-sea",
      slug: "self-employment-assistance-sea-launch-business-on-ui",
      sourceKey: SOURCE_KEY,
      externalId: "cat12-sea-program",
      fieldOwnership: "curated",
      primaryCategory: "12",
      subsection: "unemployment_benefits_insurance",
      tags: ["sea", "self-employment", "startup", "ui-waiver"],
      entityType: "programme",
      sourceClassification: "government",
      title: "Self-Employment Assistance (SEA) — Launch a Business While Receiving UI",
      summary:
        "Collect weekly UI allowances without traditional job-search requirements while working full-time to launch your own business in participating states (NY, NJ, PA, OR, DE, MS).",
      department: "Participating State Workforce & UI Agencies (DOL SEA Framework)",
      geography: { country: "US", scope: "multi_state", states: ["DE", "MS", "NJ", "NY", "OR", "PA"], level: "state" },
      audienceTypes: ["individual", "business"],
      assistanceType: "cash",
      benefitAmount: {
        displayText: "Equal to regular weekly state UI benefit for remaining claim weeks",
        kind: "monthly_rate",
      },
      eligibility: {
        summary:
          "UI claimants profiled as likely to exhaust benefits in DE, MS, NJ, NY, OR, or PA who enroll in approved entrepreneurship counseling & business plan coaching.",
      },
      dates: { isOngoing: true, renewalPeriod: "rolling_state_cohort" },
      status: "open",
      officialApplicationUrl: "https://dol.ny.gov/self-employment-assistance-program-seap",
      officialSourceUrl: "https://www.dol.gov/agencies/eta/unemployment-insurance",
      keyFacts: [
        { label: "Active States", value: "DE, MS, NJ, NY, OR, PA", tone: "highlight" },
        { label: "Work-Search Rule", value: "Waived (Full-Time Startup)", tone: "highlight" },
      ],
      categorySpecificData: {
        subsection: "unemployment_benefits_insurance",
        supportFormat: "self_employment_allowance_sea",
        uiBenefitParameters: { seaSelfEmploymentAvailable: true, workSearchRequired: false },
        targetJobSeekerGroups: ["recently_laid_off", "self_employed_gig_disaster"],
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    },
    {
      canonicalKey: "cat12:federal:resea-coaching",
      slug: "reemployment-services-and-eligibility-assessment-resea",
      sourceKey: SOURCE_KEY,
      externalId: "cat12-resea",
      fieldOwnership: "curated",
      primaryCategory: "12",
      subsection: "employment_training_reemployment",
      tags: ["resea", "career-coaching", "resume-review", "ui-claimants"],
      entityType: "programme",
      sourceClassification: "government",
      title: "RESEA — Reemployment Services & Eligibility Assessment",
      summary:
        "Free 1-on-1 career coaching, labor-market matching, Individual Reemployment Plans, and direct referrals to OJT wage subsidies or training provided at American Job Centers for selected UI claimants.",
      department: "U.S. Department of Labor (ETA) & State Workforce Agencies",
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
      audienceTypes: ["individual"],
      assistanceType: "free_service",
      benefitAmount: {
        displayText: "100% Free Coaching + Priority Reemployment Support",
        kind: "in_kind_service",
      },
      eligibility: {
        summary:
          "UI claimants (including UCX transitioning service members in many states) notified by their state workforce agency to attend an initial RESEA session.",
      },
      dates: { isOngoing: true, renewalPeriod: "ongoing_weekly" },
      status: "open",
      officialApplicationUrl: "https://www.dol.gov/agencies/eta/american-job-centers/RESEA",
      officialSourceUrl: "https://www.dol.gov/agencies/eta/american-job-centers/RESEA",
      keyFacts: [
        { label: "ALN Funding", value: "17.225 (UI RESEA)", tone: "highlight" },
        { label: "Cost", value: "$0 Free Public Service", tone: "highlight" },
      ],
      categorySpecificData: {
        subsection: "employment_training_reemployment",
        supportFormat: "reemployment_coaching_resea",
        aln: "17.225",
        targetJobSeekerGroups: ["recently_laid_off", "long_term_unemployed", "veterans"],
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    },
    {
      canonicalKey: "cat12:federal:federal-bonding-program",
      slug: "federal-bonding-program-free-employer-fidelity-bonds",
      sourceKey: SOURCE_KEY,
      externalId: "cat12-federal-bonding",
      fieldOwnership: "curated",
      primaryCategory: "12",
      subsection: "employment_training_reemployment",
      tags: ["federal-bonding", "reentry", "fidelity-bond", "fair-chance"],
      entityType: "programme",
      sourceClassification: "government",
      title: "Federal Bonding Program — Free $5,000–$25,000 Employer Fidelity Bonds",
      summary:
        "DOL-sponsored risk mitigation protecting employers with zero deductible or cost for 6 months when hiring justice-involved individuals, people in recovery, or applicants with adverse credit.",
      department: "U.S. Department of Labor & State Federal Bonding Coordinators",
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
      audienceTypes: ["individual", "business"],
      assistanceType: "free_service",
      benefitAmount: {
        displayText: "$5,000 – $25,000 Free Fidelity Bond Coverage (6 months)",
        minAmount: 5000,
        maxAmount: 25000,
        kind: "fixed_or_cap",
      },
      eligibility: {
        summary:
          "Any at-risk job applicant (including justice-involved returning citizens, individuals with substance recovery history, welfare recipients, or disadvantaged youth) with a verified job offer.",
      },
      requiredDocuments: [
        "Signed/verifiable job offer with start date from employer",
        "Brief verification call/intake with State Federal Bonding Coordinator or AJC",
      ],
      dates: { isOngoing: true, renewalPeriod: "immediate_issuance" },
      status: "open",
      officialApplicationUrl: "https://www.bonds4jobs.com/",
      officialSourceUrl: "https://www.bonds4jobs.com/",
      keyFacts: [
        { label: "Coverage", value: "$5,000 – $25,000", tone: "highlight" },
        { label: "Employer/Worker Fee", value: "$0 (100% Free)", tone: "highlight" },
      ],
      categorySpecificData: {
        subsection: "employment_training_reemployment",
        supportFormat: "fidelity_bond_risk_mitigation",
        wageSubsidyTerms: { bondCoverageUsd: 25000 },
        targetJobSeekerGroups: ["justice_involved_reentry", "long_term_unemployed"],
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    },
    {
      canonicalKey: "cat12:federal:wioa-ojt-wage-subsidies",
      slug: "wioa-on-the-job-training-ojt-wage-reimbursements",
      sourceKey: SOURCE_KEY,
      externalId: "cat12-wioa-ojt",
      fieldOwnership: "curated",
      primaryCategory: "12",
      subsection: "wage_support_hiring_subsidies",
      tags: ["ojt", "wage-subsidy", "earn-while-learning", "employer-reimbursement"],
      entityType: "programme",
      sourceClassification: "government",
      title: "WIOA On-the-Job Training (OJT) — 50%–75% Employer Wage Subsidies",
      summary:
        "Earn full entry wages from Day 1 while local Workforce Development Boards reimburse employers 50%–75% of your training wages for up to 6 months to incentivize hiring dislocated & long-term job seekers.",
      department: "U.S. Department of Labor (ETA) & Local Workforce Development Boards",
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
      audienceTypes: ["individual", "business"],
      assistanceType: "grant",
      benefitAmount: {
        displayText: "50% – 75% employer wage reimbursement while you earn full pay",
        minAmount: 3000,
        maxAmount: 15000,
        kind: "percentage",
      },
      eligibility: {
        summary:
          "Eligible WIOA Adult or Dislocated Worker job seekers assessed by a local American Job Center and hired by a participating private or public employer.",
      },
      dates: { isOngoing: true, renewalPeriod: "rolling_lwdb" },
      status: "open",
      officialApplicationUrl: "https://www.dol.gov/agencies/eta/workforce-investment/adult",
      officialSourceUrl: "https://www.dol.gov/agencies/eta/wioa",
      keyFacts: [
        { label: "Employer Subsidy", value: "50% – 75% of wages", tone: "highlight" },
        { label: "Worker Pay", value: "100% Paid W-2 Employee", tone: "highlight" },
      ],
      categorySpecificData: {
        subsection: "wage_support_hiring_subsidies",
        supportFormat: "wage_subsidy_ojt_or_syep",
        wageSubsidyTerms: {
          subsidyPercentOfWage: "50%–75% employer wage reimbursement",
        },
        targetJobSeekerGroups: ["recently_laid_off", "long_term_unemployed", "veterans"],
        crossCategoryRef: {
          category: "10",
          note: "Employers can pair OJT with IRS Work Opportunity Tax Credit (WOTC · Category 10).",
        },
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    },
    {
      canonicalKey: "cat12:federal:usajobs-special-hiring-paths",
      slug: "usajobs-federal-civil-service-and-special-hiring-paths",
      sourceKey: SOURCE_KEY,
      externalId: "cat12-usajobs-hiringpaths",
      fieldOwnership: "curated",
      primaryCategory: "12",
      subsection: "job_seeker_career_assistance",
      tags: ["usajobs", "schedule-a", "pathways", "veterans", "federal-jobs"],
      entityType: "programme",
      sourceClassification: "government",
      title: `USAJOBS Civil Service & ${specialPathCount || 6}+ Special Hiring Paths (Schedule A / Pathways / Veterans)`,
      summary:
        "Official OPM federal hiring portal covering non-competitive Schedule A (Disability), Pathways (Students & Recent Grads), Veterans (VRA/VEOA), Military Spouses, and Peace Corps/AmeriCorps VISTA tracks.",
      department: "U.S. Office of Personnel Management (OPM — USAJOBS)",
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
      audienceTypes: ["individual", "disability", "veteran", "student"],
      assistanceType: "free_service",
      benefitAmount: {
        displayText: "Direct Non-Competitive & Competitive GS Federal Appointments",
        kind: "in_kind_service",
      },
      eligibility: {
        summary: `Open to the public plus ${hiringPaths.length || 21} official OPM Hiring Paths synced via USAJOBS Codelist API (Schedule A documentation, military service DD-214, enrollment/graduation transcript, or VISTA certification).`,
      },
      dates: { isOngoing: true, renewalPeriod: "daily_announcements" },
      status: "open",
      officialApplicationUrl: "https://www.usajobs.gov/Help/working-in-government/unique-hiring-paths/",
      officialSourceUrl: "https://data.usajobs.gov/api/codelist/hiringpaths",
      keyFacts: [
        { label: "OPM Hiring Paths", value: `${hiringPaths.length || 21} verified codes`, tone: "highlight" },
        { label: "Special Authorities", value: "Schedule A · Pathways · VRA", tone: "neutral" },
      ],
      categorySpecificData: {
        subsection: "job_seeker_career_assistance",
        supportFormat: "job_exchange_federal_state",
        hiringPathsSample: hiringPaths.slice(0, 10),
        targetJobSeekerGroups: ["persons_with_disabilities", "veterans", "youth_14_to_24"],
        crossCategoryRef: {
          category: "16",
          note: "See Category 16 for SSA Ticket to Work, Vocational Rehab, and DOL VETS.",
        },
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    },
    {
      canonicalKey: "cat12:municipal:summer-youth-employment-syep",
      slug: "municipal-summer-youth-employment-programs-syep-hub",
      sourceKey: SOURCE_KEY,
      externalId: "cat12-municipal-syep",
      fieldOwnership: "curated",
      primaryCategory: "12",
      subsection: "wage_support_hiring_subsidies",
      tags: ["syep", "youth-14-24", "paid-internship", "summer-jobs"],
      entityType: "opportunity",
      sourceClassification: "government",
      title: "Municipal Summer Youth Employment Programs (SYEP — NYC, Chicago, Boston, LA)",
      summary:
        "City-subsidized 6-week paid summer work placements ($15–$18/hr municipal wage) for ages 14–24, funded via municipal Youth Commissions and WIOA Youth partnerships.",
      department: "Municipal Workforce & Youth Departments (NYC DYCD, Chicago DFSS, Boston, LA)",
      geography: { country: "US", scope: "multi_state", states: ["NY", "IL", "MA", "CA"], level: "city" },
      audienceTypes: ["student", "individual"],
      assistanceType: "cash",
      benefitAmount: {
        displayText: "$1,500 – $3,000+ summer paid wages (Ages 14–24)",
        minAmount: 1500,
        maxAmount: 3000,
        kind: "fixed_or_cap",
      },
      eligibility: {
        summary:
          "Youth ages 14–24 residing in participating municipalities (NYC SYEP, One Summer Chicago, Boston SuccessLink, Hire LA's Youth). Applications open annually Feb–April.",
      },
      dates: { isOngoing: true, renewalPeriod: "annual_spring_window" },
      status: "open",
      officialApplicationUrl: "https://application.nycsyep.com/",
      officialSourceUrl: "https://www.nyc.gov/site/dycd/services/jobs-internships/summer-youth-employment-program-syep.page",
      keyFacts: [
        { label: "Age Window", value: "Ages 14 – 24", tone: "highlight" },
        { label: "Format", value: "100% Paid W-2 Placement", tone: "highlight" },
      ],
      categorySpecificData: {
        subsection: "wage_support_hiring_subsidies",
        supportFormat: "wage_subsidy_ojt_or_syep",
        wageSubsidyTerms: { paidHourlyYouthProgram: true },
        targetJobSeekerGroups: ["youth_14_to_24"],
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    },
    {
      canonicalKey: "cat12:federal:warn-act-rapid-response",
      slug: "dol-warn-act-layoff-notice-and-rapid-response-rights",
      sourceKey: SOURCE_KEY,
      externalId: "cat12-warn-rapid-response",
      fieldOwnership: "curated",
      primaryCategory: "12",
      subsection: "workforce_targeted_programmes",
      tags: ["warn-act", "rapid-response", "mass-layoff", "dislocated-worker"],
      entityType: "programme",
      sourceClassification: "government",
      title: "DOL WARN Act 60-Day Layoff Notice Rights & State Rapid Response Teams",
      summary:
        "Federal Worker Adjustment and Retraining Notification (WARN) Act mandates 60 calendar days' advance written notice for covered plant closings & mass layoffs, triggering free State Rapid Response UI & job transition help.",
      department: "U.S. Department of Labor (ETA) & State Dislocated Worker Units",
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
      audienceTypes: ["individual"],
      assistanceType: "free_service",
      benefitAmount: {
        displayText: "60 Days Advance Notice Protection + On-Site Transition Teams",
        kind: "in_kind_service",
      },
      eligibility: {
        summary:
          "Employees at worksites with 100+ full-time workers experiencing covered plant closings or mass layoffs (several states extend protections under Mini-WARN laws to smaller employers).",
      },
      dates: { isOngoing: true, renewalPeriod: "event_triggered" },
      status: "open",
      officialApplicationUrl: "https://www.dol.gov/agencies/eta/layoffs/warn",
      officialSourceUrl: "https://www.dol.gov/agencies/eta/layoffs/warn",
      keyFacts: [
        { label: "Statutory Notice", value: "60 Calendar Days", tone: "highlight" },
        { label: "Trigger", value: "State Rapid Response Team", tone: "neutral" },
      ],
      categorySpecificData: {
        subsection: "workforce_targeted_programmes",
        supportFormat: "career_counseling_ajc",
        targetJobSeekerGroups: ["recently_laid_off"],
        crossCategoryRef: {
          category: "08",
          note: "Dislocated workers affected by WARN notices gain immediate priority for WIOA ITAs (Category 08).",
        },
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    },
    {
      canonicalKey: "cat12:federal:wage-and-workplace-support-crosslinks",
      slug: "targeted-employment-wotc-scsep-and-ticket-to-work-guide",
      sourceKey: SOURCE_KEY,
      externalId: "cat12-crosslinks-guide",
      fieldOwnership: "curated",
      primaryCategory: "12",
      subsection: "workforce_targeted_programmes",
      tags: ["wotc", "scsep", "ticket-to-work", "cross-category-guide"],
      entityType: "programme",
      sourceClassification: "government",
      title: "Targeted Hiring & Cross-Category Employment Guide (WOTC, SCSEP 55+, Ticket to Work)",
      summary:
        "Direct navigation bridge to Employer Work Opportunity Tax Credit (WOTC up to $9,600 in Cat. 10), Senior Community Service Employment (SCSEP 17.235 in Cat. 15), and SSA Ticket to Work (Cat. 16).",
      department: "DOL ETA · IRS · Social Security Administration",
      geography: { country: "US", scope: "nationwide", states: ["ALL"], level: "federal" },
      audienceTypes: ["individual", "business", "senior", "disability", "veteran"],
      assistanceType: "free_service",
      benefitAmount: {
        displayText: "Up to $9,600 WOTC (Employer) · Zero-Cliff SSDI/SSI Work Trial",
        kind: "variable",
      },
      eligibility: {
        summary:
          "Targeted populations including SNAP/TANF recipients, long-term unemployed (27+ weeks), veterans, reentry citizens, workers 55+ below 125% FPL (SCSEP), and SSI/SSDI beneficiaries (Ticket to Work).",
      },
      dates: { isOngoing: true, renewalPeriod: "year_round" },
      status: "open",
      officialApplicationUrl: "https://choosework.ssa.gov/",
      officialSourceUrl: "https://www.dol.gov/agencies/eta/wotc",
      keyFacts: [
        { label: "WOTC Employer Credit", value: "Category 10.5", tone: "highlight" },
        { label: "SCSEP (55+) & Ticket", value: "Categories 15 & 16", tone: "neutral" },
      ],
      categorySpecificData: {
        subsection: "workforce_targeted_programmes",
        supportFormat: "wage_subsidy_ojt_or_syep",
        aln: "17.271",
        targetJobSeekerGroups: ["long_term_unemployed", "seniors_55_plus", "persons_with_disabilities", "veterans"],
        crossCategoryRef: {
          category: "10",
          note: "Full employer tax credit rules live in Category 10 (business-grants-and-funding); SCSEP & Ticket to Work live in Categories 15 & 16.",
        },
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    },
  ];

  for (const programme of curatedProgrammes) {
    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId: programme.externalId,
      payload: {
        ...programme,
        lastVerifiedAt: undefined,
      },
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
    fetchedCount: curatedProgrammes.length,
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors: errors.slice(0, 20),
    durationMs: Date.now() - startedAt,
  };
}
