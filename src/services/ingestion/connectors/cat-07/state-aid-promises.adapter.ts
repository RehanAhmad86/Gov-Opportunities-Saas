import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import { checkUrlReachable } from "@/services/ingestion/lib/upsert-provider";
import type {
  CanonicalListingInput,
  QuarantineError,
  SyncSourceResult,
} from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "state_aid_cat07";

interface StateHigherEdSeed {
  state: string;
  stateName: string;
  agencyName: string;
  portalUrl: string;
}

const STATE_HIGHER_ED_PORTALS: StateHigherEdSeed[] = [
  { state: "AL", stateName: "Alabama", agencyName: "Alabama Commission on Higher Education (ACHE)", portalUrl: "https://ache.edu/" },
  { state: "AK", stateName: "Alaska", agencyName: "Alaska Commission on Postsecondary Education (ACPE)", portalUrl: "https://acpe.alaska.gov/" },
  { state: "AZ", stateName: "Arizona", agencyName: "Arizona Board of Regents Financial Aid & Promise", portalUrl: "https://www.azregents.edu/" },
  { state: "AR", stateName: "Arkansas", agencyName: "Arkansas Division of Higher Education (YOUniversal)", portalUrl: "https://adhe.edu/" },
  { state: "CA", stateName: "California", agencyName: "California Student Aid Commission (Cal Grant & Chafee)", portalUrl: "https://www.csac.ca.gov/" },
  { state: "CO", stateName: "Colorado", agencyName: "Colorado Dept. of Higher Education Student Aid", portalUrl: "https://cdhe.colorado.gov/" },
  { state: "CT", stateName: "Connecticut", agencyName: "CT Office of Higher Education & Roberta Willis Scholarship", portalUrl: "https://www.ctohe.org/" },
  { state: "DE", stateName: "Delaware", agencyName: "Delaware Higher Education Office (SEED Free Tuition)", portalUrl: "https://www.doe.k12.de.us/dheo" },
  { state: "DC", stateName: "District of Columbia", agencyName: "DC OSSE Tuition Assistance Grant (DCTAG)", portalUrl: "https://osse.dc.gov/" },
  { state: "FL", stateName: "Florida", agencyName: "Florida Office of Student Financial Assistance (Bright Futures)", portalUrl: "https://www.floridastudentfinancialaidsg.org/" },
  { state: "GA", stateName: "Georgia", agencyName: "Georgia Student Finance Commission (HOPE & Zell Miller)", portalUrl: "https://www.gafutures.org/" },
  { state: "HI", stateName: "Hawaii", agencyName: "Hawaii Promise & UH Financial Aid Portal", portalUrl: "https://www.hawaii.edu/tuition/" },
  { state: "ID", stateName: "Idaho", agencyName: "Idaho LAUNCH & Opportunity Scholarship (SBOE)", portalUrl: "https://boardofed.idaho.gov/" },
  { state: "IL", stateName: "Illinois", agencyName: "Illinois Student Assistance Commission (MAP Grant)", portalUrl: "https://www.isac.org/" },
  { state: "IN", stateName: "Indiana", agencyName: "Indiana 21st Century Scholars & Frank O'Bannon Grant", portalUrl: "https://www.in.gov/che/" },
  { state: "IA", stateName: "Iowa", agencyName: "Iowa College Aid (Last-Dollar Scholarship & Tuition Grant)", portalUrl: "https://educate.iowa.gov/" },
  { state: "KS", stateName: "Kansas", agencyName: "Kansas Board of Regents (Kansas Promise Scholarship)", portalUrl: "https://www.kansasregents.org/" },
  { state: "KY", stateName: "Kentucky", agencyName: "Kentucky KHEAA (KEES, CAP Grant & Work Ready)", portalUrl: "https://www.kheaa.com/" },
  { state: "LA", stateName: "Louisiana", agencyName: "Louisiana LOSFA (TOPS & MJ Foster Promise)", portalUrl: "https://mylosfa.la.gov/" },
  { state: "ME", stateName: "Maine", agencyName: "FAME Maine State Grant & Free Community College", portalUrl: "https://www.famemaine.com/" },
  { state: "MD", stateName: "Maryland", agencyName: "Maryland MHEC (Garrett, Community College Promise)", portalUrl: "https://mhec.maryland.gov/" },
  { state: "MA", stateName: "Massachusetts", agencyName: "Massachusetts OSFA (MASSGrant & MassEducate)", portalUrl: "https://www.mass.edu/" },
  { state: "MI", stateName: "Michigan", agencyName: "MI Student Aid (Michigan Reconnect & Achievement Scholarship)", portalUrl: "https://www.michigan.gov/mistudentaid" },
  { state: "MN", stateName: "Minnesota", agencyName: "Minnesota Office of Higher Education (North Star Promise)", portalUrl: "https://www.ohe.state.mn.us/" },
  { state: "MS", stateName: "Mississippi", agencyName: "Mississippi Office of Student Financial Aid (HELP / MTAG)", portalUrl: "https://www.msfinancialaid.org/" },
  { state: "MO", stateName: "Missouri", agencyName: "Missouri Dept. of Higher Ed (A+ Scholarship & Access MO)", portalUrl: "https://dhewd.mo.gov/" },
  { state: "MT", stateName: "Montana", agencyName: "Montana University System Financial Aid & STEM Grants", portalUrl: "https://mus.edu/" },
  { state: "NE", stateName: "Nebraska", agencyName: "Nebraska CCPE (Nebraska Opportunity Grant)", portalUrl: "https://ccpe.nebraska.gov/" },
  { state: "NV", stateName: "Nevada", agencyName: "Nevada Promise Scholarship & Millennium Scholarship", portalUrl: "https://nshe.nevada.edu/" },
  { state: "NH", stateName: "New Hampshire", agencyName: "NH Community College System & Higher Ed Commission", portalUrl: "https://www.ccsnh.edu/" },
  { state: "NJ", stateName: "New Jersey", agencyName: "New Jersey HESAA (TAG, CCOG & Garden State Guarantee)", portalUrl: "https://www.hesaa.org/" },
  { state: "NM", stateName: "New Mexico", agencyName: "New Mexico Higher Education Dept. (Opportunity & Lottery)", portalUrl: "https://hed.nm.gov/" },
  { state: "NY", stateName: "New York", agencyName: "NY HESC (TAP, Excelsior & SUNY/CUNY Reconnect)", portalUrl: "https://www.hesc.ny.gov/" },
  { state: "NC", stateName: "North Carolina", agencyName: "NCSEAA & CFNC (Next NC Scholarship)", portalUrl: "https://www.cfnc.org/" },
  { state: "ND", stateName: "North Dakota", agencyName: "North Dakota University System State Grant", portalUrl: "https://ndus.edu/" },
  { state: "OH", stateName: "Ohio", agencyName: "Ohio Dept. of Higher Education (Ohio College Opportunity Grant)", portalUrl: "https://highered.ohio.gov/" },
  { state: "OK", stateName: "Oklahoma", agencyName: "Oklahoma's Promise & OSRHE Aid", portalUrl: "https://okpromise.org/" },
  { state: "OR", stateName: "Oregon", agencyName: "Oregon HECC (Oregon Opportunity Grant & Oregon Promise)", portalUrl: "https://oregonstudentaid.gov/" },
  { state: "PA", stateName: "Pennsylvania", agencyName: "Pennsylvania PHEAA State Grant & Ready to Succeed", portalUrl: "https://www.pheaa.org/" },
  { state: "RI", stateName: "Rhode Island", agencyName: "Rhode Island Promise (CCRI Free Tuition) & OPC", portalUrl: "https://riopc.edu/" },
  { state: "SC", stateName: "South Carolina", agencyName: "SC Commission on Higher Education (LIFE & Palmetto Fellows)", portalUrl: "https://www.che.sc.gov/" },
  { state: "SD", stateName: "South Dakota", agencyName: "South Dakota Board of Regents (Freedom & Dakota Corps)", portalUrl: "https://sdbor.edu/" },
  { state: "TN", stateName: "Tennessee", agencyName: "Tennessee TSAC (TN Promise, TN Reconnect & HOPE)", portalUrl: "https://www.collegefortn.org/" },
  { state: "TX", stateName: "Texas", agencyName: "Texas Higher Education Coordinating Board (TEXAS Grant)", portalUrl: "https://www.highered.texas.gov/" },
  { state: "UT", stateName: "Utah", agencyName: "Utah System of Higher Education Opportunity Scholarship", portalUrl: "https://ushe.edu/" },
  { state: "VT", stateName: "Vermont", agencyName: "VSAC Vermont Grant & 802Opportunity Free Tuition", portalUrl: "https://www.vsac.org/" },
  { state: "VA", stateName: "Virginia", agencyName: "SCHEV & Virginia G3 Free Community College", portalUrl: "https://www.schev.edu/" },
  { state: "WA", stateName: "Washington", agencyName: "Washington WSAC (WA College Grant & College Bound)", portalUrl: "https://wsac.wa.gov/" },
  { state: "WV", stateName: "West Virginia", agencyName: "WV Invests Free Community College & Promise Scholarship", portalUrl: "https://www.collegeforwv.com/" },
  { state: "WI", stateName: "Wisconsin", agencyName: "Wisconsin HEAB (Wisconsin Grant & Covenant Scholars)", portalUrl: "https://heab.state.wi.us/" },
  { state: "WY", stateName: "Wyoming", agencyName: "Wyoming Hathaway Scholarship & Wyoming Works", portalUrl: "https://edu.wyoming.gov/" },
];

interface StatePromiseSeed {
  state: string;
  stateName: string;
  title: string;
  agency: string;
  summary: string;
  benefitText: string;
  stackingRule: "first_dollar" | "last_dollar" | "fixed_grant";
  maxUsd?: number;
  portalUrl: string;
}

const STATE_FREE_COLLEGE_PROMISES: StatePromiseSeed[] = [
  {
    state: "MA",
    stateName: "Massachusetts",
    title: "MassEducate & MassReconnect Free Community College",
    agency: "Massachusetts Dept. of Higher Education",
    summary: "Universal tuition-free and fee-free public community college for Massachusetts residents who have not yet earned a bachelor's degree (includes book/supply stipends for eligible low-income students).",
    benefitText: "100% Free Public Community College Tuition & Fees",
    stackingRule: "last_dollar",
    portalUrl: "https://www.mass.edu/",
  },
  {
    state: "MI",
    stateName: "Michigan",
    title: "Michigan Community College Guarantee & Reconnect",
    agency: "MI Student Aid (MiLEAP)",
    summary: "Covers in-district community college tuition plus an extra $1,000 bonus for Pell-eligible high school graduates (Community College Guarantee) and tuition-free pathways for adult learners aged 25+ (Reconnect).",
    benefitText: "100% In-District CC Tuition + $1,000 Pell Bonus",
    stackingRule: "last_dollar",
    portalUrl: "https://www.michigan.gov/mistudentaid",
  },
  {
    state: "NM",
    stateName: "New Mexico",
    title: "New Mexico Opportunity Scholarship (Free Public College)",
    agency: "New Mexico Higher Education Dept.",
    summary: "Covers 100% of tuition and required fees at all New Mexico public colleges and universities for full-time and part-time NM residents with zero income cap.",
    benefitText: "100% Tuition & Fees at NM Public Colleges (No Income Cap)",
    stackingRule: "last_dollar",
    portalUrl: "https://hed.nm.gov/",
  },
  {
    state: "NY",
    stateName: "New York",
    title: "NY Excelsior Scholarship & SUNY/CUNY Reconnect",
    agency: "NY Higher Education Services Corp. (HESC)",
    summary: "Tuition-free SUNY/CUNY 2-year and 4-year degrees for NY families earning <=$125,000/yr (Excelsior), plus free adult community college associate degrees in high-demand fields (SUNY/CUNY Reconnect).",
    benefitText: "Full SUNY / CUNY Undergraduate Tuition Covered",
    stackingRule: "last_dollar",
    portalUrl: "https://www.hesc.ny.gov/",
  },
  {
    state: "TN",
    stateName: "Tennessee",
    title: "Tennessee Promise & Tennessee Reconnect",
    agency: "Tennessee TSAC",
    summary: "Last-dollar free tuition scholarship covering all community colleges and Tennessee Colleges of Applied Technology (TCATs) for recent high school grads (Promise) and adult students (Reconnect).",
    benefitText: "100% Last-Dollar Community & Tech College Tuition",
    stackingRule: "last_dollar",
    portalUrl: "https://www.collegefortn.org/",
  },
  {
    state: "MN",
    stateName: "Minnesota",
    title: "Minnesota North Star Promise (Free College <$80,000 AGI)",
    agency: "Minnesota Office of Higher Education",
    summary: "Last-dollar scholarship making tuition and fees 100% free at all Minnesota public 2-year & 4-year colleges and tribal colleges for families with AGI under $80,000.",
    benefitText: "100% Public College Tuition (<$80k family AGI)",
    stackingRule: "last_dollar",
    portalUrl: "https://www.ohe.state.mn.us/",
  },
  {
    state: "WA",
    stateName: "Washington",
    title: "Washington College Grant (WA State Need Aid)",
    agency: "Washington Student Achievement Council",
    summary: "Among the nation's largest state grants, paying up to full public university tuition (first-dollar, stacks on top of Pell) for low/median-income Washington residents.",
    benefitText: "Up to 100% WA Public Tuition (First-Dollar Grant)",
    stackingRule: "first_dollar",
    portalUrl: "https://wsac.wa.gov/",
  },
  {
    state: "CA",
    stateName: "California",
    title: "California Cal Grant & California College Promise (CCPG)",
    agency: "California Student Aid Commission (CSAC)",
    summary: "Waives 100% of California Community College enrollment fees (CCPG) and awards up to $14,000+/yr in UC/CSU tuition grants through Cal Grant A, B, and C.",
    benefitText: "100% CC Fees Waived + Up to $14,226/yr UC/CSU Grant",
    maxUsd: 14226,
    stackingRule: "first_dollar",
    portalUrl: "https://www.csac.ca.gov/",
  },
];

export async function syncStateAidCat07(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const allCandidates: CanonicalListingInput[] = [];

  for (const s of STATE_HIGHER_ED_PORTALS) {
    allCandidates.push({
      canonicalKey: `cat07:state:${s.state}:aid-portal`,
      slug: `${s.state.toLowerCase()}-state-student-grants-financial-aid`,
      sourceKey: SOURCE_KEY,
      externalId: `${s.state}-aid-portal`,
      fieldOwnership: "curated",
      primaryCategory: "07",
      subsection: "student_grants_pell_federal_aid",
      tags: ["state-grant", "fafsa", `state-${s.state.toLowerCase()}`],
      entityType: "programme",
      sourceClassification: "government",
      title: `${s.stateName} (${s.state}) State Higher Education Grants & Aid Portal`,
      summary: `Official ${s.stateName} student financial aid agency (${s.agencyName}) administering need-based state grants, merit scholarships, and state priority FAFSA deadlines.`,
      department: s.agencyName,
      geography: {
        country: "US",
        scope: "state",
        states: [s.state],
        level: "state",
      },
      audienceTypes: ["student", "family", "individual"],
      assistanceType: "grant",
      benefitAmount: {
        displayText: `State College Grants & Scholarships (${s.state})`,
        kind: "variable",
      },
      dates: { isOngoing: true, renewalPeriod: "annual_priority_deadline" },
      status: "ongoing",
      officialApplicationUrl: s.portalUrl,
      officialSourceUrl: s.portalUrl,
      categorySpecificData: {
        subsection: "student_grants_pell_federal_aid",
        educationFundingType: "need_based_grant",
        academicLevelsEligible: [
          "high_school_senior",
          "associate_community_college",
          "undergraduate_bachelors",
        ],
        financialAidTerms: { fafsaRequired: true, serviceCommitmentRequired: false },
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    });
  }

  for (const p of STATE_FREE_COLLEGE_PROMISES) {
    allCandidates.push({
      canonicalKey: `cat07:state:${p.state}:free-college-promise`,
      slug: `${p.state.toLowerCase()}-free-college-promise-${p.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 44)}`,
      sourceKey: SOURCE_KEY,
      externalId: `${p.state}-promise`,
      fieldOwnership: "curated",
      primaryCategory: "07",
      subsection: "tuition_assistance_free_education",
      tags: ["free-college", "promise", `state-${p.state.toLowerCase()}`],
      entityType: "programme",
      sourceClassification: "government",
      title: p.title,
      summary: p.summary,
      department: p.agency,
      geography: {
        country: "US",
        scope: "state",
        states: [p.state],
        level: "state",
      },
      audienceTypes: ["student", "family", "individual"],
      assistanceType: "grant",
      benefitAmount: {
        displayText: p.benefitText,
        maxAmount: p.maxUsd ?? null,
        kind: p.maxUsd ? "fixed_or_cap" : "percentage",
      },
      dates: { isOngoing: true, renewalPeriod: "annual" },
      status: "open",
      officialApplicationUrl: p.portalUrl,
      officialSourceUrl: p.portalUrl,
      categorySpecificData: {
        subsection: "tuition_assistance_free_education",
        educationFundingType:
          p.stackingRule === "first_dollar"
            ? "free_tuition_first_dollar"
            : "free_tuition_promise_last_dollar",
        academicLevelsEligible: [
          "high_school_senior",
          "associate_community_college",
          "undergraduate_bachelors",
        ],
        financialAidTerms: {
          fafsaRequired: true,
          dollarStackingRule: p.stackingRule,
          serviceCommitmentRequired: false,
        },
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    });
  }

  const deadKeys = new Set<string>();
  if (dryRun) {
    const CHUNK = 10;
    for (let i = 0; i < allCandidates.length; i += CHUNK) {
      const slice = allCandidates.slice(i, i + CHUNK);
      const checks = await Promise.all(
        slice.map((cand) => checkUrlReachable(cand.officialSourceUrl, 6000))
      );
      slice.forEach((cand, idx) => {
        if (checks[idx].outcome === "dead_404") {
          deadKeys.add(cand.externalId);
          errors.push({
            externalId: cand.externalId,
            fieldPath: "officialSourceUrl",
            reason: `Dead URL (${checks[idx].httpStatus}): ${cand.officialSourceUrl}`,
          });
        }
      });
    }
  }

  for (const cand of allCandidates) {
    if (deadKeys.has(cand.externalId)) continue;

    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId: cand.externalId,
      payload: cand,
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });
    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const res = await upsertCanonicalOpportunity(cand, dryRun);
    if (res.action === "quarantined") errors.push(...res.errors);
    else if (res.action === "inserted") insertedCount += 1;
    else updatedCount += 1;
  }

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status: "completed",
    fetchedCount: allCandidates.length,
    unchangedSkipped,
    insertedCount,
    updatedCount,
    needsReviewCount: 0,
    quarantinedCount: errors.length,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
