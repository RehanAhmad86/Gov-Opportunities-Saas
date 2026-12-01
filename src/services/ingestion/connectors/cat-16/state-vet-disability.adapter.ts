import { STATE_VET_DISABILITY_PORTALS } from "@/config/geography/state-vet-disability-portals";
import { buildShortSummary, toSlug } from "@/lib/validation/sanitize-html";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import type {
  CanonicalListingInput,
  QuarantineError,
  SyncSourceResult,
} from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "state_vet_cat16";

export async function syncStateVetDisabilityCat16(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  for (const st of STATE_VET_DISABILITY_PORTALS) {
    const externalId = `cat16-state-vet-dis-${st.state.toLowerCase()}`;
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

    const title = `${st.stateName} Veterans Affairs, 100% P&T Property Tax Relief, ABLE (<46) & VR`.slice(
      0,
      240
    );

    const candidate: CanonicalListingInput = {
      canonicalKey: `cat16:state-vet-dis:${st.state}`,
      slug: toSlug(`${st.stateName}-veterans-disability-property-tax-able-vr`),
      sourceKey: SOURCE_KEY,
      externalId,
      fieldOwnership: "curated",
      primaryCategory: "16",
      subsection: "veteran_business_tax_concession",
      tags: [
        "state-veteran-benefits",
        "100-pt-property-tax",
        "able-under-46",
        `state-${st.state.toLowerCase()}`,
        ...(st.stateSdiProgram ? ["state-sdi-disability"] : []),
      ],
      entityType: "programme",
      sourceClassification: "government",
      title,
      summary: buildShortSummary(
        `${st.vetPropertyTaxSummary} Education: ${st.stateVetEducationBenefit}.`
      ),
      description: [
        `State Veterans Agency: ${st.dvaName} (${st.dvaPhone}).`,
        `Disabled Veteran Property Tax Relief: ${st.vetPropertyTaxSummary}`,
        `Education / Tuition Benefit: ${st.stateVetEducationBenefit}.`,
        `§529A ABLE Account (onset <46): ${st.ableName}.`,
        st.stateSdiProgram ? `State Disability Insurance: ${st.stateSdiProgram}.` : null,
      ]
        .filter(Boolean)
        .join(" "),
      department: `${st.dvaName} & ${st.stateName} VR / ABLE`,
      geography: {
        country: "US",
        scope: "state",
        states: [st.state],
        level: "state",
      },
      audienceTypes: ["veteran", "disability", "homeowner"],
      assistanceType: "tax_credit",
      isLoanNotGrant: false,
      benefitAmount: {
        displayText: `100% P&T Tax Exemption + ${st.stateVetEducationBenefit}`.slice(0, 100),
        minAmount: null,
        maxAmount: null,
        kind: "variable",
      },
      eligibility: {
        summary: `${st.stateName} primary residents with qualifying VA service-connected disability rating (typically 100% P&T for full property exemption) or §529A disability onset before age 46.`,
        criteria: [
          `Veteran Tuition Benefit: ${st.stateVetEducationBenefit}`,
          `Vocational Rehabilitation Portal: ${st.vrUrl}`,
          `ABLE Plan (<46 Onset): ${st.ableName}`,
        ],
      },
      requiredDocuments: [
        "VA Summary of Benefits letter showing 100% Permanent & Total (P&T) or TDIU status",
        "DD Form 214 & proof of primary state homestead residency",
        "Physician disability certification (for ABLE <46 or State VR intake)",
      ],
      dates: {
        isOngoing: true,
        renewalPeriod: "Annual County Assessor Exemption / Year-Round DVA",
      },
      status: "open",
      officialApplicationUrl: st.dvaUrl,
      officialSourceUrl: st.ableUrl,
      keyFacts: [
        { label: "State DVA Helpline", value: st.dvaPhone, tone: "highlight" },
        { label: "State ABLE (<46)", value: st.ableName },
        ...(st.stateSdiProgram
          ? [{ label: "State SDI / PFML", value: st.stateSdiProgram, tone: "highlight" as const }]
          : []),
      ],
      categorySpecificData: {
        subType: "veteran_business_tax_concession",
        targetGroup: "both_or_dual_eligible",
        minimumVaDisabilityRatingPct: 100,
        ableOnsetAgeCutoff: 46,
        incomeOrMeansTested: false,
        taxExemptionType: st.vetPropertyTaxSummary,
        benefitAmountDisplay: st.vetPropertyTaxSummary,
        serviceProviderChannel: "State_DVA_NASDVA",
        stateContactUrl: st.dvaUrl,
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
    fetchedCount: STATE_VET_DISABILITY_PORTALS.length,
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
