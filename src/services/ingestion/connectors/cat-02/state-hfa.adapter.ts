import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import { checkUrlReachable } from "@/services/ingestion/lib/upsert-provider";
import type {
  CanonicalListingInput,
  QuarantineError,
  SyncSourceResult,
} from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "state_hfa_cat02";

interface StateHfaSeed {
  state: string;
  stateName: string;
  agencyName: string;
  portalUrl: string;
}

const STATE_HFA_PORTALS: StateHfaSeed[] = [
  { state: "AL", stateName: "Alabama", agencyName: "Alabama Housing Finance Authority (AHFA)", portalUrl: "https://www.ahfa.com/" },
  { state: "AK", stateName: "Alaska", agencyName: "Alaska Housing Finance Corporation (AHFC)", portalUrl: "https://www.ahfc.us/" },
  { state: "AZ", stateName: "Arizona", agencyName: "Arizona Department of Housing (ADOH)", portalUrl: "https://housing.az.gov/" },
  { state: "AR", stateName: "Arkansas", agencyName: "Arkansas Development Finance Authority (ADFA)", portalUrl: "https://adfa.arkansas.gov/" },
  { state: "CA", stateName: "California", agencyName: "California Housing Finance Agency (CalHFA)", portalUrl: "https://www.calhfa.ca.gov/" },
  { state: "CO", stateName: "Colorado", agencyName: "Colorado Housing and Finance Authority (CHFA)", portalUrl: "https://www.chfainfo.com/" },
  { state: "CT", stateName: "Connecticut", agencyName: "Connecticut Housing Finance Authority (CHFA)", portalUrl: "https://www.chfa.org/" },
  { state: "DE", stateName: "Delaware", agencyName: "Delaware State Housing Authority (DSHA)", portalUrl: "https://www.destatehousing.com/" },
  { state: "DC", stateName: "District of Columbia", agencyName: "DC Housing Finance Agency (DCHFA)", portalUrl: "https://www.dchfa.org/" },
  { state: "FL", stateName: "Florida", agencyName: "Florida Housing Finance Corporation", portalUrl: "https://www.floridahousing.org/" },
  { state: "GA", stateName: "Georgia", agencyName: "Georgia Department of Community Affairs (Housing)", portalUrl: "https://www.dca.ga.gov/" },
  { state: "HI", stateName: "Hawaii", agencyName: "Hawaii Housing Finance & Development Corp. (HHFDC)", portalUrl: "https://dbedt.hawaii.gov/hhfdc/" },
  { state: "ID", stateName: "Idaho", agencyName: "Idaho Housing and Finance Association", portalUrl: "https://www.idahohousing.com/" },
  { state: "IL", stateName: "Illinois", agencyName: "Illinois Housing Development Authority (IHDA)", portalUrl: "https://www.ihda.org/" },
  { state: "IN", stateName: "Indiana", agencyName: "Indiana Housing & Community Development Authority (IHCDA)", portalUrl: "https://www.in.gov/ihcda/" },
  { state: "IA", stateName: "Iowa", agencyName: "Iowa Finance Authority", portalUrl: "https://www.iowafinance.com/" },
  { state: "KS", stateName: "Kansas", agencyName: "Kansas Housing Resources Corporation", portalUrl: "https://kshousingcorp.org/" },
  { state: "KY", stateName: "Kentucky", agencyName: "Kentucky Housing Corporation (KHC)", portalUrl: "https://www.kyhousing.org/" },
  { state: "LA", stateName: "Louisiana", agencyName: "Louisiana Housing Corporation (LHC)", portalUrl: "https://www.lhc.la.gov/" },
  { state: "ME", stateName: "Maine", agencyName: "MaineHousing", portalUrl: "https://www.mainehousing.org/" },
  { state: "MD", stateName: "Maryland", agencyName: "Maryland Dept. of Housing & Community Development", portalUrl: "https://dhcd.maryland.gov/" },
  { state: "MA", stateName: "Massachusetts", agencyName: "MassHousing & Exec. Office of Housing (EOHLC)", portalUrl: "https://www.masshousing.com/" },
  { state: "MI", stateName: "Michigan", agencyName: "Michigan State Housing Development Authority (MSHDA)", portalUrl: "https://www.michigan.gov/mshda" },
  { state: "MN", stateName: "Minnesota", agencyName: "Minnesota Housing Finance Agency", portalUrl: "https://www.mnhousing.gov/" },
  { state: "MS", stateName: "Mississippi", agencyName: "Mississippi Home Corporation", portalUrl: "https://www.mshomecorp.com/" },
  { state: "MO", stateName: "Missouri", agencyName: "Missouri Housing Development Commission (MHDC)", portalUrl: "https://www.mhdc.com/" },
  { state: "MT", stateName: "Montana", agencyName: "Montana Board of Housing", portalUrl: "https://housing.mt.gov/" },
  { state: "NE", stateName: "Nebraska", agencyName: "Nebraska Investment Finance Authority (NIFA)", portalUrl: "https://www.nifa.org/" },
  { state: "NV", stateName: "Nevada", agencyName: "Nevada Housing Division", portalUrl: "https://housing.nv.gov/" },
  { state: "NH", stateName: "New Hampshire", agencyName: "New Hampshire Housing", portalUrl: "https://www.nhhfa.org/" },
  { state: "NJ", stateName: "New Jersey", agencyName: "NJ Housing and Mortgage Finance Agency (NJHMFA)", portalUrl: "https://www.njhousing.gov/" },
  { state: "NM", stateName: "New Mexico", agencyName: "New Mexico Mortgage Finance Authority (MFA)", portalUrl: "https://housingnm.org/" },
  { state: "NY", stateName: "New York", agencyName: "New York State Homes & Community Renewal (HCR)", portalUrl: "https://hcr.ny.gov/" },
  { state: "NC", stateName: "North Carolina", agencyName: "North Carolina Housing Finance Agency (NCHFA)", portalUrl: "https://www.nchfa.com/" },
  { state: "ND", stateName: "North Dakota", agencyName: "North Dakota Housing Finance Agency (NDHFA)", portalUrl: "https://www.ndhfa.org/" },
  { state: "OH", stateName: "Ohio", agencyName: "Ohio Housing Finance Agency (OHFA)", portalUrl: "https://ohiohome.org/" },
  { state: "OK", stateName: "Oklahoma", agencyName: "Oklahoma Housing Finance Agency (OHFA)", portalUrl: "https://www.ohfa.org/" },
  { state: "OR", stateName: "Oregon", agencyName: "Oregon Housing and Community Services (OHCS)", portalUrl: "https://www.oregon.gov/ohcs/" },
  { state: "PA", stateName: "Pennsylvania", agencyName: "Pennsylvania Housing Finance Agency (PHFA)", portalUrl: "https://www.phfa.org/" },
  { state: "RI", stateName: "Rhode Island", agencyName: "RIHousing", portalUrl: "https://www.rihousing.com/" },
  { state: "SC", stateName: "South Carolina", agencyName: "SC State Housing Finance & Development Authority", portalUrl: "https://www.schousing.com/" },
  { state: "SD", stateName: "South Dakota", agencyName: "South Dakota Housing Development Authority (SDHDA)", portalUrl: "https://www.sdhda.org/" },
  { state: "TN", stateName: "Tennessee", agencyName: "Tennessee Housing Development Agency (THDA)", portalUrl: "https://thda.org/" },
  { state: "TX", stateName: "Texas", agencyName: "Texas Dept. of Housing & Community Affairs (TDHCA)", portalUrl: "https://www.tdhca.texas.gov/" },
  { state: "UT", stateName: "Utah", agencyName: "Utah Housing Corporation", portalUrl: "https://utahhousingcorp.org/" },
  { state: "VT", stateName: "Vermont", agencyName: "Vermont Housing Finance Agency (VHFA)", portalUrl: "https://www.vhfa.org/" },
  { state: "VA", stateName: "Virginia", agencyName: "Virginia Housing", portalUrl: "https://www.virginiahousing.com/" },
  { state: "WA", stateName: "Washington", agencyName: "Washington State Housing Finance Commission", portalUrl: "https://www.wshfc.org/" },
  { state: "WV", stateName: "West Virginia", agencyName: "West Virginia Housing Development Fund", portalUrl: "https://www.wvhdf.com/" },
  { state: "WI", stateName: "Wisconsin", agencyName: "Wisconsin Housing & Economic Development Authority (WHEDA)", portalUrl: "https://www.wheda.com/" },
  { state: "WY", stateName: "Wyoming", agencyName: "Wyoming Community Development Authority (WCDA)", portalUrl: "https://www.wyomingcda.com/" },
];

export async function syncStateHfaCat02(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  let needsReviewCount = 0;
  const errors: QuarantineError[] = [];

  const urlOutcomeMap = new Map<string, Awaited<ReturnType<typeof checkUrlReachable>>>();
  if (dryRun) {
    const CHUNK = 10;
    for (let i = 0; i < STATE_HFA_PORTALS.length; i += CHUNK) {
      const slice = STATE_HFA_PORTALS.slice(i, i + CHUNK);
      const checked = await Promise.all(
        slice.map((s) => checkUrlReachable(s.portalUrl, 6000))
      );
      slice.forEach((s, idx) => urlOutcomeMap.set(s.state, checked[idx]));
    }
  }

  for (const seed of STATE_HFA_PORTALS) {
    if (dryRun) {
      const probe = urlOutcomeMap.get(seed.state);
      if (probe && probe.outcome === "dead_404") {
        errors.push({
          externalId: `hfa-${seed.state}`,
          fieldPath: "officialApplicationUrl",
          reason: `Dead URL (${probe.httpStatus}) for ${seed.portalUrl}`,
        });
        continue;
      }
    }

    const externalId = `hfa-${seed.state}`;
    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId,
      payload: seed,
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const candidate: CanonicalListingInput = {
      canonicalKey: `cat02:state:${seed.state}:hfa`,
      slug: `${seed.state.toLowerCase()}-state-housing-finance-agency-hfa`,
      sourceKey: SOURCE_KEY,
      externalId,
      fieldOwnership: "curated",
      primaryCategory: "02",
      subsection: "first_time_homebuyer",
      tags: ["State HFA", "Down Payment Assistance", "Rental Help", seed.state],
      entityType: "programme",
      sourceClassification: "government",
      title: `${seed.stateName} Housing Finance Agency (${seed.agencyName})`,
      summary: `Official ${seed.stateName} state housing portal for first-time homebuyer down payment assistance, affordable rental directories, and state housing relief.`,
      department: seed.agencyName,
      geography: {
        country: "US",
        scope: "state",
        states: [seed.state],
        level: "state",
      },
      audienceTypes: ["homeowner", "individual", "family", "senior"],
      assistanceType: "grant",
      isLoanNotGrant: false,
      benefitAmount: {
        displayText: "State DPA Grants, Loans & Affordable Rental Directories",
        kind: "variable",
      },
      dates: { isOngoing: true },
      status: "ongoing",
      officialApplicationUrl: seed.portalUrl,
      officialSourceUrl: seed.portalUrl,
      keyFacts: [
        { label: "Jurisdiction", value: seed.stateName },
        { label: "Coverage", value: "State HFA & Rental Portals" },
      ],
      categorySpecificData: {
        housingAssistanceMode: "down_payment_grant_or_forgivable_loan",
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    };

    const res = await upsertCanonicalOpportunity(candidate, dryRun);
    if (res.action === "quarantined") {
      errors.push(...res.errors);
    } else if (res.action === "inserted") {
      insertedCount += 1;
    } else {
      updatedCount += 1;
      if (res.needsReview) needsReviewCount += 1;
    }
  }

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status: "completed",
    fetchedCount: STATE_HFA_PORTALS.length,
    unchangedSkipped,
    insertedCount,
    updatedCount,
    needsReviewCount,
    quarantinedCount: errors.length,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
