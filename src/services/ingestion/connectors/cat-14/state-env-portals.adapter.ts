import { STATE_ENV_PORTALS } from "@/config/geography/state-env-portals";
import { toSlug } from "@/lib/validation/sanitize-html";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import type {
  CanonicalListingInput,
  QuarantineError,
  SyncSourceResult,
} from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "state_env_cat14";

export async function syncStateEnvCat14(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  for (const st of STATE_ENV_PORTALS) {
    const externalId = `state-env-${st.state.toLowerCase()}`;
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
      canonicalKey: `cat14:state-env:${st.state}`,
      slug: `${toSlug(st.stateName)}-environmental-water-and-sustainability-grants-${st.state.toLowerCase()}`,
      sourceKey: SOURCE_KEY,
      externalId,
      fieldOwnership: "curated",
      primaryCategory: "14",
      subsection: st.hasStateGreenBank
        ? "renewable_energy_climate_funding"
        : "environmental_grants_epa",
      tags: [
        "state-env",
        "cwsrf-dwsrf",
        "watersense",
        ...(st.hasStateGreenBank ? ["green-bank"] : []),
        st.state.toLowerCase(),
      ],
      entityType: "programme",
      sourceClassification: "government",
      title: `${st.stateName} Environmental Grants, CWSRF/DWSRF & Water Efficiency (${st.state})`,
      summary: `${st.agencyName} administers Clean & Drinking Water SRF financing (ALNs 66.458 / 66.468), state brownfields cleanup, recycling grants${st.hasStateGreenBank ? ", and State Green Bank commercial clean-energy financing" : ""}.`,
      description: `${st.agencyName} oversees ${st.stateName}'s Clean Water & Drinking Water State Revolving Funds (66.458/66.468), local municipal water-conservation & turf rebates indexed in EPA WaterSense, state brownfields grants, and circular-economy recycling funding.`,
      department: st.agencyName,
      geography: { country: "US", scope: "state", states: [st.state], level: "state" },
      audienceTypes: ["nonprofit", "business", "homeowner"],
      assistanceType: "grant",
      isLoanNotGrant: false,
      benefitAmount: {
        displayText: st.hasStateGreenBank
          ? "State Env Grants + Green Bank + Local WaterSense Rebates"
          : "State SRF Water Grants + Local WaterSense Rebates",
        kind: "variable",
      },
      eligibility: {
        summary: `Municipalities, public water districts, environmental nonprofits, businesses, and households in ${st.stateName}.`,
      },
      dates: { isOngoing: true, renewalPeriod: "annual_state_iup_cycle" },
      status: "open",
      officialApplicationUrl: st.envPortalUrl,
      officialSourceUrl: st.envPortalUrl,
      keyFacts: [
        { label: "ALNs", value: "66.458 · 66.468 · 66.818", tone: "neutral" },
        {
          label: "State Green Bank",
          value: st.hasStateGreenBank ? "Active in State" : "SRF & State Grants",
          tone: "highlight",
        },
        { label: "Phone", value: st.phone, tone: "neutral" },
      ],
      categorySpecificData: {
        subsection: st.hasStateGreenBank
          ? "renewable_energy_climate_funding"
          : "environmental_grants_epa",
        environmentalDomain: [
          "water_conservation_turf_rebate",
          "brownfields_remediation",
          ...(st.hasStateGreenBank ? ["industrial_or_utility_clean_energy"] : []),
        ],
        aln: "66.458",
        hasStateGreenBank: st.hasStateGreenBank,
        eligibleApplicants: [
          "municipality_or_water_district",
          "commercial_or_green_business",
          "nonprofit_or_watershed_group",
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
    fetchedCount: STATE_ENV_PORTALS.length,
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors: errors.slice(0, 20),
    durationMs: Date.now() - startedAt,
  };
}
