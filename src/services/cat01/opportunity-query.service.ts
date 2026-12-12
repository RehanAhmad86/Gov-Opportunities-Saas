import { cache } from "react";
import { cacheLife } from "next/cache";
import { connectToDatabase } from "@/lib/db/mongodb";
import { cleanDisplaySummary } from "@/lib/formatting/display";
import {
  isOpportunityIndexable,
  OPPORTUNITY_INDEXABILITY_PROJECTION,
  type OpportunityIndexabilityInput,
} from "@/lib/seo/indexability";
import { normalizeUsStateFilter } from "@/config/geography/us-states";
import { AlnFundingHistoryModel } from "@/models/AlnFundingHistory";
import { OpportunityModel } from "@/models/Opportunity";
import { PolicyChangeAlertModel } from "@/models/PolicyChangeAlert";
import { ServiceProviderModel } from "@/models/ServiceProvider";
import type {
  AlnFundingDTO,
  Cat01FacetCounts,
  Cat01QueryFilters,
  OpportunityDetailDTO,
  OpportunityListItemDTO,
  PaginationMeta,
  PolicyAlertDTO,
  ServiceProviderDTO,
} from "@/types/cat01-discovery";
import type {
  AssistanceType,
  AudienceType,
  EntityType,
  GeoScope,
  GovLevel,
  OpportunityStatus,
  SourceClassification,
} from "@/types/ingestion";

const SYNONYM_MAP: Array<{ match: RegExp; expansions: string[] }> = [
  { match: /\bfood stamps?\b|\bebt\b|\bgroceries\b/i, expansions: ["SNAP"] },
  { match: /\bwelfare\b|\bcash aid\b/i, expansions: ["TANF"] },
  { match: /\butility\b|\belectric\b|\bheating\b|\bgas bill\b/i, expansions: ["LIHEAP"] },
  { match: /\bdisaster\b|\bhurricane\b|\bflood\b|\bstorm\b/i, expansions: ["FEMA", "IHP"] },
  { match: /\bchild tax\b|\bearned income\b|\btax refund\b/i, expansions: ["EITC", "CTC"] },
  { match: /\bformula\b|\bpregnant\b|\binfant\b/i, expansions: ["WIC"] },
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildSearchCondition(rawQ: string): Record<string, unknown> | null {
  const q = rawQ.trim();
  if (!q) return null;

  const terms = new Set<string>([q]);
  for (const entry of SYNONYM_MAP) {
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
    summary: cleanDisplaySummary(
      typeof doc.summary === "string" ? doc.summary : null
    ),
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
            kind: (benefit.kind as OpportunityListItemDTO["benefitAmount"] extends infer B
              ? B extends { kind: infer K }
                ? K
                : never
              : never) ?? "variable",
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
      : new Date().toISOString(),
  };
}

export async function queryCat01Opportunities(
  rawFilters: Partial<Cat01QueryFilters>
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

  const baseCategoryFilter: Record<string, unknown> = {
    primaryCategory: "01",
  };

  const conditions: Record<string, unknown>[] = [baseCategoryFilter];

  if (!includeClosed) {
    conditions.push({ status: { $ne: "closed" } });
  }

  if (state) {
    conditions.push(
      stateOnly
        ? { "geography.states": state }
        : { "geography.states": { $in: [state, "ALL"] } }
    );
  }

  if (rawFilters.subsection) {
    conditions.push({ subsection: rawFilters.subsection });
  }
  if (rawFilters.entityType) {
    conditions.push({ entityType: rawFilters.entityType });
  }
  if (rawFilters.level) {
    conditions.push({ "geography.level": rawFilters.level });
  }
  if (rawFilters.assistanceType) {
    conditions.push({ assistanceType: rawFilters.assistanceType });
  }
  if (rawFilters.audience) {
    conditions.push({ audienceTypes: rawFilters.audience });
  }

  const searchCondition = rawFilters.q ? buildSearchCondition(rawFilters.q) : null;
  if (searchCondition) {
    conditions.push(searchCondition);
  }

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

export const getPublicOpportunityMetadataBySlug = cache(
  async (slug: string): Promise<OpportunityIndexabilityInput | null> => {
    "use cache";
    cacheLife("hours");
    await connectToDatabase();
    const doc = (await OpportunityModel.findOne(
      { slug },
      OPPORTUNITY_INDEXABILITY_PROJECTION
    ).lean()) as OpportunityIndexabilityInput | null;
    if (!doc) return null;
    return JSON.parse(JSON.stringify(doc)) as OpportunityIndexabilityInput;
  }
);

export async function getCat01OpportunityBySlug(
  slug: string
): Promise<OpportunityDetailDTO | null> {
  await connectToDatabase();

  const doc = (await OpportunityModel.findOne({ slug }).lean()) as Record<
    string,
    unknown
  > | null;
  if (!doc) return null;

  const baseItem = serializeListItem(doc);
  const catData =
    doc.categorySpecificData && typeof doc.categorySpecificData === "object"
      ? (doc.categorySpecificData as Record<string, unknown>)
      : null;

  const aln = typeof catData?.aln === "string" ? catData.aln : null;

  const [providersRaw, alnRaw, alertsRaw] = await Promise.all([
    ServiceProviderModel.find({ parentCanonicalKeys: baseItem.canonicalKey })
      .sort({ "geography.state": 1, name: 1 })
      .limit(40)
      .lean(),
    aln
      ? AlnFundingHistoryModel.find({ aln }).sort({ fiscalYear: -1 }).lean()
      : Promise.resolve([]),
    PolicyChangeAlertModel.find({ primaryCategory: baseItem.primaryCategory })
      .sort({ publicationDate: -1 })
      .limit(4)
      .lean(),
  ]);

  const linkedProviders: ServiceProviderDTO[] = (
    providersRaw as unknown as Array<Record<string, unknown>>
  ).map((p) => {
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
      lastVerifiedAt: p.lastVerifiedAt
        ? new Date(String(p.lastVerifiedAt)).toISOString()
        : new Date().toISOString(),
    };
  });

  const alnFunding: AlnFundingDTO[] = (
    alnRaw as unknown as Array<Record<string, unknown>>
  ).map((a) => ({
    id: String(a._id),
    aln: String(a.aln),
    fiscalYear: Number(a.fiscalYear),
    programName: String(a.programName),
    primaryCategory: String(a.primaryCategory),
    obligatedAmountUsd: Number(a.obligatedAmountUsd),
    sourceKey: String(a.sourceKey),
    lastVerifiedAt: new Date(String(a.lastVerifiedAt)).toISOString(),
  }));

  const relatedAlerts: PolicyAlertDTO[] = (
    alertsRaw as unknown as Array<Record<string, unknown>>
  ).map((al) => ({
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
  }));

  const elig =
    doc.eligibility && typeof doc.eligibility === "object"
      ? (doc.eligibility as Record<string, unknown>)
      : null;

  return {
    ...baseItem,
    description: typeof doc.description === "string" ? doc.description : null,
    eligibility: elig
      ? {
          summary: typeof elig.summary === "string" ? elig.summary : null,
          criteria: Array.isArray(elig.criteria) ? elig.criteria.map(String) : [],
          incomeRequirements:
            typeof elig.incomeRequirements === "string" ? elig.incomeRequirements : null,
        }
      : null,
    requiredDocuments: Array.isArray(doc.requiredDocuments)
      ? doc.requiredDocuments.map(String)
      : [],
    applicationProcedure: Array.isArray(doc.applicationProcedure)
      ? doc.applicationProcedure.map(String)
      : [],
    structuredTables: Array.isArray(doc.structuredTables)
      ? (doc.structuredTables as OpportunityDetailDTO["structuredTables"])
      : [],
    notices: Array.isArray(doc.notices)
      ? (doc.notices as OpportunityDetailDTO["notices"])
      : [],
    categorySpecificData: catData,
    fplReferenceYear:
      typeof doc.fplReferenceYear === "number" ? doc.fplReferenceYear : null,
    dataQualityStatus:
      doc.dataQualityStatus === "needs_review" ? "needs_review" : "verified",
    updatedAt: doc.updatedAt
      ? new Date(String(doc.updatedAt)).toISOString()
      : undefined,
    linkedProviders,
    alnFunding,
    relatedAlerts,
  };
}

export const getCachedPublicOpportunityDetailBySlug = cache(
  async (slug: string): Promise<OpportunityDetailDTO | null> => {
    "use cache";
    cacheLife("hours");
    const detail = await getCat01OpportunityBySlug(slug);
    return detail ? (JSON.parse(JSON.stringify(detail)) as OpportunityDetailDTO) : null;
  }
);

export interface RelatedIndexableOpportunity {
  slug: string;
  title: string;
  department: string;
  isLoanNotGrant: boolean;
  displayAmount: string | null;
}

export const getCachedRelatedIndexableOpportunities = cache(
  async (params: {
    excludeSlug: string;
    primaryCategory: string;
    department: string;
    states: string[];
    limit?: number;
  }): Promise<RelatedIndexableOpportunity[]> => {
    "use cache";
    cacheLife("hours");

    if (!process.env.MONGODB_URI?.trim()) {
      return [];
    }

    const maxItems = Math.min(6, Math.max(4, params.limit ?? 6));
    await connectToDatabase();

    const orClauses: Array<Record<string, unknown>> = [
      { primaryCategory: params.primaryCategory },
      { department: params.department },
    ];
    if (params.states.length > 0 && !params.states.includes("ALL")) {
      orClauses.push({ "geography.states": { $in: params.states } });
    }

    const docs = (await OpportunityModel.find(
      {
        slug: { $ne: params.excludeSlug },
        $or: orClauses,
      },
      OPPORTUNITY_INDEXABILITY_PROJECTION
    )
      .sort({ dataQualityStatus: 1, lastVerifiedAt: -1, updatedAt: -1 })
      .limit(30)
      .lean()) as unknown as OpportunityIndexabilityInput[];

    const scored: Array<{ item: RelatedIndexableOpportunity; score: number }> =
      [];

    for (const doc of docs) {
      if (!isOpportunityIndexable(doc).indexable) continue;
      let score = 0;
      if (doc.primaryCategory === params.primaryCategory) score += 3;
      if (doc.department === params.department) score += 2;
      if (
        params.states.some((s) =>
          (doc.geography?.states ?? []).includes(s)
        )
      ) {
        score += 1;
      }
      scored.push({
        score,
        item: {
          slug: String(doc.slug),
          title: String(doc.title),
          department: String(doc.department ?? "US Public Agency"),
          isLoanNotGrant: Boolean(doc.isLoanNotGrant),
          displayAmount: doc.benefitAmount?.displayText?.trim() || null,
        },
      });
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, maxItems).map((entry) => entry.item);
  }
);
