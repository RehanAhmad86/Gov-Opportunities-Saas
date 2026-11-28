import { STATE_AG_PORTALS } from "@/config/geography/state-ag-portals";
import { toSlug } from "@/lib/validation/sanitize-html";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import type {
  CanonicalListingInput,
  QuarantineError,
  SyncSourceResult,
} from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "state_ag_cat13";

export async function syncStateAgCat13(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  for (const st of STATE_AG_PORTALS) {
    const externalId = `state-ag-${st.state.toLowerCase()}`;
    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId,
      payload: st,
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const candidate: CanonicalListingInput = {
      canonicalKey: `cat13:state-ag:${st.state}`,
      slug: `${toSlug(st.stateName)}-department-of-agriculture-farm-grants-${st.state.toLowerCase()}`,
      sourceKey: SOURCE_KEY,
      externalId,
      fieldOwnership: "curated",
      primaryCategory: "13",
      subsection: "farm_grants_equipment",
      tags: ["state-dept-ag", "scbgp", "nasda", st.state.toLowerCase()],
      entityType: "programme",
      sourceClassification: "government",
      title: `${st.stateName} Farm Grants & Specialty Crop Block Grants (${st.state})`,
      summary: `State agricultural grants, USDA Specialty Crop Block Grant (SCBGP) subgrants, Organic Cost-Share, and soil conservation programs via ${st.agencyName}. Regional SARE: ${st.sareRegion}.`,
      description: `${st.agencyName} administers ${st.stateName} state Specialty Crop Block Grant (ALN 10.170) competitions, state beginning-farmer & meat/value-added processing equipment grants, and links directly to county Soil & Water Conservation Districts and ${st.sareRegion} SARE grants.`,
      department: st.agencyName,
      geography: { country: "US", scope: "state", states: [st.state], level: "state" },
      audienceTypes: ["farmer", "business"],
      assistanceType: "grant",
      isLoanNotGrant: false,
      benefitAmount: {
        displayText: "State SCBGP Subgrants & Ag Cost-Share ($5k – $250k+)",
        minAmount: 5000,
        maxAmount: 250000,
        kind: "fixed_or_cap",
      },
      eligibility: {
        summary: `Producers, agricultural cooperatives, and specialty crop growers operating in ${st.stateName}.`,
      },
      dates: { isOngoing: true, renewalPeriod: "annual_state_cycle" },
      status: "open",
      officialApplicationUrl: st.agPortalUrl,
      officialSourceUrl: st.agPortalUrl,
      keyFacts: [
        { label: "ALN", value: "10.170 (SCBGP)", tone: "highlight" },
        { label: "SARE Region", value: st.sareRegion, tone: "neutral" },
        { label: "State Ag Phone", value: st.phone, tone: "neutral" },
      ],
      categorySpecificData: {
        subsection: "farm_grants_equipment",
        fundingInstrument: "grant",
        aln: "10.170",
        farmProgramRequirements: { repaymentRequired: false },
        eligibleProducerTypes: [
          "beginning_farmer_under_10_yrs",
          "specialty_crop_or_organic",
          "small_or_urban_farm",
        ],
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    };

    const resUpsert = await upsertCanonicalOpportunity(candidate, dryRun);
    if (resUpsert.action === "quarantined") errors.push(...resUpsert.errors);
    else if (resUpsert.action === "inserted") insertedCount += 1;
    else updatedCount += 1;
  }

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status: errors.length > 0 && insertedCount + updatedCount === 0 ? "failed" : "completed",
    fetchedCount: STATE_AG_PORTALS.length,
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors: errors.slice(0, 20),
    durationMs: Date.now() - startedAt,
  };
}
