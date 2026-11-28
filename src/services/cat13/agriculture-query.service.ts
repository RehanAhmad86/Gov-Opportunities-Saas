import { normalizeUsStateFilter } from "@/config/geography/us-states";
import { connectToDatabase } from "@/lib/db/mongodb";
import { cleanDisplaySummary } from "@/lib/formatting/display";
import type { Cat13QueryFilters } from "@/lib/validation/cat13-query-params";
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

const CAT13_SYNONYMS: Array<{ match: RegExp; expansions: string[] }> = [
  {
    match: /\beqip\b|\bhigh tunnel\b|\bhoop house\b|\birrigation\b|\bnrcs\b/i,
    expansions: ["10.912", "10.924", "EQIP", "NRCS", "Cost-Share"],
  },
  {
    match: /\bloan\b|\bmicroloan\b|\bfarm ownership\b|\byouth loan\b/i,
    expansions: ["10.406", "10.407", "10.404", "FSA Loan", "Microloan"],
  },
  {
    match: /\bscbgp\b|\bspecialty crop\b|\borganic\b|\bsare\b/i,
    expansions: ["10.170", "10.171", "10.215", "SARE", "SCBGP"],
  },
  {
    match: /\bdisaster\b|\bdrought\b|\blfp\b|\belap\b|\blivestock\b|\bemergency\b/i,
    expansions: ["10.089", "10.091", "10.404", "10.054", "Secretarial Disaster"],
  },
  {
    match: /\breap\b|\bvapg\b|\bcrp\b|\barc\b|\bplc\b/i,
    expansions: ["10.069", "10.113", "REAP", "VAPG", "CRP"],
  },
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildSearchCondition(rawQ: string): Record<string, unknown> | null {
  const q = rawQ.trim();
  if (!q) return null;

  const terms = new Set<string>([q]);
  for (const entry of CAT13_SYNONYMS) {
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

export interface Cat13OverviewStats {
  opportunitiesTotal: number;
  grantsAndCostShareCount: number;
  fsaLoansCount: number;
  disasterTriggersCount: number;
  providersCount: number;
  alertsCount: number;
  fy26ObligatedUsdTotal: number;
}

export async function getCat13OverviewStats(): Promise<Cat13OverviewStats> {
  await connectToDatabase();

  const [
    opportunitiesTotal,
    grantsAndCostShareCount,
    fsaLoansCount,
    disasterTriggersCount,
    providersCount,
    alertsCount,
    alnTotals,
  ] = await Promise.all([
    OpportunityModel.countDocuments({ primaryCategory: "13", status: { $ne: "closed" } }),
    OpportunityModel.countDocuments({
      primaryCategory: "13",
      isLoanNotGrant: { $ne: true },
      status: { $ne: "closed" },
    }),
    OpportunityModel.countDocuments({
      primaryCategory: "13",
      isLoanNotGrant: true,
      status: { $ne: "closed" },
    }),
    OpportunityModel.countDocuments({
      primaryCategory: "13",
      subsection: "crop_disaster_relief",
      status: { $ne: "closed" },
    }),
    ServiceProviderModel.countDocuments({ primaryCategory: "13" }),
    PolicyChangeAlertModel.countDocuments({ primaryCategory: "13" }),
    AlnFundingHistoryModel.aggregate([
      { $match: { primaryCategory: "13" } },
      { $group: { _id: null, total: { $sum: "$obligatedAmountUsd" } } },
    ]),
  ]);

  return {
    opportunitiesTotal,
    grantsAndCostShareCount,
    fsaLoansCount,
    disasterTriggersCount,
    providersCount,
    alertsCount,
    fy26ObligatedUsdTotal: Number(alnTotals[0]?.total ?? 0),
  };
}

export async function queryCat13Opportunities(
  rawFilters: Partial<Cat13QueryFilters>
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
  const sortMode = rawFilters.sort ?? "best";

  const baseCategoryFilter: Record<string, unknown> = { primaryCategory: "13" };
  const conditions: Record<string, unknown>[] = [baseCategoryFilter];

  if (!includeClosed) conditions.push({ status: { $ne: "closed" } });
  if (state) {
    conditions.push(
      stateOnly
        ? { "geography.states": state }
        : { "geography.states": { $in: [state, "ALL"] } }
    );
  }
  if (rawFilters.subsection) conditions.push({ subsection: rawFilters.subsection });
  if (rawFilters.fundingInstrument) {
    conditions.push({
      "categorySpecificData.fundingInstrument": rawFilters.fundingInstrument,
    });
  }
  if (rawFilters.producerType) {
    conditions.push({
      "categorySpecificData.eligibleProducerTypes": rawFilters.producerType,
    });
  }
  if (rawFilters.entityType) conditions.push({ entityType: rawFilters.entityType });
  if (rawFilters.level) conditions.push({ "geography.level": rawFilters.level });
  if (rawFilters.audience) conditions.push({ audienceTypes: rawFilters.audience });
  if (rawFilters.loansOnly) {
    conditions.push({ isLoanNotGrant: true });
  } else if (rawFilters.grantsAndCostShareOnly) {
    conditions.push({ isLoanNotGrant: { $ne: true } });
  }
  if (rawFilters.disasterReliefOnly) {
    conditions.push({ subsection: "crop_disaster_relief" });
  }
  if (rawFilters.requiresFsaFarmNumberOnly) {
    conditions.push({
      "categorySpecificData.farmProgramRequirements.requiresFsaFarmNumber": true,
    });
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
      _grantFirst: { $cond: ["$isLoanNotGrant", 1, 0] },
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
      sortStage = { _statusRank: 1, _grantFirst: 1, _scopeRank: 1, title: 1 };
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
    OpportunityModel.countDocuments({ primaryCategory: "13", status: "closed" }),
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

export async function queryCat13Providers(params: {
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

  const conditions: Record<string, unknown>[] = [{ primaryCategory: "13" }];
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
    ServiceProviderModel.distinct("geography.state", { primaryCategory: "13" }),
    ServiceProviderModel.distinct("providerType", { primaryCategory: "13" }),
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

export async function queryCat13AlertsAndFunding(params: {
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

  const conditions: Record<string, unknown>[] = [{ primaryCategory: "13" }];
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
    PolicyChangeAlertModel.distinct("agencySlug", { primaryCategory: "13" }),
    AlnFundingHistoryModel.find({ primaryCategory: "13" })
      .sort({ obligatedAmountUsd: -1 })
      .lean(),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    alerts: (rawAlerts as Array<Record<string, unknown>>).map((a) => ({
      id: String(a._id),
      documentNumber: String(a.documentNumber),
      agencySlug: String(a.agencySlug),
      primaryCategory: String(a.primaryCategory ?? "13"),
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
      primaryCategory: String(x.primaryCategory ?? "13"),
      obligatedAmountUsd: Number(x.obligatedAmountUsd ?? 0),
      sourceKey: String(x.sourceKey ?? ""),
      lastVerifiedAt: x.lastVerifiedAt
        ? new Date(String(x.lastVerifiedAt)).toISOString()
        : "",
    })),
  };
}
