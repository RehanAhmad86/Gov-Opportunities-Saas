import {
  findAclPensionProject,
  STATE_AGING_TAX_PORTALS,
} from "@/config/geography/state-aging-tax-portals";
import { buildShortSummary, toSlug } from "@/lib/validation/sanitize-html";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import type {
  CanonicalListingInput,
  QuarantineError,
  SyncSourceResult,
} from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "state_aging_cat15";

const MECHANISM_LABELS: Record<string, string> = {
  homestead_exemption: "Homestead Exemption",
  assessment_freeze: "Assessment Freeze",
  circuit_breaker_credit: "Circuit Breaker Credit",
  tax_deferral: "Property Tax Deferral",
  renter_rebate: "Renter Rebate",
};

export async function syncStateAgingTaxCat15(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  for (const st of STATE_AGING_TAX_PORTALS) {
    const externalId = `cat15-state-tax-aging-${st.state.toLowerCase()}`;
    const aclProj = findAclPensionProject(st.state);

    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId,
      payload: { ...st, aclProjId: aclProj.id },
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const mechNames = st.mechanisms.map((m) => MECHANISM_LABELS[m] ?? m);
    const title = `${st.stateName} Senior Property Tax Relief & Aging Services (${st.minAgePropertyRelief}+)`.slice(
      0,
      240
    );

    const candidate: CanonicalListingInput = {
      canonicalKey: `cat15:state-tax-aging:${st.state}`,
      slug: toSlug(`${st.stateName}-senior-property-tax-relief-aging-services`),
      sourceKey: SOURCE_KEY,
      externalId,
      fieldOwnership: "curated",
      primaryCategory: "15",
      subsection: "senior_property_tax_relief",
      tags: [
        "state-property-tax-relief",
        `state-${st.state.toLowerCase()}`,
        st.appliesToRenters ? "renter-eligible" : "homeowner-only",
        ...st.mechanisms,
      ],
      entityType: "programme",
      sourceClassification: "government",
      title,
      summary: buildShortSummary(
        `${st.propertyReliefSummary} Local aging support via ${st.agencyName}.`
      ),
      description: `${st.propertyReliefSummary} Residents age ${st.minAgePropertyRelief}+ should check county assessor filing windows and State Unit on Aging portals (${st.agencyName}). Regional ACL Pension Counseling: ${aclProj.name}.`,
      department: `${st.agencyName} & ${st.stateName} Tax Authority`,
      geography: {
        country: "US",
        scope: "state",
        states: [st.state],
        level: "state",
      },
      audienceTypes: st.appliesToRenters ? ["senior", "homeowner", "individual"] : ["senior", "homeowner"],
      assistanceType: "tax_credit",
      isLoanNotGrant: false,
      benefitAmount: {
        displayText: (mechNames.slice(0, 2).join(" + ") + (st.appliesToRenters ? " (incl. Renters)" : "")).slice(0, 100),
        minAmount: null,
        maxAmount: null,
        kind: "variable",
      },
      eligibility: {
        summary: `Primary ${st.stateName} resident age ${st.minAgePropertyRelief}+ (${st.appliesToRenters ? "homeowners & qualifying renters" : "primary homeowners"}; income/residency rules vary by county/state).`,
        criteria: [
          `Mechanisms tracked: ${mechNames.join(", ")}`,
          `Renter Relief Eligible: ${st.appliesToRenters ? "Yes (via circuit breaker or renter credit)" : "No (homeowner primary residence only)"}`,
          `Regional Pension Aid: ${aclProj.name} (${aclProj.phone})`,
        ],
      },
      requiredDocuments: [
        "Government photo ID showing age threshold",
        "Primary-residence deed, property tax bill, or lease/landlord rent certificate",
        "Prior-year IRS Form 1040 / state income tax return (for income-tested freezes & circuit breakers)",
      ],
      dates: {
        isOngoing: true,
        renewalPeriod: "Annual County Assessor / State Tax Filing Window",
      },
      status: "open",
      officialApplicationUrl: st.propertyTaxUrl,
      officialSourceUrl: st.agingPortalUrl,
      keyFacts: [
        { label: "Age Threshold", value: `Age ${st.minAgePropertyRelief}+`, tone: "highlight" },
        {
          label: "Renters Covered",
          value: st.appliesToRenters ? "Yes (Circuit Breaker / Renter Credit)" : "Homeowners Only",
          tone: st.appliesToRenters ? "highlight" : "neutral",
        },
        { label: "Relief Type", value: mechNames.slice(0, 2).join(" · ") },
      ],
      categorySpecificData: {
        subType: "senior_property_tax_relief",
        minimumAge: st.minAgePropertyRelief,
        incomeLimitType: "state_local_agi_threshold",
        propertyReliefMechanism: st.mechanisms[0],
        propertyReliefMechanisms: st.mechanisms,
        appliesToRenters: st.appliesToRenters,
        benefitOrDiscountSummary: mechNames.join(", "),
        serviceProviderNetwork: "County_Assessor",
        regionalGranteeOrJurisdiction: aclProj.name,
        tollFreeHelpline: st.phone,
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
    fetchedCount: STATE_AGING_TAX_PORTALS.length,
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
