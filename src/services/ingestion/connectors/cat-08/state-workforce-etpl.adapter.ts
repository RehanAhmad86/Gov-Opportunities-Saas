import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import { checkUrlReachable } from "@/services/ingestion/lib/upsert-provider";
import type {
  CanonicalListingInput,
  QuarantineError,
  SyncSourceResult,
} from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "state_workforce_cat08";

interface StateWorkforceSeed {
  state: string;
  stateName: string;
  agencyName: string;
  portalUrl: string;
}

const STATE_WORKFORCE_PORTALS: StateWorkforceSeed[] = [
  { state: "AL", stateName: "Alabama", agencyName: "AlabamaWorks & WIOA ETPL Portal", portalUrl: "https://alabamaworks.alabama.gov/" },
  { state: "AK", stateName: "Alaska", agencyName: "Alaska Dept. of Labor & Workforce Development Job Centers", portalUrl: "https://labor.alaska.gov/" },
  { state: "AZ", stateName: "Arizona", agencyName: "ARIZONA@WORK & Eligible Training Provider List", portalUrl: "https://arizonaatwork.com/" },
  { state: "AR", stateName: "Arkansas", agencyName: "Arkansas Workforce Centers & Consumer Report System", portalUrl: "https://www.dws.arkansas.gov/" },
  { state: "CA", stateName: "California", agencyName: "California EDD CalJOBS & Eligible Training Provider List", portalUrl: "https://edd.ca.gov/" },
  { state: "CO", stateName: "Colorado", agencyName: "Colorado Workforce Centers (Connecting Colorado)", portalUrl: "https://cdle.colorado.gov/" },
  { state: "CT", stateName: "Connecticut", agencyName: "CT Dept. of Labor American Job Centers & CTHires", portalUrl: "https://portal.ct.gov/dol" },
  { state: "DE", stateName: "Delaware", agencyName: "Delaware Dept. of Labor JobLink & Forward Delaware", portalUrl: "https://labor.delaware.gov/" },
  { state: "DC", stateName: "District of Columbia", agencyName: "DC DOES American Job Centers & Career Connections", portalUrl: "https://does.dc.gov/" },
  { state: "FL", stateName: "Florida", agencyName: "CareerSource Florida & Local Workforce Training", portalUrl: "https://careersourceflorida.com/" },
  { state: "GA", stateName: "Georgia", agencyName: "WorkSource Georgia & Technical College System WIOA", portalUrl: "https://www.tcsg.edu/worksource/" },
  { state: "HI", stateName: "Hawaii", agencyName: "Hawaii American Job Center & HireNet", portalUrl: "https://labor.hawaii.gov/" },
  { state: "ID", stateName: "Idaho", agencyName: "Idaho Dept. of Labor & Idaho LAUNCH Workforce Grants", portalUrl: "https://www.labor.idaho.gov/" },
  { state: "IL", stateName: "Illinois", agencyName: "Illinois workNet WIOA Training & Career Centers", portalUrl: "https://www.illinoisworknet.com/" },
  { state: "IN", stateName: "Indiana", agencyName: "Indiana Next Level Jobs & WorkOne Centers", portalUrl: "https://www.in.gov/dwd/" },
  { state: "IA", stateName: "Iowa", agencyName: "IowaWORKS Workforce Centers & Last-Dollar Scholars", portalUrl: "https://workforce.iowa.gov/" },
  { state: "KS", stateName: "Kansas", agencyName: "KANSASWORKS & WIOA Eligible Training Providers", portalUrl: "https://www.kansasworks.com/" },
  { state: "KY", stateName: "Kentucky", agencyName: "Kentucky Career Center & Work Ready Skills Training", portalUrl: "https://kcc.ky.gov/" },
  { state: "LA", stateName: "Louisiana", agencyName: "Louisiana Workforce Commission (HiRE & MJ Foster)", portalUrl: "https://www.laworks.net/" },
  { state: "ME", stateName: "Maine", agencyName: "Maine CareerCenters & CSSP Tuition Training", portalUrl: "https://www.mainecareercenter.gov/" },
  { state: "MD", stateName: "Maryland", agencyName: "Maryland Workforce Exchange (MWE) & EARN MD", portalUrl: "https://labor.maryland.gov/" },
  { state: "MA", stateName: "Massachusetts", agencyName: "MassHire Career Centers & Workforce Training Express", portalUrl: "https://www.mass.gov/orgs/masshire-department-of-career-services" },
  { state: "MI", stateName: "Michigan", agencyName: "Michigan Works! Career Centers & Going PRO", portalUrl: "https://www.michigan.gov/leo" },
  { state: "MN", stateName: "Minnesota", agencyName: "CareerForce Minnesota & Dual Training Grants", portalUrl: "https://www.careerforcemn.com/" },
  { state: "MS", stateName: "Mississippi", agencyName: "WIN Job Centers & AccelerateMS Workforce Training", portalUrl: "https://mdes.ms.gov/" },
  { state: "MO", stateName: "Missouri", agencyName: "Missouri Job Centers & MoJobs ETPL Training", portalUrl: "https://jobs.mo.gov/" },
  { state: "MT", stateName: "Montana", agencyName: "Montana Job Service & Registered Apprenticeship", portalUrl: "https://wsd.dli.mt.gov/" },
  { state: "NE", stateName: "Nebraska", agencyName: "NEworks American Job Centers & WIOA ITAs", portalUrl: "https://dol.nebraska.gov/" },
  { state: "NV", stateName: "Nevada", agencyName: "EmployNV Career Hubs & DETR Workforce Training", portalUrl: "https://detr.nv.gov/" },
  { state: "NH", stateName: "New Hampshire", agencyName: "NH Works Job Centers & WorkInvestNH", portalUrl: "https://www.nhes.nh.gov/" },
  { state: "NJ", stateName: "New Jersey", agencyName: "NJ Career Connections & Eligible Training Provider List", portalUrl: "https://www.nj.gov/labor/" },
  { state: "NM", stateName: "New Mexico", agencyName: "New Mexico Workforce Connection & DWS Training", portalUrl: "https://www.dws.state.nm.us/" },
  { state: "NY", stateName: "New York", agencyName: "NY Dept. of Labor Career Centers & ETPL Training", portalUrl: "https://dol.ny.gov/" },
  { state: "NC", stateName: "North Carolina", agencyName: "NCWorks Career Centers & Finish First Credentials", portalUrl: "https://www.ncworks.gov/" },
  { state: "ND", stateName: "North Dakota", agencyName: "Job Service North Dakota Training & Apprenticeships", portalUrl: "https://www.jobsnd.com/" },
  { state: "OH", stateName: "Ohio", agencyName: "OhioMeansJobs & TechCred Workforce Credentials", portalUrl: "https://jfs.ohio.gov/" },
  { state: "OK", stateName: "Oklahoma", agencyName: "OKJobMatch Workforce Centers & CareerTech Training", portalUrl: "https://oklahoma.gov/oesc.html" },
  { state: "OR", stateName: "Oregon", agencyName: "WorkSource Oregon & Future Ready Oregon Grants", portalUrl: "https://www.oregon.gov/employ/" },
  { state: "PA", stateName: "Pennsylvania", agencyName: "PA CareerLink & Industry Partnership Training", portalUrl: "https://www.pa.gov/agencies/dli" },
  { state: "RI", stateName: "Rhode Island", agencyName: "Back to Work RI / Real Jobs RI & netWORKri", portalUrl: "https://dlt.ri.gov/" },
  { state: "SC", stateName: "South Carolina", agencyName: "SC Works Career Centers & ReadySC Training", portalUrl: "https://dew.sc.gov/" },
  { state: "SD", stateName: "South Dakota", agencyName: "SD Dept. of Labor & UpSkill Workforce Training", portalUrl: "https://dlr.sd.gov/" },
  { state: "TN", stateName: "Tennessee", agencyName: "American Job Centers Tennessee & TCAT Training", portalUrl: "https://www.tn.gov/workforce.html" },
  { state: "TX", stateName: "Texas", agencyName: "WorkInTexas & Texas Workforce Commission ETPL", portalUrl: "https://www.twc.texas.gov/" },
  { state: "UT", stateName: "Utah", agencyName: "Utah Workforce Services & Talent Ready Utah", portalUrl: "https://jobs.utah.gov/" },
  { state: "VT", stateName: "Vermont", agencyName: "Vermont Dept. of Labor Career Resource Centers", portalUrl: "https://labor.vermont.gov/" },
  { state: "VA", stateName: "Virginia", agencyName: "Virginia Workforce Connection & G3 / FastForward", portalUrl: "https://www.virginiaworks.gov/" },
  { state: "WA", stateName: "Washington", agencyName: "WorkSourceWA & Career Bridge Training Directory", portalUrl: "https://esd.wa.gov/" },
  { state: "WV", stateName: "West Virginia", agencyName: "WorkForce West Virginia & Governor's Guaranteed Workforce", portalUrl: "https://workforcewv.org/" },
  { state: "WI", stateName: "Wisconsin", agencyName: "Job Center of Wisconsin & Wisconsin Fast Forward", portalUrl: "https://dwd.wisconsin.gov/" },
  { state: "WY", stateName: "Wyoming", agencyName: "Wyoming Workforce Services & DWS Training Grants", portalUrl: "https://dws.wyo.gov/" },
];

interface FlagshipGrantSeed {
  state: string;
  stateName: string;
  title: string;
  agency: string;
  summary: string;
  benefitText: string;
  sector: string;
  portalUrl: string;
}

const FLAGSHIP_STATE_WORKFORCE_GRANTS: FlagshipGrantSeed[] = [
  {
    state: "VA",
    stateName: "Virginia",
    title: "Virginia G3 & FastForward Workforce Credential Grants",
    agency: "Virginia Community College System (VCCS)",
    summary:
      "Covers 100% of tuition and fees via FastForward (two-thirds tuition upfront + final third covered by need aid/G3) for high-demand healthcare, IT, welding, CDL, and public safety credentials.",
    benefitText: "Up to 100% Tuition Coverage (Two-Thirds to Full Grant)",
    sector: "multi_sector_in_demand",
    portalUrl: "https://fastforwardva.org/",
  },
  {
    state: "OH",
    stateName: "Ohio",
    title: "Ohio TechCred Employer-Sponsored Credential Reimbursement",
    agency: "Ohio Department of Development / Governor's Office of Workforce Transformation",
    summary:
      "Reimburses up to $2,000 per industry-recognized technology credential ($30,000 per employer per funding round) across cybersecurity, cloud, robotics, PLC, and CNC.",
    benefitText: "Up to $2,000 per Tech Credential Earned",
    sector: "it_cybersecurity",
    portalUrl: "https://techcred.ohio.gov/",
  },
  {
    state: "CA",
    stateName: "California",
    title: "California Employment Training Panel (ETP) Skills Funding",
    agency: "California Employment Training Panel",
    summary:
      "Performance-based state training funds upgrading workers' skills in aerospace, biotech, clean technology, logistics, nursing, and apprenticeship programs across California.",
    benefitText: "Employer-Sponsored Funded Skills & Apprenticeship Cohorts",
    sector: "advanced_manufacturing_it",
    portalUrl: "https://etp.ca.gov/",
  },
  {
    state: "MI",
    stateName: "Michigan",
    title: "Michigan Going PRO Talent Fund & Next Level Workforce",
    agency: "Michigan Dept. of Labor & Economic Opportunity (LEO)",
    summary:
      "Competitive state awards funding short-term classroom training, on-the-job training (OJT), and DOL Registered Apprenticeships (up to $3,500 per new USDOL apprentice).",
    benefitText: "Up to $3,500 per Apprentice / $2,000 per Trainee",
    sector: "advanced_manufacturing_it",
    portalUrl: "https://www.michigan.gov/leo",
  },
  {
    state: "TX",
    stateName: "Texas",
    title: "Texas Skills Development Fund & Statewide ETPL Training",
    agency: "Texas Workforce Commission (TWC)",
    summary:
      "Customized occupational skills training partnerships between public community/technical colleges and Texas employers plus 500+ WIOA-approved ETPL campuses statewide.",
    benefitText: "Full Tuition Coverage via TWC Partner Colleges & Boards",
    sector: "multi_sector_in_demand",
    portalUrl: "https://www.twc.texas.gov/",
  },
  {
    state: "IN",
    stateName: "Indiana",
    title: "Indiana Next Level Jobs Workforce Ready Grant",
    agency: "Indiana Commission for Higher Education & DWD",
    summary:
      "Tuition-free high-value certificates at Ivy Tech and Vincennes University across Advanced Manufacturing, Building Trades, Health Sciences, IT/Business, and Logistics.",
    benefitText: "100% Tuition & Mandatory Fees Covered (Non-Degree Certificates)",
    sector: "multi_sector_in_demand",
    portalUrl: "https://www.in.gov/dwd/",
  },
  {
    state: "ID",
    stateName: "Idaho",
    title: "Idaho LAUNCH Career-Tech & In-Demand Training Grant",
    agency: "Idaho Workforce Development Council",
    summary:
      "Covers up to 80% of tuition and fees (up to $8,000 for high school graduates; up to 90% / $5,000 for adult Career-Tech courses) in in-demand trades, healthcare, and tech.",
    benefitText: "Up to $8,000 Career-Tech Tuition Grant",
    sector: "construction_trades",
    portalUrl: "https://nextsteps.idaho.gov/",
  },
];

export async function syncStateWorkforceCat08(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let fetchedCount = 0;
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  for (const s of STATE_WORKFORCE_PORTALS) {
    fetchedCount += 1;
    const externalId = `cat08-state-portal-${s.state.toLowerCase()}`;
    const candidate: CanonicalListingInput = {
      canonicalKey: `cat08:state:${s.state.toLowerCase()}:workforce-portal`,
      slug: `${s.stateName.toLowerCase().replace(/\s+/g, "-")}-wioa-etpl-workforce-portal`,
      sourceKey: SOURCE_KEY,
      externalId,
      fieldOwnership: "curated",
      primaryCategory: "08",
      subsection: "wioa_workforce_vocational_training",
      tags: ["state-etpl", "american-job-center", `state-${s.state.toLowerCase()}`],
      entityType: "programme",
      sourceClassification: "government",
      title: `${s.stateName} WIOA Training, ETPL & Career Centers (${s.state})`,
      summary: `Official ${s.stateName} workforce agency portal (${s.agencyName}) connecting residents to state Eligible Training Providers (ETPL), WIOA vouchers, and American Job Centers.`,
      department: s.agencyName,
      geography: { country: "US", scope: "state", states: [s.state], level: "state" },
      audienceTypes: ["individual", "student"],
      assistanceType: "training",
      eligibility: {
        summary: `Available to ${s.stateName} residents and job seekers eligible for WIOA Title I ITAs, Wagner-Peyser workshops, or state credential grants.`,
      },
      dates: { isOngoing: true },
      status: "open",
      officialApplicationUrl: s.portalUrl,
      officialSourceUrl: s.portalUrl,
      keyFacts: [
        { label: "Jurisdiction", value: `${s.stateName} (${s.state})`, tone: "highlight" },
        { label: "Services", value: "ETPL + WIOA ITAs + Job Centers", tone: "neutral" },
      ],
      categorySpecificData: {
        subsection: "wioa_workforce_vocational_training",
        stateCode: s.state,
        trainingFormat: "in_person_or_etpl",
        sector: "multi_sector_in_demand",
        educationRequirement: "no_degree_required",
        credentialType: "etpl_industry_credential",
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    };

    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId,
      payload: candidate,
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const check = await checkUrlReachable(s.portalUrl, 7000);
    if (check.outcome === "dead_404") {
      errors.push({
        externalId,
        fieldPath: "officialApplicationUrl",
        reason: `State workforce URL returned HTTP 404/410: ${s.portalUrl}`,
      });
      continue;
    }

    const res = await upsertCanonicalOpportunity(candidate, dryRun);
    if (res.action === "quarantined") errors.push(...res.errors);
    else if (res.action === "inserted") insertedCount += 1;
    else updatedCount += 1;
  }

  for (const g of FLAGSHIP_STATE_WORKFORCE_GRANTS) {
    fetchedCount += 1;
    const externalId = `cat08-state-grant-${g.state.toLowerCase()}`;
    const candidate: CanonicalListingInput = {
      canonicalKey: `cat08:state:${g.state.toLowerCase()}:credential-grant`,
      slug: `${g.stateName.toLowerCase().replace(/\s+/g, "-")}-state-workforce-credential-grant`,
      sourceKey: SOURCE_KEY,
      externalId,
      fieldOwnership: "curated",
      primaryCategory: "08",
      subsection: "professional_certifications",
      tags: ["state-credential-grant", "tuition-free-training", `state-${g.state.toLowerCase()}`],
      entityType: "programme",
      sourceClassification: "government",
      title: g.title,
      summary: g.summary,
      department: g.agency,
      geography: { country: "US", scope: "state", states: [g.state], level: "state" },
      audienceTypes: ["individual", "student"],
      assistanceType: "grant",
      benefitAmount: { displayText: g.benefitText, kind: "variable" },
      eligibility: {
        summary: `Open to eligible ${g.stateName} residents or employer-sponsored trainees enrolled in state-approved high-demand credentials.`,
      },
      dates: { isOngoing: true },
      status: "open",
      officialApplicationUrl: g.portalUrl,
      officialSourceUrl: g.portalUrl,
      keyFacts: [
        { label: "State Grant", value: g.stateName, tone: "highlight" },
        { label: "Benefit", value: g.benefitText, tone: "neutral" },
      ],
      categorySpecificData: {
        subsection: "professional_certifications",
        stateCode: g.state,
        trainingFormat: "certification_exam_voucher",
        sector: g.sector,
        educationRequirement: "no_degree_required",
        credentialType: "industry_recognized",
        quickEligibilityFlags: ["no_degree_required"],
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    };

    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId,
      payload: candidate,
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const check = await checkUrlReachable(g.portalUrl, 7000);
    if (check.outcome === "dead_404") {
      errors.push({
        externalId,
        fieldPath: "officialApplicationUrl",
        reason: `State grant URL returned HTTP 404/410: ${g.portalUrl}`,
      });
      continue;
    }

    const res = await upsertCanonicalOpportunity(candidate, dryRun);
    if (res.action === "quarantined") errors.push(...res.errors);
    else if (res.action === "inserted") insertedCount += 1;
    else updatedCount += 1;
  }

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status: "completed",
    fetchedCount,
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
