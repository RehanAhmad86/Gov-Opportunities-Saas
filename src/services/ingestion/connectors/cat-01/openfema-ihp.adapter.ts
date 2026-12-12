import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { buildShortSummary, smartTitleCase, toSlug } from "@/lib/validation/sanitize-html";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import type {
  CanonicalListingInput,
  QuarantineError,
  SyncSourceResult,
} from "@/types/ingestion";

const MAPPER_VERSION = 1;
const PAGE_SIZE = 1000;

interface OpenFemaRow {
  disasterNumber: number;
  femaDeclarationString?: string;
  state?: string;
  declarationType?: string;
  declarationDate?: string;
  incidentType?: string;
  declarationTitle?: string;
  ihProgramDeclared?: boolean;
  iaProgramDeclared?: boolean;
  incidentBeginDate?: string | null;
  incidentEndDate?: string | null;
  disasterCloseoutDate?: string | null;
  designatedArea?: string;
  lastIAFilingDate?: string | null;
}

interface OpenFemaResponse {
  DisasterDeclarationsSummaries?: OpenFemaRow[];
}

function parseDateSafe(val?: string | null): Date | null {
  if (!val) return null;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function syncOpenFemaIhp(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  let needsReviewCount = 0;
  const errors: QuarantineError[] = [];

  const cutoff = new Date(Date.now() - 24 * 30 * 24 * 3600 * 1000).toISOString();
  const filter = encodeURIComponent(
    `ihProgramDeclared eq true and declarationDate ge '${cutoff}'`
  );

  // Collect ALL pages BEFORE grouping by disasterNumber
  const allRows: OpenFemaRow[] = [];
  for (let skip = 0; ; skip += PAGE_SIZE) {
    const url =
      `https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries` +
      `?$filter=${filter}&$orderby=declarationDate%20desc&$top=${PAGE_SIZE}&$skip=${skip}`;
    const res = await fetchJsonWithRetry<OpenFemaResponse>(url);
    const batch = res.DisasterDeclarationsSummaries ?? [];
    allRows.push(...batch);
    if (batch.length < PAGE_SIZE) break;
  }

  const grouped = new Map<number, OpenFemaRow[]>();
  for (const row of allRows) {
    if (!row.disasterNumber) continue;
    const list = grouped.get(row.disasterNumber) ?? [];
    list.push(row);
    grouped.set(row.disasterNumber, list);
  }

  const now = new Date();
  const fetchedCount = grouped.size;

  for (const [disasterNumber, rows] of grouped.entries()) {
    const primary = rows[0];
    const externalId = `DR-${disasterNumber}`;
    const states = Array.from(
      new Set(rows.map((r) => r.state?.trim()).filter(Boolean) as string[])
    );
    const counties = Array.from(
      new Set(rows.map((r) => r.designatedArea?.trim()).filter(Boolean) as string[])
    );

    const openDate = parseDateSafe(primary.declarationDate);
    const filingDates = rows
      .map((r) => parseDateSafe(r.lastIAFilingDate))
      .filter((d): d is Date => d !== null);
    const closeDate =
      filingDates.length > 0
        ? new Date(Math.max(...filingDates.map((d) => d.getTime())))
        : null;

    const allClosedOut = rows.every((r) => Boolean(r.disasterCloseoutDate));
    const isExpired = closeDate !== null && closeDate < now;
    const status = allClosedOut || isExpired ? "closed" : "open";

    const cleanTitle = smartTitleCase(
      primary.declarationTitle ?? `Disaster ${externalId}`
    );
    const stateLabel = states[0] ?? "US";
    const fullTitle = `FEMA Individual Assistance — ${cleanTitle} (${stateLabel})`;

    const stagePayload = {
      disasterNumber,
      states: states.sort(),
      counties: counties.sort(),
      declarationDate: primary.declarationDate ?? null,
      incidentType: primary.incidentType ?? null,
      lastIAFilingDate: closeDate ? closeDate.toISOString() : null,
      allClosedOut,
    };

    const stage = await checkAndStageRawPayload({
      sourceKey: "openfema_ihp",
      externalId,
      payload: stagePayload,
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });
    if (!stage.shouldProcess) {
      unchangedSkipped++;
      continue;
    }

    const areaPreview = counties.slice(0, 6).join(", ");
    const candidate: CanonicalListingInput = {
      canonicalKey: `cat01:opportunity:openfema:${externalId}`,
      slug: toSlug(`fema-ihp-${externalId}-${stateLabel}-${cleanTitle}`),
      sourceKey: "openfema_ihp",
      externalId,
      fieldOwnership: "api_authoritative",
      primaryCategory: "01",
      crossListedCategories: ["02", "17"],
      subsection: "emergency_financial_aid",
      tags: ["FEMA IHP", "D-SNAP Eligible", primary.incidentType ?? "Disaster"].filter(Boolean),
      entityType: "opportunity",
      sourceClassification: "government",
      title: fullTitle.slice(0, 240),
      summary: buildShortSummary(
        `Federal Individual & Households Program (IHP) financial relief for ${primary.incidentType ?? "disaster"} across ${counties.length} designated area(s): ${areaPreview}.`
      ),
      department: "Federal Emergency Management Agency (FEMA)",
      geography: {
        country: "US",
        scope: states.length > 1 ? "multi_state" : "county",
        states: states.length > 0 ? states : ["ALL"],
        counties: counties.slice(0, 120),
        level: "federal",
      },
      audienceTypes: ["individual", "family", "homeowner"],
      assistanceType: "grant",
      isLoanNotGrant: false,
      benefitAmount: { displayText: "Up to $44,800–$46,400 IHP Cap", kind: "fixed_or_cap" },
      eligibility: {
        summary: `Must reside in a FEMA-designated ${primary.incidentType ?? "disaster"} county with uninsured or underinsured losses.`,
      },
      requiredDocuments: ["Government photo ID & SSN", "Proof of occupancy or ownership", "Insurance determination letter"],
      applicationProcedure: ["Verify county eligibility on DisasterAssistance.gov", "Submit FEMA IHP online registration before IA filing deadline"],
      dates: { openDate, closeDate, isOngoing: false },
      status,
      officialApplicationUrl: "https://www.disasterassistance.gov/",
      officialSourceUrl: `https://www.fema.gov/disaster/${disasterNumber}`,
      keyFacts: [
        { label: "Disaster ID", value: primary.femaDeclarationString ?? externalId, tone: "highlight" },
        { label: "Incident", value: primary.incidentType ?? "Major Disaster" },
        { label: "Areas Covered", value: `${counties.length} designated county/areas` },
      ],
      notices: [
        {
          severity: status === "open" ? "info" : "cutoff",
          title: status === "open" ? "Active Disaster Trigger" : "IA Filing Window Closed",
          body: closeDate
            ? `Individual Assistance filing deadline: ${closeDate.toISOString().slice(0, 10)}.`
            : "Newly declared IHP disaster — confirm local registration opening on DisasterAssistance.gov.",
        },
      ],
      categorySpecificData: {
        subsection: "emergency_financial_aid",
        disasterTrigger: {
          femaDisasterNumber: String(disasterNumber),
          incidentType: primary.incidentType ?? "Disaster",
          designatedAreas: counties.slice(0, 100),
          iaDeclared: true,
        },
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    };

    const res = await upsertCanonicalOpportunity(candidate, dryRun);
    if (res.action === "inserted") insertedCount++;
    else if (res.action === "updated") updatedCount++;
    else errors.push(...res.errors);
    if (res.needsReview) needsReviewCount++;
  }

  return {
    sourceKey: "openfema_ihp",
    dryRun,
    status: "completed",
    fetchedCount,
    unchangedSkipped,
    insertedCount,
    updatedCount,
    needsReviewCount,
    quarantinedCount: errors.length,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
