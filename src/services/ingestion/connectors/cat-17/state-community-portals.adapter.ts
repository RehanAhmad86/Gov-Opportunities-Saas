import { STATE_COMMUNITY_PORTALS } from "@/config/geography/state-community-portals";
import { buildShortSummary, toSlug } from "@/lib/validation/sanitize-html";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import type {
  CanonicalListingInput,
  QuarantineError,
  SyncSourceResult,
} from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "state_community_cat17";

export async function syncStateCommunityCat17(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  for (const st of STATE_COMMUNITY_PORTALS) {
    const externalId = `cat17-state-comm-${st.state.toLowerCase()}`;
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

    const title = `${st.stateName} Emergency Mgmt, Unclaimed Property (NAUPA) & Library Perks`.slice(
      0,
      240
    );

    const candidate: CanonicalListingInput = {
      canonicalKey: `cat17:state-community:${st.state}`,
      slug: toSlug(`${st.stateName}-emergency-unclaimed-property-community-services`),
      sourceKey: SOURCE_KEY,
      externalId,
      fieldOwnership: "curated",
      primaryCategory: "17",
      subsection: "special_state_city_initiative",
      tags: [
        "state-oem-disaster",
        "naupa-unclaimed-property",
        "library-passes",
        `state-${st.state.toLowerCase()}`,
      ],
      entityType: "programme",
      sourceClassification: "government",
      title,
      summary: buildShortSummary(
        `${st.oemName} disaster hub, $0 official ${st.stateName} unclaimed property lookup, and ${st.libraryPassNote}.`
      ),
      description: [
        `Emergency Management Agency: ${st.oemName} (${st.oemPhone}).`,
        `State Unclaimed Property: Free official claims via ${st.unclaimedUrl}.`,
        `Public Library Community Passes: ${st.libraryPassNote}.`,
        st.specialInitiativeNote ? `Special Initiative: ${st.specialInitiativeNote}.` : null,
      ]
        .filter(Boolean)
        .join(" "),
      department: `${st.oemName} & ${st.stateName} Treasury`,
      geography: {
        country: "US",
        scope: "state",
        states: [st.state],
        level: "state",
      },
      audienceTypes: ["individual", "family", "homeowner"],
      assistanceType: "free_service",
      isLoanNotGrant: false,
      benefitAmount: {
        displayText: "OEM Disaster Recovery + $0 Unclaimed Property + Library Passes",
        minAmount: null,
        maxAmount: null,
        kind: "in_kind_service",
      },
      eligibility: {
        summary: `Available to ${st.stateName} residents, homeowners/renters, heirs, and library cardholders at $0 official portal fee.`,
      },
      dates: {
        isOngoing: true,
        renewalPeriod: "Continuous State & Municipal Operations",
      },
      status: "open",
      officialApplicationUrl: st.unclaimedUrl,
      officialSourceUrl: st.oemUrl,
      keyFacts: [
        { label: "State OEM Phone", value: st.oemPhone, tone: "highlight" },
        { label: "Unclaimed Lookup", value: "$0 Official Portal (No Finder Fees)" },
      ],
      categorySpecificData: {
        subType: "special_state_city_initiative",
        sourceClassification: "Official Government",
        isLoanNotGrant: false,
        localDeliveryChannel: "NAUPA_State_Unclaimed_Property",
        noFeeWarning: "Free state unclaimed property lookup—never pay third-party finders",
      },
      mapperVersion: MAPPER_VERSION,
      fplReferenceYear: 2026,
      lastVerifiedAt: new Date(),
    };

    const up = await upsertCanonicalOpportunity(candidate, dryRun);
    if (up.action === "quarantined") {
      errors.push(...up.errors);
    } else if (up.action === "inserted") {
      insertedCount += 1;
    } else {
      updatedCount += 1;
    }
  }

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status: errors.length > 0 && insertedCount + updatedCount === 0 && unchangedSkipped === 0 ? "failed" : "completed",
    fetchedCount: STATE_COMMUNITY_PORTALS.length,
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
