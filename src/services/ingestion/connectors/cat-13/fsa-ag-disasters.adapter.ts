import { STATE_AG_PORTALS } from "@/config/geography/state-ag-portals";
import { getUsStateName } from "@/config/geography/us-states";
import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { buildShortSummary, smartTitleCase } from "@/lib/validation/sanitize-html";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import type {
  CanonicalListingInput,
  QuarantineError,
  SyncSourceResult,
} from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "fsa_ag_disasters_cat13";

const STATE_AG_MAP = new Map(STATE_AG_PORTALS.map((s) => [s.state, s]));

interface OpenFemaRow {
  disasterNumber: number;
  state?: string;
  declarationType?: string;
  declarationDate?: string;
  incidentType?: string;
  declarationTitle?: string;
  designatedArea?: string;
  disasterCloseoutDate?: string | null;
}

interface OpenFemaResponse {
  DisasterDeclarationsSummaries?: OpenFemaRow[];
}

export async function syncFsaAgDisastersCat13(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  // Major Disasters (DR) trigger county/contiguous USDA FSA Emergency Farm Loans (10.404) & ECP (10.054).
  const cutoff = new Date(Date.now() - 240 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  const filter = encodeURIComponent(
    `declarationType eq 'DR' and declarationDate ge '${cutoff}'`
  );
  const url =
    `https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries` +
    `?$filter=${filter}&$orderby=declarationDate%20desc&$top=600`;

  const res = await fetchJsonWithRetry<OpenFemaResponse>(url, { timeoutMs: 20000 });
  const grouped = new Map<string, OpenFemaRow[]>();
  for (const row of res.DisasterDeclarationsSummaries ?? []) {
    const st = row.state?.trim().toUpperCase();
    if (!row.disasterNumber || !st) continue;
    const key = `${row.disasterNumber}-${st}`;
    const list = grouped.get(key) ?? [];
    list.push(row);
    grouped.set(key, list);
  }

  const now = Date.now();
  const entries = Array.from(grouped.entries()).slice(0, 16);

  for (const [, rows] of entries) {
    const primary = rows[0];
    const state = primary.state!.trim().toUpperCase();
    const stateName = getUsStateName(state);
    const disasterNumber = primary.disasterNumber;
    const counties = Array.from(
      new Set(rows.map((r) => r.designatedArea?.trim()).filter(Boolean) as string[])
    ).sort();

    const declDate = primary.declarationDate ? new Date(primary.declarationDate) : null;
    // USDA FSA Emergency Farm Loan filing window is 8 months (~240 days) from designation
    const closeDate =
      declDate && !Number.isNaN(declDate.getTime())
        ? new Date(declDate.getTime() + 240 * 24 * 60 * 60 * 1000)
        : null;
    const allClosedOut = rows.every((r) => Boolean(r.disasterCloseoutDate));
    const isWindowOpen =
      !allClosedOut && closeDate !== null && closeDate.getTime() >= now;

    const incidentTitle = primary.declarationTitle
      ? smartTitleCase(primary.declarationTitle)
      : primary.incidentType || "Agricultural Disaster";

    const externalId = `ag-disaster-DR-${disasterNumber}-${state}`;
    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId,
      payload: {
        disasterNumber,
        state,
        declarationTitle: primary.declarationTitle ?? null,
        declarationDate: declDate?.toISOString() ?? null,
        closeDate: closeDate?.toISOString() ?? null,
        allClosedOut,
        countyCount: counties.length,
        countiesSample: counties.slice(0, 10),
      },
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const statePortal = STATE_AG_MAP.get(state);
    const candidate: CanonicalListingInput = {
      canonicalKey: `cat13:ag-disaster:${externalId}`,
      slug: `usda-fsa-emergency-farm-disaster-${state.toLowerCase()}-dr-${disasterNumber}`,
      sourceKey: SOURCE_KEY,
      externalId,
      fieldOwnership: "api_authoritative",
      primaryCategory: "13",
      subsection: "crop_disaster_relief",
      tags: ["fsa-disaster", "10.404", "contiguous-counties", "loan-must-repay", state.toLowerCase()],
      entityType: "opportunity",
      sourceClassification: "government",
      title: `USDA Ag Disaster Window — ${stateName} (${incidentTitle}, DR-${disasterNumber}) [Emergency Loan / LFP]`,
      summary: buildShortSummary(
        `Presidential Disaster DR-${disasterNumber} in ${stateName} (${counties.length} primary counties + contiguous bordering counties) unlocks FSA Emergency Farm Loans (ALN 10.404 — low-interest loan up to $500k) and USDA Emergency Conservation (ECP 10.054).`,
        235
      ),
      description: `OpenFEMA Major Disaster DR-${disasterNumber}-${state} triggers USDA Farm Service Agency disaster designations across ${counties.length} primary counties and their contiguous bordering counties. Eligible farmers & ranchers can apply within 8 months for FSA Emergency Farm Loans (10.404 — low-interest loan up to $500,000; repayment required) or Emergency Conservation Program (ECP 10.054) cost-share.`,
      department: `USDA Farm Service Agency (${stateName})`,
      geography: {
        country: "US",
        scope: counties.length > 0 ? "county" : "state",
        states: [state],
        counties: counties.slice(0, 30),
        level: "county",
      },
      audienceTypes: ["farmer"],
      assistanceType: "loan",
      isLoanNotGrant: true,
      benefitAmount: {
        displayText: "Up to $500k Emergency Loan (Repay) + ECP Cost-Share",
        maxAmount: 500000,
        kind: "fixed_or_cap",
      },
      eligibility: {
        summary: `Farms & ranches in ${counties.length} primary ${stateName} counties PLUS directly contiguous bordering counties with >=30% production loss or physical damage.`,
      },
      requiredDocuments: [
        "FSA Farm & Tract Number",
        "Disaster damage photos & crop/livestock loss records",
        "3 years farm financial & production records (for 10.404 loan)",
      ],
      dates: {
        openDate: declDate,
        closeDate,
        isOngoing: false,
      },
      status: isWindowOpen ? "open" : "closed",
      officialApplicationUrl: "https://www.fsa.usda.gov/programs-and-services/disaster-assistance-program/index",
      officialSourceUrl:
        statePortal?.usdaStateOfficeUrl ??
        `https://www.fema.gov/disaster/${disasterNumber}`,
      notices: [
        {
          severity: "warning",
          title: "Contiguous Counties Eligible & Repayment Rule",
          body: "Farmers in counties physically bordering designated disaster counties also qualify for FSA Emergency Farm Loans (10.404). Emergency Loans must be repaid; ECP/LFP/LIP payments are non-repayable.",
        },
      ],
      keyFacts: [
        { label: "Disaster Trigger", value: `DR-${disasterNumber}-${state}`, tone: "highlight" },
        { label: "Designated Areas", value: `${counties.length} (+ contiguous)`, tone: "highlight" },
        { label: "Emergency Loan (10.404)", value: "Repayment Required", tone: "warning" },
      ],
      categorySpecificData: {
        subsection: "crop_disaster_relief",
        fundingInstrument: "loan",
        aln: "10.404",
        farmProgramRequirements: { requiresFsaFarmNumber: true, repaymentRequired: true },
        countyDisasterContext: {
          designationType: "presidential_major_disaster",
          designatedCounties: counties.slice(0, 20),
          contiguousCountiesEligible: true,
        },
        eligibleProducerTypes: ["beginning_farmer_under_10_yrs", "livestock_dairy_producer"],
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
    fetchedCount: entries.length,
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors: errors.slice(0, 20),
    durationMs: Date.now() - startedAt,
  };
}
