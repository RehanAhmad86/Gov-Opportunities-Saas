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
const SOURCE_KEY = "openfema_disasters_cat17";

interface FemaDeclarationRow {
  femaDeclarationString?: string;
  disasterNumber?: number;
  state?: string;
  declarationType?: string;
  declarationDate?: string;
  fyDeclared?: number;
  incidentType?: string;
  declarationTitle?: string;
  iaProgramDeclared?: boolean;
  paProgramDeclared?: boolean;
  hmProgramDeclared?: boolean;
  designatedArea?: string;
  fipsStateCode?: string;
  fipsCountyCode?: string;
  lastIAFilingDate?: string | null;
  disasterCloseoutDate?: string | null;
}

interface FemaApiRes {
  DisasterDeclarationsSummaries?: FemaDeclarationRow[];
}

export async function syncOpenFemaDisastersCat17(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const [resAll, resIa] = await Promise.all([
    fetchJsonWithRetry<FemaApiRes>(
      "https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries?$top=150&$orderby=declarationDate%20desc",
      { timeoutMs: 20000, retries: 2 }
    ),
    fetchJsonWithRetry<FemaApiRes>(
      "https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries?$top=60&$filter=iaProgramDeclared%20eq%20true&$orderby=declarationDate%20desc",
      { timeoutMs: 20000, retries: 2 }
    ),
  ]);

  const rows = [
    ...(resIa.DisasterDeclarationsSummaries ?? []),
    ...(resAll.DisasterDeclarationsSummaries ?? []),
  ];
  const grouped = new Map<
    number,
    {
      lead: FemaDeclarationRow;
      counties: Set<string>;
      fipsList: Set<string>;
      iaDeclared: boolean;
      paDeclared: boolean;
      hmDeclared: boolean;
    }
  >();

  for (const r of rows) {
    const num = r.disasterNumber;
    const st = r.state?.trim().toUpperCase();
    if (!num || !st || st.length !== 2) continue;

    let entry = grouped.get(num);
    if (!entry) {
      if (grouped.size >= 22) continue;
      entry = {
        lead: r,
        counties: new Set(),
        fipsList: new Set(),
        iaDeclared: Boolean(r.iaProgramDeclared),
        paDeclared: Boolean(r.paProgramDeclared),
        hmDeclared: Boolean(r.hmProgramDeclared),
      };
      grouped.set(num, entry);
    }
    if (r.designatedArea) entry.counties.add(r.designatedArea.trim());
    if (r.fipsStateCode && r.fipsCountyCode) {
      entry.fipsList.add(`${r.fipsStateCode}${r.fipsCountyCode}`);
    }
    if (r.iaProgramDeclared) entry.iaDeclared = true;
    if (r.paProgramDeclared) entry.paDeclared = true;
    if (r.hmProgramDeclared) entry.hmDeclared = true;
  }

  const declarations = Array.from(grouped.values()).slice(0, 20);

  for (const item of declarations) {
    const r = item.lead;
    const num = r.disasterNumber!;
    const st = r.state!.trim().toUpperCase();
    const externalId = `openfema-cat17-${num}`;

    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId,
      payload: {
        disasterNumber: num,
        femaDeclarationString: r.femaDeclarationString,
        state: st,
        declarationTitle: r.declarationTitle,
        iaDeclared: item.iaDeclared,
        paDeclared: item.paDeclared,
        countiesCount: item.counties.size,
      },
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const declDate = r.declarationDate ? new Date(r.declarationDate) : null;
    const fy27Effective =
      declDate && declDate >= new Date("2026-10-01T00:00:00.000Z");
    const ihpCap = fy27Effective ? 46400 : 44800;

    let closeDate = r.lastIAFilingDate ? new Date(r.lastIAFilingDate) : null;
    if (declDate && closeDate && closeDate < declDate) closeDate = null;

    const isClosed = Boolean(r.disasterCloseoutDate);
    const countiesArr = Array.from(item.counties).slice(0, 12);
    const declCode = r.femaDeclarationString ?? `${r.declarationType ?? "DR"}-${num}-${st}`;
    const incTitle = smartTitleCase(r.declarationTitle ?? `${r.incidentType ?? "Disaster"} Declaration`);
    const title = `FEMA ${declCode}: ${incTitle} (${st})`.slice(0, 240);

    const candidate: CanonicalListingInput = {
      canonicalKey: `cat17:fema-disaster:${num}`,
      slug: toSlug(`cat17-fema-${declCode}-${incTitle}`).slice(0, 120),
      sourceKey: SOURCE_KEY,
      externalId,
      fieldOwnership: "api_authoritative",
      primaryCategory: "17",
      subsection: "disaster_relief_fema_sba",
      tags: [
        "openfema",
        `state-${st.toLowerCase()}`,
        item.iaDeclared ? "fema-ia-individual" : "fema-pa-public",
      ],
      entityType: "opportunity",
      sourceClassification: "government",
      title,
      summary: buildShortSummary(
        `${declCode} (${r.incidentType ?? "Disaster"}) in ${countiesArr.slice(0, 3).join(", ") || st}. ${
          item.iaDeclared
            ? `Individual Assistance (IHP up to $${ihpCap.toLocaleString("en-US")}) declared.`
            : "Public Assistance / Emergency protective measures declared."
        }`
      ),
      description: `Live OpenFEMA v2 Disaster Declaration ${declCode}. Designated areas: ${
        countiesArr.join(", ") || st
      }. IA Declared: ${item.iaDeclared ? "Yes" : "No"}; PA Declared: ${
        item.paDeclared ? "Yes" : "No"
      }; HMGP Declared: ${item.hmDeclared ? "Yes" : "No"}.`,
      department: "Federal Emergency Management Agency (FEMA)",
      geography: {
        country: "US",
        scope: countiesArr.length > 0 ? "county" : "state",
        states: [st],
        ...(countiesArr.length > 0 ? { counties: countiesArr } : {}),
        level: "county",
      },
      audienceTypes: item.iaDeclared ? ["homeowner", "family", "individual"] : ["nonprofit"],
      assistanceType: "grant",
      isLoanNotGrant: false,
      benefitAmount: {
        displayText: item.iaDeclared
          ? `FEMA IHP up to $${ihpCap.toLocaleString("en-US")} Housing + $${ihpCap.toLocaleString("en-US")} ONA`
          : "Public Assistance (SLTT / Nonprofits)",
        minAmount: null,
        maxAmount: item.iaDeclared ? ihpCap : null,
        kind: item.iaDeclared ? "fixed_or_cap" : "variable",
      },
      eligibility: {
        summary: item.iaDeclared
          ? `Residents and homeowners/renters in designated ${st} counties qualify for FEMA IHP & SBA disaster loans.`
          : `Public entities and eligible private nonprofits in designated ${st} counties qualify for Public Assistance.`,
      },
      dates: {
        openDate: declDate,
        closeDate,
        isOngoing: !closeDate && !isClosed,
      },
      status: isClosed ? "closed" : "open",
      officialApplicationUrl: item.iaDeclared
        ? "https://www.disasterassistance.gov/"
        : `https://www.fema.gov/disaster/${num}`,
      officialSourceUrl: `https://www.fema.gov/disaster/${num}`,
      keyFacts: [
        { label: "Declaration", value: declCode, tone: "highlight" },
        {
          label: "Individual Assistance (IA)",
          value: item.iaDeclared ? `Yes (IHP Cap $${ihpCap.toLocaleString("en-US")})` : "Public Assistance Only",
          tone: item.iaDeclared ? "highlight" : "neutral",
        },
        { label: "Designated Areas", value: `${item.counties.size} counties/areas` },
      ],
      categorySpecificData: {
        subType: "disaster_relief_fema_sba",
        sourceClassification: "Official Government",
        isLoanNotGrant: false,
        femaDisasterNumber: num,
        femaDeclarationString: declCode,
        declarationType: r.declarationType,
        incidentType: r.incidentType,
        individualAssistanceDeclared: item.iaDeclared,
        publicAssistanceDeclared: item.paDeclared,
        declaredCountyFips: Array.from(item.fipsList),
        ihpHousingCapAmount: ihpCap,
        ihpOnaCapAmount: ihpCap,
        localDeliveryChannel: "FEMA_DRC_DisasterAssistance",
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
    fetchedCount: declarations.length,
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
