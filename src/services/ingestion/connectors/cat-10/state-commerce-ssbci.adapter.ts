import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import { checkUrlReachable } from "@/services/ingestion/lib/upsert-provider";
import type {
  CanonicalListingInput,
  QuarantineError,
  SyncSourceResult,
} from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "state_business_cat10";

interface StateBusinessSeed {
  state: string;
  stateName: string;
  agencyName: string;
  portalUrl: string;
}

const STATE_BUSINESS_PORTALS: StateBusinessSeed[] = [
  { state: "AL", stateName: "Alabama", agencyName: "Alabama Dept. of Commerce & Innovate Alabama", portalUrl: "https://www.madeinalabama.com/" },
  { state: "AK", stateName: "Alaska", agencyName: "Alaska DCCED Division of Economic Development", portalUrl: "https://www.commerce.alaska.gov/" },
  { state: "AZ", stateName: "Arizona", agencyName: "Arizona Commerce Authority & SBDC Network", portalUrl: "https://www.azcommerce.com/" },
  { state: "AR", stateName: "Arkansas", agencyName: "Arkansas Economic Development Commission", portalUrl: "https://www.arkansasedc.com/" },
  { state: "CA", stateName: "California", agencyName: "CalOSBA (CA Office of the Small Business Advocate)", portalUrl: "https://calosba.ca.gov/" },
  { state: "CO", stateName: "Colorado", agencyName: "Colorado OEDIT Small Business Grants & SSBCI", portalUrl: "https://oedit.colorado.gov/" },
  { state: "CT", stateName: "Connecticut", agencyName: "Connecticut DECD Business Financing & Innovation", portalUrl: "https://portal.ct.gov/decd" },
  { state: "DE", stateName: "Delaware", agencyName: "Delaware Division of Small Business (EDGE Grants)", portalUrl: "https://business.delaware.gov/" },
  { state: "DC", stateName: "District of Columbia", agencyName: "DC DSLBD Small Business Grants & DSLBD", portalUrl: "https://dslbd.dc.gov/" },
  { state: "FL", stateName: "Florida", agencyName: "FloridaCommerce SSBCI & Small Business Grants", portalUrl: "https://www.floridajobs.org/" },
  { state: "GA", stateName: "Georgia", agencyName: "Georgia Dept. of Economic Development & SSBCI", portalUrl: "https://www.georgia.org/" },
  { state: "HI", stateName: "Hawaii", agencyName: "Hawaii DBEDT & HI-STEP / HTDC Innovation Grants", portalUrl: "https://dbedt.hawaii.gov/" },
  { state: "ID", stateName: "Idaho", agencyName: "Idaho Dept. of Commerce Business Financing", portalUrl: "https://commerce.idaho.gov/" },
  { state: "IL", stateName: "Illinois", agencyName: "Illinois DCEO Small Business Grants & Advantage IL", portalUrl: "https://dceo.illinois.gov/" },
  { state: "IN", stateName: "Indiana", agencyName: "Indiana Economic Development Corp (IEDC & Elevate)", portalUrl: "https://www.iedc.in.gov/" },
  { state: "IA", stateName: "Iowa", agencyName: "Iowa Economic Development Authority (IEDA)", portalUrl: "https://www.iowaeda.com/" },
  { state: "KS", stateName: "Kansas", agencyName: "Kansas Dept. of Commerce Business Incentives", portalUrl: "https://www.kansascommerce.gov/" },
  { state: "KY", stateName: "Kentucky", agencyName: "Kentucky Cabinet for Economic Development (KY SBIR Match)", portalUrl: "https://ced.ky.gov/" },
  { state: "LA", stateName: "Louisiana", agencyName: "Louisiana Economic Development (LED) Small Business", portalUrl: "https://www.opportunitylouisiana.gov/" },
  { state: "ME", stateName: "Maine", agencyName: "Maine DECD & MTI Innovation Grants", portalUrl: "https://www.maine.gov/decd/" },
  { state: "MD", stateName: "Maryland", agencyName: "Maryland Dept. of Commerce Small Business Capital", portalUrl: "https://commerce.maryland.gov/" },
  { state: "MA", stateName: "Massachusetts", agencyName: "MassDevelopment & MOBD Business Grants", portalUrl: "https://www.mass.gov/orgs/massachusetts-office-of-business-development" },
  { state: "MI", stateName: "Michigan", agencyName: "Michigan Economic Development Corp (MEDC)", portalUrl: "https://www.michiganbusiness.org/" },
  { state: "MN", stateName: "Minnesota", agencyName: "Minnesota DEED Launch MN & Small Business Grants", portalUrl: "https://mn.gov/deed/" },
  { state: "MS", stateName: "Mississippi", agencyName: "Mississippi Development Authority (MDA)", portalUrl: "https://mississippi.org/" },
  { state: "MO", stateName: "Missouri", agencyName: "Missouri Dept. of Economic Development & MTC", portalUrl: "https://ded.mo.gov/" },
  { state: "MT", stateName: "Montana", agencyName: "Montana Dept. of Commerce Big Sky Trust & SSBCI", portalUrl: "https://commerce.mt.gov/" },
  { state: "NE", stateName: "Nebraska", agencyName: "Nebraska Dept. of Economic Development (DED)", portalUrl: "https://opportunity.nebraska.gov/" },
  { state: "NV", stateName: "Nevada", agencyName: "Nevada Governor's Office of Economic Development", portalUrl: "https://goed.nv.gov/" },
  { state: "NH", stateName: "New Hampshire", agencyName: "NH Dept. of Business and Economic Affairs", portalUrl: "https://www.nheconomy.com/" },
  { state: "NJ", stateName: "New Jersey", agencyName: "New Jersey Economic Development Authority (NJEDA)", portalUrl: "https://www.njeda.gov/" },
  { state: "NM", stateName: "New Mexico", agencyName: "NM Economic Development Dept. (LEDA & JTIP)", portalUrl: "https://edd.newmexico.gov/" },
  { state: "NY", stateName: "New York", agencyName: "Empire State Development (ESD) & NY SSBCI", portalUrl: "https://esd.ny.gov/" },
  { state: "NC", stateName: "North Carolina", agencyName: "NC Dept. of Commerce & One NC SBIR Match", portalUrl: "https://www.commerce.nc.gov/" },
  { state: "ND", stateName: "North Dakota", agencyName: "North Dakota Dept. of Commerce & BND", portalUrl: "https://www.commerce.nd.gov/" },
  { state: "OH", stateName: "Ohio", agencyName: "Ohio Dept. of Development & Third Frontier", portalUrl: "https://development.ohio.gov/" },
  { state: "OK", stateName: "Oklahoma", agencyName: "Oklahoma Dept. of Commerce & OCAST", portalUrl: "https://www.okcommerce.gov/" },
  { state: "OR", stateName: "Oregon", agencyName: "Business Oregon (OBDD) SSBCI & Grants", portalUrl: "https://www.oregon.gov/biz/" },
  { state: "PA", stateName: "Pennsylvania", agencyName: "PA DCED (PIDA, KIZ Tax Credits & SSBCI)", portalUrl: "https://dced.pa.gov/" },
  { state: "RI", stateName: "Rhode Island", agencyName: "Rhode Island Commerce & Wavemaker / Innovation Grants", portalUrl: "https://commerceri.com/" },
  { state: "SC", stateName: "South Carolina", agencyName: "SC Dept. of Commerce Small Business Resources", portalUrl: "https://www.sccommerce.com/" },
  { state: "SD", stateName: "South Dakota", agencyName: "South Dakota Governor's Office of Economic Dev", portalUrl: "https://sdgoed.com/" },
  { state: "TN", stateName: "Tennessee", agencyName: "TN Dept. of Economic & Community Development", portalUrl: "https://tnecd.com/" },
  { state: "TX", stateName: "Texas", agencyName: "Texas Economic Development (Governor's Small Business)", portalUrl: "https://gov.texas.gov/business" },
  { state: "UT", stateName: "Utah", agencyName: "Utah GOEO Small Business & SSBCI Financing", portalUrl: "https://business.utah.gov/" },
  { state: "VT", stateName: "Vermont", agencyName: "Vermont ACCD Dept. of Economic Development", portalUrl: "https://accd.vermont.gov/" },
  { state: "VA", stateName: "Virginia", agencyName: "Virginia SBSD & VEDP Small Business Grants", portalUrl: "https://www.sbsd.virginia.gov/" },
  { state: "WA", stateName: "Washington", agencyName: "Washington Dept. of Commerce Small Business Grants", portalUrl: "https://www.commerce.wa.gov/" },
  { state: "WV", stateName: "West Virginia", agencyName: "WV Dept. of Economic Development", portalUrl: "https://westvirginia.gov/" },
  { state: "WI", stateName: "Wisconsin", agencyName: "Wisconsin Economic Development Corp (WEDC)", portalUrl: "https://wedc.org/" },
  { state: "WY", stateName: "Wyoming", agencyName: "Wyoming Business Council Grants & Kickstart", portalUrl: "https://wyomingbusiness.org/" },
];

export async function syncStateBusinessCat10(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let fetchedCount = 0;
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  for (const s of STATE_BUSINESS_PORTALS) {
    fetchedCount += 1;
    const externalId = `cat10-state-biz-${s.state.toLowerCase()}`;
    const candidate: CanonicalListingInput = {
      canonicalKey: `cat10:state:${s.state.toLowerCase()}:business-portal`,
      slug: `${s.stateName.toLowerCase().replace(/\s+/g, "-")}-small-business-grants-and-ssbci`,
      sourceKey: SOURCE_KEY,
      externalId,
      fieldOwnership: "curated",
      primaryCategory: "10",
      subsection: "small_business_startup_grants",
      tags: ["state-commerce", "ssbci", "step-export", `state-${s.state.toLowerCase()}`],
      entityType: "programme",
      sourceClassification: "government",
      title: `${s.stateName} Small Business Grants, SSBCI & Tax Incentives (${s.state})`,
      summary: `Official ${s.stateName} Commerce / Economic Development hub (${s.agencyName}) covering state startup/export (STEP) grants, SSBCI loan support, SBIR match funds, and enterprise tax credits.`,
      department: s.agencyName,
      geography: { country: "US", scope: "state", states: [s.state], level: "state" },
      audienceTypes: ["business"],
      assistanceType: "grant",
      isLoanNotGrant: false,
      eligibility: {
        summary: `Available to eligible ${s.stateName}-registered small businesses, manufacturers, exporters, and startups meeting individual grant or SSBCI lender requirements.`,
      },
      dates: { isOngoing: true },
      status: "open",
      officialApplicationUrl: s.portalUrl,
      officialSourceUrl: s.portalUrl,
      keyFacts: [
        { label: "Jurisdiction", value: `${s.stateName} (${s.state})`, tone: "highlight" },
        { label: "Programs", value: "State Grants, STEP & SSBCI", tone: "neutral" },
      ],
      categorySpecificData: {
        subsection: "small_business_startup_grants",
        stateCode: s.state,
        fundingInstrument: "grant",
        eligibleBusinessTypes: ["small_business_sba_size", "startup_pre_revenue", "exporter"],
        capitalTerms: { repaymentRequired: false },
        compliancePrerequisites: { requiresSamUei: false },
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
        reason: `State commerce portal URL returned 404/410: ${s.portalUrl}`,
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
