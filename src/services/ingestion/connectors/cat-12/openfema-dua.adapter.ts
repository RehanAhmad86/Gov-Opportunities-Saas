import { STATE_UI_RULES_MAP } from "@/config/geography/state-ui-rules";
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
const SOURCE_KEY = "openfema_dua_cat12";

interface OpenFemaRow {
  disasterNumber: number;
  state?: string;
  declarationType?: string;
  declarationDate?: string;
  incidentType?: string;
  declarationTitle?: string;
  ihProgramDeclared?: boolean;
  designatedArea?: string;
  lastIAFilingDate?: string | null;
  disasterCloseoutDate?: string | null;
}

interface OpenFemaResponse {
  DisasterDeclarationsSummaries?: OpenFemaRow[];
}

function parseDateSafe(val?: string | null): Date | null {
  if (!val) return null;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function syncOpenFemaDuaCat12(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  // Fetch recent Major Disaster Declarations (DR) with Individual Assistance (IHP), which trigger FEMA DUA 97.034.
  const cutoff = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  const filter = encodeURIComponent(
    `declarationType eq 'DR' and ihProgramDeclared eq true and declarationDate ge '${cutoff}'`
  );
  const url =
    `https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries` +
    `?$filter=${filter}&$orderby=declarationDate%20desc&$top=600`;

  const res = await fetchJsonWithRetry<OpenFemaResponse>(url, { timeoutMs: 20000 });
  const allRows = res.DisasterDeclarationsSummaries ?? [];

  const grouped = new Map<string, OpenFemaRow[]>();
  for (const row of allRows) {
    const st = row.state?.trim().toUpperCase();
    if (!row.disasterNumber || !st) continue;
    const key = `${row.disasterNumber}-${st}`;
    const list = grouped.get(key) ?? [];
    list.push(row);
    grouped.set(key, list);
  }

  const now = Date.now();
  const entries = Array.from(grouped.entries()).slice(0, 18);

  for (const [key, rows] of entries) {
    const primary = rows[0];
    const state = primary.state!.trim().toUpperCase();
    const stateName = getUsStateName(state);
    const disasterNumber = primary.disasterNumber;
    const areas = Array.from(
      new Set(rows.map((r) => r.designatedArea?.trim()).filter(Boolean) as string[])
    ).sort();

    const declDate = parseDateSafe(primary.declarationDate);
    const filingDates = rows
      .map((r) => parseDateSafe(r.lastIAFilingDate))
      .filter((d): d is Date => d !== null);
    const closeDate =
      filingDates.length > 0
        ? new Date(Math.max(...filingDates.map((d) => d.getTime())))
        : declDate
          ? new Date(declDate.getTime() + 30 * 24 * 60 * 60 * 1000)
          : null;
    const allClosedOut = rows.every((r) => Boolean(r.disasterCloseoutDate));
    const isWindowActive =
      !allClosedOut && closeDate !== null && closeDate.getTime() >= now;

    const cleanTitleRaw = primary.declarationTitle
      ? smartTitleCase(primary.declarationTitle)
      : primary.incidentType || "Major Disaster";

    const externalId = `dua-DR-${disasterNumber}-${state}`;
    const stateRule = STATE_UI_RULES_MAP.get(state);
    const portalUrl =
      stateRule?.portalUrl ?? "https://www.usa.gov/unemployment-benefits";

    const deterministicPayload = {
      disasterNumber,
      state,
      declarationTitle: primary.declarationTitle ?? null,
      declarationDate: declDate?.toISOString() ?? null,
      closeDate: closeDate?.toISOString() ?? null,
      allClosedOut,
      areasCount: areas.length,
      firstAreas: areas.slice(0, 8),
    };

    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId,
      payload: deterministicPayload,
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const candidate: CanonicalListingInput = {
      canonicalKey: `cat12:openfema-dua:${externalId}`,
      slug: `disaster-unemployment-dua-${state.toLowerCase()}-dr-${disasterNumber}`,
      sourceKey: SOURCE_KEY,
      externalId,
      fieldOwnership: "api_authoritative",
      primaryCategory: "12",
      subsection: "unemployment_benefits_insurance",
      tags: ["dua", "97.034", "openfema", "self-employed-gig", state.toLowerCase()],
      entityType: "opportunity",
      sourceClassification: "government",
      title: `Disaster Unemployment Assistance (DUA) — ${stateName} (${cleanTitleRaw}, DR-${disasterNumber})`,
      summary: buildShortSummary(
        `Emergency Disaster Unemployment Assistance (ALN 97.034) triggered by FEMA DR-${disasterNumber} in ${stateName} (${areas.length} designated area${areas.length === 1 ? "" : "s"}). Covers self-employed, gig, farm, and displaced workers ineligible for regular state UI.`,
        235
      ),
      description: `OpenFEMA Disaster Declaration DR-${disasterNumber}-${state} (${cleanTitleRaw}) enables Disaster Unemployment Assistance (DUA, ALN 97.034) through ${stateRule?.agencyName ?? `${stateName} State Workforce Agency`}. Self-employed workers, independent contractors (1099), commission workers, and displaced employees who lost work or income due to the disaster may qualify, typically subject to a strict 30-day filing window after state announcement.`,
      department: `${stateRule?.agencyName ?? `${stateName} Workforce Agency`} & FEMA / DOL (ALN 97.034)`,
      geography: {
        country: "US",
        scope: areas.length > 0 ? "county" : "state",
        states: [state],
        counties: areas.slice(0, 30),
        level: "state",
      },
      audienceTypes: ["individual", "farmer", "business"],
      assistanceType: "cash",
      isLoanNotGrant: false,
      benefitAmount: stateRule
        ? {
            displayText: `Up to $${stateRule.maxWeeklyUsd}/wk · up to 26 weeks (DUA)`,
            minAmount: stateRule.minWeeklyUsd,
            maxAmount: stateRule.maxWeeklyUsd,
            kind: "fixed_or_cap",
          }
        : {
            displayText: "State DUA Weekly Rate · up to 26 weeks",
            kind: "variable",
          },
      eligibility: {
        summary:
          "Workers, self-employed sole proprietors, 1099 gig workers, or agricultural workers living or working in a FEMA-declared county who lost work directly due to DR-" +
          `${disasterNumber} and do not qualify for regular state Unemployment Insurance.`,
      },
      requiredDocuments: [
        "Government photo ID & Social Security Number",
        "Proof of prior employment or self-employment (`1099`, `Schedule C`, or pay stubs)",
        "Proof of disaster-caused work interruption in designated FEMA county",
      ],
      dates: {
        openDate: declDate,
        closeDate,
        isOngoing: false,
      },
      status: isWindowActive ? "open" : "closed",
      officialApplicationUrl: portalUrl,
      officialSourceUrl: `https://www.fema.gov/disaster/${disasterNumber}`,
      notices: [
        {
          severity: isWindowActive ? "cutoff" : "info",
          title: "Strict 30-Day DUA Filing Deadline Rule",
          body: "Disaster Unemployment Assistance claims generally must be filed within 30 days of the state DUA announcement date unless good cause is established.",
        },
      ],
      keyFacts: [
        { label: "FEMA Declaration", value: `DR-${disasterNumber}-${state}`, tone: "highlight" },
        { label: "Designated Areas", value: `${areas.length}`, tone: "neutral" },
        { label: "Self-Employed & Gig", value: "Covered (97.034)", tone: "highlight" },
      ],
      categorySpecificData: {
        subsection: "unemployment_benefits_insurance",
        supportFormat: "disaster_unemployment_dua",
        aln: "97.034",
        assistanceListingNumber: "97.034",
        duaTrigger: {
          femaDisasterNumber: `DR-${disasterNumber}-${state}`,
          filingDeadlineDaysFromAnnouncement: 30,
          coversSelfEmployedAndGig: true,
        },
        targetJobSeekerGroups: ["recently_laid_off", "self_employed_gig_disaster"],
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
