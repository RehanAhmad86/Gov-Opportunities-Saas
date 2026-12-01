import { STATE_COMMUNITY_PORTALS, type StateCommunityPortal } from "@/config/geography/state-community-portals";
import { normalizeUsStateFilter } from "@/config/geography/us-states";
import { connectToDatabase } from "@/lib/db/mongodb";
import { cleanDisplaySummary } from "@/lib/formatting/display";
import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import type { Cat17QueryFilters } from "@/lib/validation/cat17-query-params";
import { AlnFundingHistoryModel } from "@/models/AlnFundingHistory";
import { OpportunityModel } from "@/models/Opportunity";
import { PolicyChangeAlertModel } from "@/models/PolicyChangeAlert";
import { ServiceProviderModel } from "@/models/ServiceProvider";
import type {
  AlnFundingDTO,
  Cat01FacetCounts,
  OpportunityListItemDTO,
  PaginationMeta,
  PolicyAlertDTO,
  ServiceProviderDTO,
} from "@/types/cat01-discovery";
import type {
  AssistanceType,
  AudienceType,
  BenefitAmount,
  EntityType,
  GeoScope,
  GovLevel,
  OpportunityStatus,
  SourceClassification,
} from "@/types/ingestion";


const CAT17_SYNONYMS: Array<{ match: RegExp; expansions: string[] }> = [
  {
    match: /\bfema\b|\bihp\b|\bdisaster\b|\bbric\b|\bdrc\b|\bflood\b|\bhurricane\b|\bwildfire\b/i,
    expansions: ["FEMA", "IHP", "97.047", "46,400", "OpenFEMA", "SBA"],
  },
  {
    match: /\b211\b|\bfood bank\b|\bpantry\b|\btefap\b|\befsp\b|\bshelter\b/i,
    expansions: ["211", "Feeding America", "97.024", "TEFAP", "Nonprofit"],
  },
  {
    match: /\blifeline\b|\bacp\b|\binternet\b|\bphone\b|\bbroadband\b|\busac\b/i,
    expansions: ["Lifeline", "ACP", "9.25", "34.25", "FCC", "USAC"],
  },
  {
    match: /\bcpsc\b|\bcfpb\b|\bftc\b|\brecall\b|\bfraud\b|\bidentity\b/i,
    expansions: ["IdentityTheft", "CFPB", "CPSC", "Recall"],
  },
  {
    match: /\bunclaimed\b|\bnaupa\b|\bpfd\b|\blibrary\b|\b311\b|\bimls\b|\bmuseum\b/i,
    expansions: ["NAUPA", "Unclaimed", "45.310", "IMLS", "Alaska", "Library"],
  },
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildSearchCondition(rawQ: string): Record<string, unknown> | null {
  const q = rawQ.trim();
  if (!q) return null;

  const terms = new Set<string>([q]);
  for (const entry of CAT17_SYNONYMS) {
    if (entry.match.test(q)) {
      for (const exp of entry.expansions) terms.add(exp);
    }
  }

  const perTermOr: Record<string, unknown>[] = [];
  for (const term of terms) {
    const rx = new RegExp(escapeRegex(term), "i");
    perTermOr.push(
      { title: rx },
      { summary: rx },
      { department: rx },
      { tags: rx },
      { canonicalKey: rx },
      { "categorySpecificData.aln": rx }
    );
  }
  return { $or: perTermOr };
}

function serializeListItem(doc: Record<string, unknown>): OpportunityListItemDTO {
  const geo = (doc.geography ?? {}) as Record<string, unknown>;
  const dates = (doc.dates ?? {}) as Record<string, unknown>;
  const benefit = (doc.benefitAmount ?? null) as Record<string, unknown> | null;

  return {
    id: String(doc._id),
    canonicalKey: String(doc.canonicalKey),
    slug: String(doc.slug),
    sourceKey: String(doc.sourceKey),
    primaryCategory: String(doc.primaryCategory),
    crossListedCategories: Array.isArray(doc.crossListedCategories)
      ? doc.crossListedCategories.map(String)
      : [],
    subsection: String(doc.subsection),
    tags: Array.isArray(doc.tags) ? doc.tags.map(String) : [],
    entityType: doc.entityType as EntityType,
    sourceClassification: doc.sourceClassification as SourceClassification,
    title: String(doc.title),
    summary: cleanDisplaySummary(typeof doc.summary === "string" ? doc.summary : null),
    department: String(doc.department),
    geography: {
      country: typeof geo.country === "string" ? geo.country : "US",
      scope: (geo.scope as GeoScope) ?? "nationwide",
      states: Array.isArray(geo.states) ? geo.states.map(String) : ["ALL"],
      counties: Array.isArray(geo.counties) ? geo.counties.map(String) : undefined,
      cities: Array.isArray(geo.cities) ? geo.cities.map(String) : undefined,
      level: (geo.level as GovLevel) ?? "federal",
    },
    audienceTypes: Array.isArray(doc.audienceTypes)
      ? (doc.audienceTypes as AudienceType[])
      : [],
    assistanceType: doc.assistanceType as AssistanceType,
    isLoanNotGrant: Boolean(doc.isLoanNotGrant),
    benefitAmount: benefit
      ? {
          displayText: String(benefit.displayText ?? ""),
          minAmount: typeof benefit.minAmount === "number" ? benefit.minAmount : null,
          maxAmount: typeof benefit.maxAmount === "number" ? benefit.maxAmount : null,
          kind: (benefit.kind as BenefitAmount["kind"]) ?? "variable",
        }
      : null,
    dates: {
      openDate: dates.openDate ? new Date(String(dates.openDate)).toISOString() : null,
      closeDate: dates.closeDate ? new Date(String(dates.closeDate)).toISOString() : null,
      isOngoing: Boolean(dates.isOngoing),
      renewalPeriod:
        typeof dates.renewalPeriod === "string" ? dates.renewalPeriod : null,
    },
    status: doc.status as OpportunityStatus,
    officialApplicationUrl:
      typeof doc.officialApplicationUrl === "string"
        ? doc.officialApplicationUrl
        : null,
    officialSourceUrl: String(doc.officialSourceUrl),
    keyFacts: Array.isArray(doc.keyFacts)
      ? (doc.keyFacts as Array<Record<string, unknown>>).map((kf) => ({
          label: String(kf.label ?? ""),
          value: String(kf.value ?? ""),
          tone:
            kf.tone === "highlight" || kf.tone === "warning" || kf.tone === "neutral"
              ? kf.tone
              : undefined,
        }))
      : [],
    lastVerifiedAt: doc.lastVerifiedAt
      ? new Date(String(doc.lastVerifiedAt)).toISOString()
      : "",
  };
}

export interface Cat17OverviewStats {
  opportunitiesTotal: number;
  closedHistoricalCount: number;
  activeDisastersCount: number;
  iaDisastersCount: number;
  nonprofitCommunityCount: number;
  providersCount: number;
  alertsCount: number;
  fy26ObligatedUsdTotal: number;
}

export async function getCat17OverviewStats(): Promise<Cat17OverviewStats> {
  await connectToDatabase();

  const [
    opportunitiesTotal,
    closedHistoricalCount,
    activeDisastersCount,
    iaDisastersCount,
    nonprofitCommunityCount,
    providersCount,
    alertsCount,
    alnTotals,
  ] = await Promise.all([
    OpportunityModel.countDocuments({ primaryCategory: "17", status: { $ne: "closed" } }),
    OpportunityModel.countDocuments({ primaryCategory: "17", status: "closed" }),
    OpportunityModel.countDocuments({
      primaryCategory: "17",
      sourceKey: "openfema_disasters_cat17",
      status: { $ne: "closed" },
    }),
    OpportunityModel.countDocuments({
      primaryCategory: "17",
      sourceKey: "openfema_disasters_cat17",
      "categorySpecificData.individualAssistanceDeclared": true,
    }),
    OpportunityModel.countDocuments({
      primaryCategory: "17",
      sourceClassification: "nonprofit_community",
    }),
    ServiceProviderModel.countDocuments({ primaryCategory: "17" }),
    PolicyChangeAlertModel.countDocuments({ primaryCategory: "17" }),
    AlnFundingHistoryModel.aggregate([
      { $match: { primaryCategory: "17" } },
      { $group: { _id: null, total: { $sum: "$obligatedAmountUsd" } } },
    ]),
  ]);

  return {
    opportunitiesTotal,
    closedHistoricalCount,
    activeDisastersCount,
    iaDisastersCount,
    nonprofitCommunityCount,
    providersCount,
    alertsCount,
    fy26ObligatedUsdTotal: Number(alnTotals[0]?.total ?? 0),
  };
}

export async function queryCat17Opportunities(
  rawFilters: Partial<Cat17QueryFilters>
): Promise<{
  items: OpportunityListItemDTO[];
  pagination: PaginationMeta;
  facets: Cat01FacetCounts;
}> {
  await connectToDatabase();

  const page = Math.max(1, Math.floor(rawFilters.page ?? 1));
  const limit = Math.min(48, Math.max(1, Math.floor(rawFilters.limit ?? 18)));
  const state = normalizeUsStateFilter(rawFilters.state);
  const stateOnly = Boolean(rawFilters.stateOnly);
  const includeClosed = Boolean(rawFilters.includeClosed);
  const includeLoans = rawFilters.includeLoans !== false;
  const sortMode = rawFilters.sort ?? "best";

  const baseCategoryFilter: Record<string, unknown> = { primaryCategory: "17" };
  const conditions: Record<string, unknown>[] = [baseCategoryFilter];

  if (!includeClosed) conditions.push({ status: { $ne: "closed" } });
  if (!includeLoans) conditions.push({ isLoanNotGrant: { $ne: true } });
  if (state) {
    conditions.push(
      stateOnly
        ? { "geography.states": state }
        : { "geography.states": { $in: [state, "ALL"] } }
    );
  }
  if (rawFilters.subsection) conditions.push({ subsection: rawFilters.subsection });
  if (rawFilters.entityType) conditions.push({ entityType: rawFilters.entityType });
  if (rawFilters.level) conditions.push({ "geography.level": rawFilters.level });
  if (rawFilters.assistanceType) {
    conditions.push({ assistanceType: rawFilters.assistanceType });
  }
  if (rawFilters.audience) conditions.push({ audienceTypes: rawFilters.audience });
  if (rawFilters.govOnly) {
    conditions.push({ sourceClassification: "government" });
  }
  if (rawFilters.disasterIaOnly) {
    conditions.push({ "categorySpecificData.individualAssistanceDeclared": true });
  }

  const searchCond = buildSearchCondition(rawFilters.q ?? "");
  if (searchCond) conditions.push(searchCond);

  const mongoFilter = conditions.length === 1 ? conditions[0] : { $and: conditions };

  const statusOrderStage = {
    $addFields: {
      _statusRank: {
        $switch: {
          branches: [
            { case: { $eq: ["$status", "open"] }, then: 0 },
            { case: { $eq: ["$status", "ongoing"] }, then: 1 },
            { case: { $eq: ["$status", "upcoming"] }, then: 2 },
            { case: { $eq: ["$status", "waitlist_closed"] }, then: 3 },
          ],
          default: 4,
        },
      },
      _scopeRank: {
        $cond: [{ $eq: ["$geography.level", "federal"] }, 0, 1],
      },
      _benefitMax: { $ifNull: ["$benefitAmount.maxAmount", 0] },
    },
  };

  let sortStage: Record<string, 1 | -1>;
  switch (sortMode) {
    case "deadline":
      sortStage = { "dates.isOngoing": 1, "dates.closeDate": 1, _statusRank: 1 };
      break;
    case "benefit":
      sortStage = { _benefitMax: -1, _statusRank: 1, title: 1 };
      break;
    case "recent":
      sortStage = { lastVerifiedAt: -1, _statusRank: 1, title: 1 };
      break;
    case "best":
    default:
      sortStage = { _statusRank: 1, _scopeRank: 1, title: 1 };
      break;
  }

  const facetMatch = includeClosed
    ? baseCategoryFilter
    : { ...baseCategoryFilter, status: { $ne: "closed" } };

  const [total, rawDocs, facetRaw, closedCount] = await Promise.all([
    OpportunityModel.countDocuments(mongoFilter),
    OpportunityModel.aggregate([
      { $match: mongoFilter },
      statusOrderStage,
      { $sort: sortStage },
      { $skip: (page - 1) * limit },
      { $limit: limit },
      {
        $project: {
          canonicalKey: 1,
          slug: 1,
          sourceKey: 1,
          primaryCategory: 1,
          crossListedCategories: 1,
          subsection: 1,
          tags: 1,
          entityType: 1,
          sourceClassification: 1,
          title: 1,
          summary: 1,
          department: 1,
          geography: 1,
          audienceTypes: 1,
          assistanceType: 1,
          isLoanNotGrant: 1,
          benefitAmount: 1,
          dates: 1,
          status: 1,
          officialApplicationUrl: 1,
          officialSourceUrl: 1,
          keyFacts: 1,
          lastVerifiedAt: 1,
        },
      },
    ]),
    OpportunityModel.aggregate([
      { $match: facetMatch },
      {
        $facet: {
          total: [{ $count: "count" }],
          byEntityType: [
            { $group: { _id: "$entityType", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
          ],
          bySubsection: [
            { $group: { _id: "$subsection", count: { $sum: 1 } } },
            { $sort: { _id: 1 } },
          ],
          byAssistanceType: [
            { $group: { _id: "$assistanceType", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
          ],
          byLevel: [
            { $group: { _id: "$geography.level", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
          ],
        },
      },
    ]),
    OpportunityModel.countDocuments({ primaryCategory: "17", status: "closed" }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const f = (facetRaw[0] ?? {}) as Record<string, Array<{ _id: string; count: number }>>;
  const mapFacet = (arr?: Array<{ _id: string; count: number }>) =>
    (arr ?? [])
      .filter((x) => Boolean(x._id))
      .map((x) => ({ value: String(x._id), count: Number(x.count) }));
  const totalActive =
    (f.total?.[0] as { count?: number } | undefined)?.count ?? total;

  return {
    items: (rawDocs as Array<Record<string, unknown>>).map(serializeListItem),
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
    facets: {
      totalAll: includeClosed ? totalActive : totalActive + closedCount,
      totalActive,
      closedCount,
      byEntityType: mapFacet(f.byEntityType),
      bySubsection: mapFacet(f.bySubsection),
      byAssistanceType: mapFacet(f.byAssistanceType),
      byLevel: mapFacet(f.byLevel),
    },
  };
}

export async function queryCat17Providers(params: {
  state?: string;
  providerType?: string;
  q?: string;
  page?: number;
  limit?: number;
}): Promise<{
  items: ServiceProviderDTO[];
  pagination: PaginationMeta;
  facets: { states: string[]; providerTypes: string[] };
}> {
  await connectToDatabase();

  const page = Math.max(1, Math.floor(params.page ?? 1));
  const limit = Math.min(48, Math.max(1, Math.floor(params.limit ?? 18)));
  const state = normalizeUsStateFilter(params.state);

  const conditions: Record<string, unknown>[] = [{ primaryCategory: "17" }];
  if (state) conditions.push({ "geography.state": state });
  if (params.providerType?.trim()) {
    conditions.push({ providerType: params.providerType.trim() });
  }
  if (params.q?.trim()) {
    const rx = new RegExp(escapeRegex(params.q.trim()), "i");
    conditions.push({
      $or: [{ name: rx }, { "geography.city": rx }, { notes: rx }],
    });
  }

  const mongoFilter = conditions.length === 1 ? conditions[0] : { $and: conditions };

  const [total, rawDocs, distinctStates, distinctTypes] = await Promise.all([
    ServiceProviderModel.countDocuments(mongoFilter),
    ServiceProviderModel.find(mongoFilter)
      .sort({ "geography.state": 1, providerType: 1, name: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    ServiceProviderModel.distinct("geography.state", { primaryCategory: "17" }),
    ServiceProviderModel.distinct("providerType", { primaryCategory: "17" }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    items: (rawDocs as Array<Record<string, unknown>>).map((doc) => {
      const geo = (doc.geography ?? {}) as Record<string, unknown>;
      return {
        id: String(doc._id),
        canonicalKey: String(doc.canonicalKey),
        sourceKey: String(doc.sourceKey),
        parentCanonicalKeys: Array.isArray(doc.parentCanonicalKeys)
          ? doc.parentCanonicalKeys.map(String)
          : [],
        primaryCategory: String(doc.primaryCategory),
        name: String(doc.name),
        providerType: String(doc.providerType),
        sourceClassification: doc.sourceClassification as SourceClassification,
        status: (doc.status as ServiceProviderDTO["status"]) ?? "open",
        geography: {
          state: String(geo.state ?? ""),
          county: typeof geo.county === "string" ? geo.county : null,
          city: typeof geo.city === "string" ? geo.city : null,
          zip: typeof geo.zip === "string" ? geo.zip : null,
          address: typeof geo.address === "string" ? geo.address : null,
        },
        phone: typeof doc.phone === "string" ? doc.phone : null,
        notes: typeof doc.notes === "string" ? doc.notes : null,
        officialUrl: String(doc.officialUrl ?? ""),
        lastVerifiedAt: doc.lastVerifiedAt
          ? new Date(String(doc.lastVerifiedAt)).toISOString()
          : "",
      };
    }),
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
    facets: {
      states: (distinctStates as string[]).filter(Boolean).sort(),
      providerTypes: (distinctTypes as string[]).filter(Boolean).sort(),
    },
  };
}

export async function queryCat17AlertsAndFunding(params: {
  agencySlug?: string;
  q?: string;
  page?: number;
  limit?: number;
}): Promise<{
  alerts: PolicyAlertDTO[];
  pagination: PaginationMeta;
  agencies: string[];
  alnFunding: AlnFundingDTO[];
}> {
  await connectToDatabase();

  const page = Math.max(1, Math.floor(params.page ?? 1));
  const limit = Math.min(48, Math.max(1, Math.floor(params.limit ?? 12)));

  const conditions: Record<string, unknown>[] = [{ primaryCategory: "17" }];
  if (params.agencySlug?.trim()) {
    conditions.push({ agencySlug: params.agencySlug.trim() });
  }
  if (params.q?.trim()) {
    const rx = new RegExp(escapeRegex(params.q.trim()), "i");
    conditions.push({ $or: [{ title: rx }, { abstractText: rx }] });
  }
  const mongoFilter = conditions.length === 1 ? conditions[0] : { $and: conditions };

  const [total, rawAlerts, distinctAgencies, rawAlns] = await Promise.all([
    PolicyChangeAlertModel.countDocuments(mongoFilter),
    PolicyChangeAlertModel.find(mongoFilter)
      .sort({ publicationDate: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    PolicyChangeAlertModel.distinct("agencySlug", { primaryCategory: "17" }),
    AlnFundingHistoryModel.find({ primaryCategory: "17" })
      .sort({ obligatedAmountUsd: -1 })
      .lean(),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    alerts: (rawAlerts as Array<Record<string, unknown>>).map((a) => ({
      id: String(a._id),
      documentNumber: String(a.documentNumber),
      agencySlug: String(a.agencySlug),
      primaryCategory: String(a.primaryCategory ?? "17"),
      title: String(a.title),
      publicationDate: a.publicationDate
        ? new Date(String(a.publicationDate)).toISOString()
        : "",
      abstractText:
        typeof a.abstractText === "string"
          ? cleanDisplaySummary(a.abstractText)
          : null,
      htmlUrl: String(a.htmlUrl),
      sourceKey: String(a.sourceKey ?? ""),
      lastVerifiedAt: a.lastVerifiedAt
        ? new Date(String(a.lastVerifiedAt)).toISOString()
        : "",
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
    agencies: (distinctAgencies as string[]).filter(Boolean).sort(),
    alnFunding: (rawAlns as Array<Record<string, unknown>>).map((x) => ({
      id: String(x._id),
      aln: String(x.aln),
      fiscalYear: Number(x.fiscalYear ?? 2026),
      programName: String(x.programName),
      primaryCategory: String(x.primaryCategory ?? "17"),
      obligatedAmountUsd: Number(x.obligatedAmountUsd ?? 0),
      sourceKey: String(x.sourceKey ?? ""),
      lastVerifiedAt: x.lastVerifiedAt
        ? new Date(String(x.lastVerifiedAt)).toISOString()
        : "",
    })),
  };
}

export interface LiveFemaDeclarationMatch {
  disasterNumber: number;
  declarationCode: string;
  state: string;
  incidentType: string;
  title: string;
  designatedArea: string;
  declarationDate: string;
  iaDeclared: boolean;
  paDeclared: boolean;
  ihpCapUsd: number;
  femaUrl: string;
}

export interface LiveCpscRecallMatch {
  recallNumber: string;
  recallDate: string;
  title: string;
  url: string;
}

export interface Cat17DisasterRecallLookupResult {
  stateCode: string;
  statePortal: StateCommunityPortal | null;
  femaLive: boolean;
  femaDeclarations: LiveFemaDeclarationMatch[];
  cpscLive: boolean;
  cpscRecalls: LiveCpscRecallMatch[];
}

export async function lookupCat17DisasterAndRecalls(params: {
  state: string;
  county?: string;
  recallProduct?: string;
  fetchLiveExternal?: boolean;
}): Promise<Cat17DisasterRecallLookupResult> {
  const stateCode = normalizeUsStateFilter(params.state) || "FL";
  const statePortal =
    STATE_COMMUNITY_PORTALS.find((s) => s.state === stateCode) ?? null;

  const femaDeclarations: LiveFemaDeclarationMatch[] = [];
  let femaLive = false;
  let cpscRecalls: LiveCpscRecallMatch[] = [];
  let cpscLive = false;

  if (params.fetchLiveExternal !== false) {
    const countyRx = params.county?.trim()
      ? new RegExp(escapeRegex(params.county.trim()), "i")
      : null;

    try {
      const femaUrl = `https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries?$filter=state%20eq%20'${stateCode}'&$orderby=declarationDate%20desc&$top=15`;
      const femaRes = await fetchJsonWithRetry<{
        DisasterDeclarationsSummaries?: Array<{
          disasterNumber?: number;
          femaDeclarationString?: string;
          state?: string;
          incidentType?: string;
          declarationTitle?: string;
          designatedArea?: string;
          declarationDate?: string;
          iaProgramDeclared?: boolean;
          paProgramDeclared?: boolean;
        }>;
      }>(femaUrl, { timeoutMs: 8000, retries: 1 });

      const seenDr = new Set<number>();
      for (const r of femaRes.DisasterDeclarationsSummaries ?? []) {
        if (!r.disasterNumber) continue;
        if (countyRx && r.designatedArea && !countyRx.test(r.designatedArea)) continue;
        if (seenDr.has(r.disasterNumber)) continue;
        seenDr.add(r.disasterNumber);

        const dt = r.declarationDate ? new Date(r.declarationDate) : null;
        const fy27 = dt && dt >= new Date("2026-10-01T00:00:00.000Z");
        femaDeclarations.push({
          disasterNumber: r.disasterNumber,
          declarationCode: r.femaDeclarationString ?? `DR-${r.disasterNumber}-${stateCode}`,
          state: stateCode,
          incidentType: String(r.incidentType ?? "Disaster"),
          title: String(r.declarationTitle ?? ""),
          designatedArea: String(r.designatedArea ?? stateCode),
          declarationDate: r.declarationDate ? r.declarationDate.slice(0, 10) : "",
          iaDeclared: Boolean(r.iaProgramDeclared),
          paDeclared: Boolean(r.paProgramDeclared),
          ihpCapUsd: fy27 ? 46400 : 44800,
          femaUrl: `https://www.fema.gov/disaster/${r.disasterNumber}`,
        });
        if (femaDeclarations.length >= 4) break;
      }
      femaLive = femaDeclarations.length > 0;
    } catch {
      femaLive = false;
    }

    const prod = (params.recallProduct || "smoke").trim();
    try {
      const cpscUrl = `https://www.saferproducts.gov/RestWebServices/Recall?format=json&ProductName=${encodeURIComponent(
        prod
      )}`;
      const cpscRes = await fetchJsonWithRetry<
        Array<{
          RecallNumber?: string;
          RecallDate?: string;
          Title?: string;
          Description?: string;
          URL?: string;
        }>
      >(cpscUrl, { timeoutMs: 8000, retries: 1 });

      if (Array.isArray(cpscRes)) {
        cpscRecalls = cpscRes.slice(0, 3).map((x) => ({
          recallNumber: String(x.RecallNumber ?? ""),
          recallDate: x.RecallDate ? String(x.RecallDate).slice(0, 10) : "",
          title: String(x.Title ?? x.Description ?? "CPSC Product Recall").slice(0, 140),
          url: String(x.URL ?? "https://www.saferproducts.gov/"),
        }));
        cpscLive = cpscRecalls.length > 0;
      }
    } catch {
      cpscLive = false;
    }
  }

  return {
    stateCode,
    statePortal,
    femaLive,
    femaDeclarations,
    cpscLive,
    cpscRecalls,
  };
}
