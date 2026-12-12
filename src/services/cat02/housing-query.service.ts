import { normalizeUsStateFilter } from "@/config/geography/us-states";
import { connectToDatabase } from "@/lib/db/mongodb";
import { cleanDisplaySummary } from "@/lib/formatting/display";
import type { Cat02QueryFilters } from "@/lib/validation/cat02-query-params";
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

const CAT02_SYNONYMS: Array<{ match: RegExp; expansions: string[] }> = [
  { match: /\bsection 8\b|\bvoucher\b/i, expansions: ["HCV", "14.871"] },
  { match: /\bpublic housing\b/i, expansions: ["14.850", "PHA"] },
  { match: /\bforeclosure\b|\bmortgage\b/i, expansions: ["Loss Mitigation", "Counseling", "14.169"] },
  { match: /\bfirst[- ]time\b|\bhomebuyer\b|\bdown payment\b/i, expansions: ["HFA", "502", "GNND"] },
  { match: /\bshelter\b|\bhomeless\b|\bevict/i, expansions: ["CoC", "ESG", "14.267", "14.231"] },
  { match: /\bsenior\b|\belderly\b/i, expansions: ["202", "504"] },
  { match: /\brural\b|\busda\b/i, expansions: ["USDA", "515", "502", "504"] },
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildSearchCondition(rawQ: string): Record<string, unknown> | null {
  const q = rawQ.trim();
  if (!q) return null;

  const terms = new Set<string>([q]);
  for (const entry of CAT02_SYNONYMS) {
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
    benefitAmount:
      benefit && typeof benefit.displayText === "string"
        ? {
            displayText: benefit.displayText,
            minAmount: typeof benefit.minAmount === "number" ? benefit.minAmount : null,
            maxAmount: typeof benefit.maxAmount === "number" ? benefit.maxAmount : null,
            kind: (benefit.kind as BenefitAmount["kind"]) ?? "variable",
          }
        : null,
    dates: {
      openDate: dates.openDate ? new Date(String(dates.openDate)).toISOString() : null,
      closeDate: dates.closeDate ? new Date(String(dates.closeDate)).toISOString() : null,
      isOngoing: Boolean(dates.isOngoing),
      renewalPeriod: typeof dates.renewalPeriod === "string" ? dates.renewalPeriod : null,
    },
    status: doc.status as OpportunityStatus,
    officialApplicationUrl:
      typeof doc.officialApplicationUrl === "string" ? doc.officialApplicationUrl : null,
    officialSourceUrl: String(doc.officialSourceUrl),
    keyFacts: Array.isArray(doc.keyFacts)
      ? doc.keyFacts.map((kf: Record<string, unknown>) => ({
          label: String(kf.label),
          value: String(kf.value),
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

export interface Cat02OverviewStats {
  opportunitiesTotal: number;
  programmesCount: number;
  openGrantsCount: number;
  stateHfaCount: number;
  providersCount: number;
  alertsCount: number;
  fy26ObligatedUsdTotal: number;
}

export async function getCat02OverviewStats(): Promise<Cat02OverviewStats> {
  await connectToDatabase();

  const [
    opportunitiesTotal,
    programmesCount,
    openGrantsCount,
    stateHfaCount,
    providersCount,
    alertsCount,
    alnTotals,
  ] = await Promise.all([
    OpportunityModel.countDocuments({ primaryCategory: "02" }),
    OpportunityModel.countDocuments({ primaryCategory: "02", entityType: "programme" }),
    OpportunityModel.countDocuments({
      primaryCategory: "02",
      entityType: "opportunity",
      status: { $in: ["open", "upcoming"] },
    }),
    OpportunityModel.countDocuments({
      primaryCategory: "02",
      sourceKey: "state_hfa_cat02",
    }),
    ServiceProviderModel.countDocuments({ primaryCategory: "02" }),
    PolicyChangeAlertModel.countDocuments({ primaryCategory: "02" }),
    AlnFundingHistoryModel.aggregate([
      { $match: { primaryCategory: "02" } },
      { $group: { _id: null, total: { $sum: "$obligatedAmountUsd" } } },
    ]),
  ]);

  return {
    opportunitiesTotal,
    programmesCount,
    openGrantsCount,
    stateHfaCount,
    providersCount,
    alertsCount,
    fy26ObligatedUsdTotal: Number(alnTotals[0]?.total ?? 0),
  };
}

export async function queryCat02Opportunities(
  rawFilters: Partial<Cat02QueryFilters>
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
  const excludeLoans = Boolean(rawFilters.excludeLoans);
  const sortMode = rawFilters.sort ?? "best";

  const baseCategoryFilter: Record<string, unknown> = {
    primaryCategory: "02",
  };

  const conditions: Record<string, unknown>[] = [baseCategoryFilter];

  if (!includeClosed) {
    conditions.push({ status: { $ne: "closed" } });
  }
  if (excludeLoans) {
    conditions.push({ isLoanNotGrant: { $ne: true } });
  }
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
  if (rawFilters.assistanceType) conditions.push({ assistanceType: rawFilters.assistanceType });
  if (rawFilters.audience) conditions.push({ audienceTypes: rawFilters.audience });

  const searchCondition = rawFilters.q ? buildSearchCondition(rawFilters.q) : null;
  if (searchCondition) conditions.push(searchCondition);

  const matchQuery = conditions.length === 1 ? conditions[0] : { $and: conditions };

  const sortStage: Record<string, 1 | -1> =
    sortMode === "deadline"
      ? { statusRank: 1, hasCloseDate: -1, "dates.closeDate": 1, levelRank: 1, title: 1 }
      : sortMode === "benefit"
        ? { hasMaxAmount: -1, "benefitAmount.maxAmount": -1, statusRank: 1, title: 1 }
        : sortMode === "recent"
          ? { lastVerifiedAt: -1, statusRank: 1, title: 1 }
          : { statusRank: 1, ownershipRank: 1, levelRank: 1, "dates.closeDate": 1, title: 1 };

  const [aggResult, totalAll, totalActive, closedCount, facetAgg] = await Promise.all([
    OpportunityModel.aggregate([
      { $match: matchQuery },
      {
        $addFields: {
          statusRank: {
            $switch: {
              branches: [
                { case: { $eq: ["$status", "open"] }, then: 0 },
                { case: { $eq: ["$status", "upcoming"] }, then: 1 },
                { case: { $eq: ["$status", "ongoing"] }, then: 2 },
                { case: { $eq: ["$status", "waitlist_closed"] }, then: 3 },
              ],
              default: 4,
            },
          },
          ownershipRank: {
            $switch: {
              branches: [
                { case: { $eq: ["$fieldOwnership", "merged"] }, then: 0 },
                { case: { $eq: ["$fieldOwnership", "curated"] }, then: 1 },
              ],
              default: 2,
            },
          },
          levelRank: {
            $switch: {
              branches: [
                { case: { $eq: ["$geography.level", "federal"] }, then: 0 },
                { case: { $eq: ["$geography.level", "state"] }, then: 1 },
                { case: { $eq: ["$geography.level", "county"] }, then: 2 },
              ],
              default: 3,
            },
          },
          hasCloseDate: { $cond: [{ $ne: ["$dates.closeDate", null] }, 1, 0] },
          hasMaxAmount: { $cond: [{ $gt: ["$benefitAmount.maxAmount", 0] }, 1, 0] },
        },
      },
      { $sort: sortStage },
      {
        $facet: {
          items: [{ $skip: (page - 1) * limit }, { $limit: limit }],
          totalCount: [{ $count: "count" }],
        },
      },
    ]),
    OpportunityModel.countDocuments(baseCategoryFilter),
    OpportunityModel.countDocuments({ ...baseCategoryFilter, status: { $ne: "closed" } }),
    OpportunityModel.countDocuments({ ...baseCategoryFilter, status: "closed" }),
    OpportunityModel.aggregate([
      { $match: baseCategoryFilter },
      {
        $facet: {
          bySubsection: [{ $group: { _id: "$subsection", count: { $sum: 1 } } }, { $sort: { count: -1 } }],
          byEntityType: [{ $group: { _id: "$entityType", count: { $sum: 1 } } }, { $sort: { count: -1 } }],
          byLevel: [{ $group: { _id: "$geography.level", count: { $sum: 1 } } }, { $sort: { count: -1 } }],
          byAssistanceType: [{ $group: { _id: "$assistanceType", count: { $sum: 1 } } }, { $sort: { count: -1 } }],
        },
      },
    ]),
  ]);

  const rawItems = (aggResult[0]?.items ?? []) as Record<string, unknown>[];
  const total = Number(aggResult[0]?.totalCount?.[0]?.count ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const f = (facetAgg[0] ?? {}) as Record<string, Array<{ _id: string; count: number }>>;

  return {
    items: rawItems.map(serializeListItem),
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
    facets: {
      totalAll,
      totalActive,
      closedCount,
      bySubsection: (f.bySubsection ?? []).map((x) => ({ value: x._id, count: x.count })),
      byEntityType: (f.byEntityType ?? []).map((x) => ({ value: x._id, count: x.count })),
      byLevel: (f.byLevel ?? []).map((x) => ({ value: x._id, count: x.count })),
      byAssistanceType: (f.byAssistanceType ?? []).map((x) => ({ value: x._id, count: x.count })),
    },
  };
}

export async function queryCat02Providers(params: {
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

  const conditions: Record<string, unknown>[] = [{ primaryCategory: "02" }];
  if (state) conditions.push({ "geography.state": state });
  if (params.providerType) conditions.push({ providerType: params.providerType });
  if (params.q && params.q.trim()) {
    const rx = new RegExp(escapeRegex(params.q.trim()), "i");
    conditions.push({
      $or: [
        { name: rx },
        { "geography.city": rx },
        { "geography.county": rx },
        { "geography.zip": rx },
        { "geography.address": rx },
        { providerType: rx },
        { notes: rx },
      ],
    });
  }

  const filter = conditions.length === 1 ? conditions[0] : { $and: conditions };

  const [docs, total, states, providerTypes] = await Promise.all([
    ServiceProviderModel.find(filter)
      .sort({ "geography.state": 1, providerType: 1, name: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    ServiceProviderModel.countDocuments(filter),
    ServiceProviderModel.distinct("geography.state", { primaryCategory: "02" }),
    ServiceProviderModel.distinct("providerType", { primaryCategory: "02" }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    items: (docs as unknown as Array<Record<string, unknown>>).map((p) => {
      const pGeo = (p.geography ?? {}) as Record<string, unknown>;
      return {
        id: String(p._id),
        canonicalKey: String(p.canonicalKey),
        sourceKey: String(p.sourceKey),
        parentCanonicalKeys: Array.isArray(p.parentCanonicalKeys)
          ? p.parentCanonicalKeys.map(String)
          : [],
        primaryCategory: String(p.primaryCategory),
        name: String(p.name),
        providerType: String(p.providerType),
        sourceClassification: p.sourceClassification as SourceClassification,
        status: p.status as ServiceProviderDTO["status"],
        geography: {
          state: String(pGeo.state ?? ""),
          county: typeof pGeo.county === "string" ? pGeo.county : null,
          city: typeof pGeo.city === "string" ? pGeo.city : null,
          zip: typeof pGeo.zip === "string" ? pGeo.zip : null,
          address: typeof pGeo.address === "string" ? pGeo.address : null,
        },
        phone: typeof p.phone === "string" ? p.phone : null,
        notes: typeof p.notes === "string" ? p.notes : null,
        officialUrl: String(p.officialUrl),
        lastVerifiedAt: new Date(String(p.lastVerifiedAt)).toISOString(),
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
      states: (states as string[]).sort(),
      providerTypes: (providerTypes as string[]).sort(),
    },
  };
}

export async function queryCat02AlertsAndFunding(params: {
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

  const conditions: Record<string, unknown>[] = [{ primaryCategory: "02" }];
  if (params.agencySlug) conditions.push({ agencySlug: params.agencySlug });
  if (params.q && params.q.trim()) {
    const rx = new RegExp(escapeRegex(params.q.trim()), "i");
    conditions.push({ $or: [{ title: rx }, { abstractText: rx }, { agencySlug: rx }] });
  }

  const filter = conditions.length === 1 ? conditions[0] : { $and: conditions };

  const [alertsRaw, total, agencies, alnRaw] = await Promise.all([
    PolicyChangeAlertModel.find(filter)
      .sort({ publicationDate: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    PolicyChangeAlertModel.countDocuments(filter),
    PolicyChangeAlertModel.distinct("agencySlug", { primaryCategory: "02" }),
    AlnFundingHistoryModel.find({ primaryCategory: "02" })
      .sort({ obligatedAmountUsd: -1 })
      .lean(),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    alerts: (alertsRaw as unknown as Array<Record<string, unknown>>).map((al) => ({
      id: String(al._id),
      documentNumber: String(al.documentNumber),
      agencySlug: String(al.agencySlug),
      primaryCategory: String(al.primaryCategory),
      title: String(al.title),
      publicationDate: new Date(String(al.publicationDate)).toISOString(),
      abstractText: typeof al.abstractText === "string" ? al.abstractText : null,
      htmlUrl: String(al.htmlUrl),
      sourceKey: String(al.sourceKey),
      lastVerifiedAt: new Date(String(al.lastVerifiedAt)).toISOString(),
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
    agencies: (agencies as string[]).sort(),
    alnFunding: (alnRaw as unknown as Array<Record<string, unknown>>).map((a) => ({
      id: String(a._id),
      aln: String(a.aln),
      fiscalYear: Number(a.fiscalYear),
      programName: String(a.programName),
      primaryCategory: String(a.primaryCategory),
      obligatedAmountUsd: Number(a.obligatedAmountUsd),
      sourceKey: String(a.sourceKey),
      lastVerifiedAt: new Date(String(a.lastVerifiedAt)).toISOString(),
    })),
  };
}
