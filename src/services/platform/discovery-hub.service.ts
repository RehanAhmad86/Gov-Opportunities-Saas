import { normalizeUsStateFilter } from "@/config/geography/us-states";
import { connectToDatabase } from "@/lib/db/mongodb";
import { cleanDisplaySummary } from "@/lib/formatting/display";
import type {
  FinderGoalKey,
  FinderQueryFilters,
} from "@/lib/validation/platform-query-params";
import { AlnFundingHistoryModel } from "@/models/AlnFundingHistory";
import { OpportunityModel } from "@/models/Opportunity";
import { PolicyChangeAlertModel } from "@/models/PolicyChangeAlert";
import { ServiceProviderModel } from "@/models/ServiceProvider";
import type {
  AlnFundingDTO,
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

const GOAL_TO_CATEGORIES: Record<FinderGoalKey, string[] | null> = {
  all: null,
  cash_food: ["01", "04", "15", "17"],
  housing: ["02", "16", "17"],
  health_care: ["03", "04", "15", "16"],
  education_jobs: ["07", "08", "12", "16"],
  business_ngo_ag: ["10", "11", "13"],
  energy_ev: ["05", "06", "14"],
  legal_disaster: ["09", "17"],
};

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function serializeOpportunity(doc: Record<string, unknown>): OpportunityListItemDTO {
  const geo = (doc.geography ?? {}) as Record<string, unknown>;
  const dates = (doc.dates ?? {}) as Record<string, unknown>;
  const benefit = doc.benefitAmount as BenefitAmount | null | undefined;

  return {
    id: String(doc._id),
    canonicalKey: String(doc.canonicalKey),
    slug: String(doc.slug),
    sourceKey: String(doc.sourceKey ?? ""),
    primaryCategory: String(doc.primaryCategory ?? "01"),
    crossListedCategories: Array.isArray(doc.crossListedCategories)
      ? (doc.crossListedCategories as string[])
      : [],
    subsection: String(doc.subsection ?? ""),
    tags: Array.isArray(doc.tags) ? (doc.tags as string[]) : [],
    entityType: (doc.entityType as EntityType) ?? "programme",
    sourceClassification:
      (doc.sourceClassification as SourceClassification) ?? "government",
    title: String(doc.title ?? ""),
    summary:
      typeof doc.summary === "string" ? cleanDisplaySummary(doc.summary) : null,
    department: String(doc.department ?? ""),
    geography: {
      country: String(geo.country ?? "US"),
      scope: (geo.scope as GeoScope) ?? "nationwide",
      states: Array.isArray(geo.states) ? (geo.states as string[]) : ["ALL"],
      counties: Array.isArray(geo.counties) ? (geo.counties as string[]) : undefined,
      cities: Array.isArray(geo.cities) ? (geo.cities as string[]) : undefined,
      level: (geo.level as GovLevel) ?? "federal",
    },
    audienceTypes: Array.isArray(doc.audienceTypes)
      ? (doc.audienceTypes as AudienceType[])
      : [],
    assistanceType: (doc.assistanceType as AssistanceType) ?? "grant",
    isLoanNotGrant: Boolean(doc.isLoanNotGrant),
    benefitAmount: benefit ?? null,
    dates: {
      openDate: dates.openDate ? new Date(String(dates.openDate)).toISOString() : null,
      closeDate: dates.closeDate ? new Date(String(dates.closeDate)).toISOString() : null,
      isOngoing: Boolean(dates.isOngoing),
      renewalPeriod:
        typeof dates.renewalPeriod === "string" ? dates.renewalPeriod : null,
    },
    status: (doc.status as OpportunityStatus) ?? "open",
    officialApplicationUrl:
      typeof doc.officialApplicationUrl === "string"
        ? doc.officialApplicationUrl
        : null,
    officialSourceUrl: String(doc.officialSourceUrl ?? ""),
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

export async function queryCrossCategoryFinder(
  rawFilters: Partial<FinderQueryFilters>
): Promise<{
  items: OpportunityListItemDTO[];
  pagination: PaginationMeta;
  categoryCounts: Array<{ category: string; count: number }>;
}> {
  await connectToDatabase();

  const page = Math.max(1, Math.floor(rawFilters.page ?? 1));
  const limit = Math.min(36, Math.max(1, Math.floor(rawFilters.limit ?? 18)));
  const state = normalizeUsStateFilter(rawFilters.state);
  const stateOnly = Boolean(rawFilters.stateOnly);
  const goalCats = GOAL_TO_CATEGORIES[rawFilters.goal ?? "all"];

  const conditions: Record<string, unknown>[] = [{ status: { $ne: "closed" } }];

  if (goalCats) {
    conditions.push({ primaryCategory: { $in: goalCats } });
  }
  if (state) {
    conditions.push(
      stateOnly
        ? { "geography.states": state }
        : { "geography.states": { $in: [state, "ALL"] } }
    );
  }
  if (rawFilters.audience) {
    conditions.push({ audienceTypes: rawFilters.audience });
  }
  if (rawFilters.level) {
    conditions.push({ "geography.level": rawFilters.level });
  }
  if (rawFilters.grantsOnly) {
    conditions.push({ isLoanNotGrant: { $ne: true } });
  }
  if (rawFilters.govOnly) {
    conditions.push({ sourceClassification: "government" });
  }
  if (rawFilters.q && rawFilters.q.trim()) {
    const rx = new RegExp(escapeRegex(rawFilters.q.trim()), "i");
    conditions.push({
      $or: [
        { title: rx },
        { summary: rx },
        { department: rx },
        { tags: rx },
      ],
    });
  }

  const filter = conditions.length === 1 ? conditions[0] : { $and: conditions };

  const [total, rawDocs, byCatAgg] = await Promise.all([
    OpportunityModel.countDocuments(filter),
    OpportunityModel.find(filter)
      .sort({
        "geography.scope": 1,
        "benefitAmount.maxAmount": -1,
        lastVerifiedAt: -1,
      })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    OpportunityModel.aggregate([
      { $match: filter },
      { $group: { _id: "$primaryCategory", count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    items: (rawDocs as Array<Record<string, unknown>>).map(serializeOpportunity),
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
    categoryCounts: (byCatAgg as Array<{ _id: string; count: number }>).map(
      (c) => ({
        category: String(c._id),
        count: Number(c.count),
      })
    ),
  };
}

export async function queryAllServiceProviders(params: {
  state?: string;
  category?: string;
  sourceClassification?: "" | "government" | "nonprofit_community";
  openOnly?: boolean;
  q?: string;
  page?: number;
  limit?: number;
}): Promise<{
  items: ServiceProviderDTO[];
  pagination: PaginationMeta;
  facets: {
    states: string[];
    categories: string[];
    nonprofitCount: number;
    governmentCount: number;
  };
}> {
  await connectToDatabase();

  const page = Math.max(1, Math.floor(params.page ?? 1));
  const limit = Math.min(36, Math.max(1, Math.floor(params.limit ?? 18)));
  const state = normalizeUsStateFilter(params.state);

  const conditions: Record<string, unknown>[] = [];
  if (state) conditions.push({ "geography.state": state });
  if (params.category) conditions.push({ primaryCategory: params.category });
  if (params.sourceClassification) {
    conditions.push({ sourceClassification: params.sourceClassification });
  }
  if (params.openOnly) {
    conditions.push({ status: "open" });
  }
  if (params.q && params.q.trim()) {
    const rx = new RegExp(escapeRegex(params.q.trim()), "i");
    conditions.push({
      $or: [
        { name: rx },
        { notes: rx },
        { "geography.city": rx },
        { "geography.county": rx },
        { "geography.zip": rx },
        { providerType: rx },
      ],
    });
  }

  const filter =
    conditions.length === 0
      ? {}
      : conditions.length === 1
        ? conditions[0]
        : { $and: conditions };

  const [total, rawDocs, states, categories, nonprofitCount, governmentCount] =
    await Promise.all([
      ServiceProviderModel.countDocuments(filter),
      ServiceProviderModel.find(filter)
        .sort({ "geography.state": 1, sourceClassification: 1, name: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      ServiceProviderModel.distinct("geography.state"),
      ServiceProviderModel.distinct("primaryCategory"),
      ServiceProviderModel.countDocuments({
        sourceClassification: "nonprofit_community",
      }),
      ServiceProviderModel.countDocuments({ sourceClassification: "government" }),
    ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    items: (rawDocs as Array<Record<string, unknown>>).map((p) => {
      const geo = (p.geography ?? {}) as Record<string, unknown>;
      return {
        id: String(p._id),
        canonicalKey: String(p.canonicalKey),
        sourceKey: String(p.sourceKey),
        parentCanonicalKeys: Array.isArray(p.parentCanonicalKeys)
          ? (p.parentCanonicalKeys as string[])
          : [],
        primaryCategory: String(p.primaryCategory ?? "01"),
        name: String(p.name),
        providerType: String(p.providerType),
        sourceClassification:
          (p.sourceClassification as SourceClassification) ?? "government",
        status:
          (p.status as "open" | "waitlist_closed" | "closed") ?? "open",
        geography: {
          state: String(geo.state ?? ""),
          county: typeof geo.county === "string" ? geo.county : null,
          city: typeof geo.city === "string" ? geo.city : null,
          zip: typeof geo.zip === "string" ? geo.zip : null,
          address: typeof geo.address === "string" ? geo.address : null,
        },
        phone: typeof p.phone === "string" ? p.phone : null,
        notes: typeof p.notes === "string" ? p.notes : null,
        officialUrl: String(p.officialUrl),
        lastVerifiedAt: p.lastVerifiedAt
          ? new Date(String(p.lastVerifiedAt)).toISOString()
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
      states: (states as string[]).filter(Boolean).sort(),
      categories: (categories as string[]).filter(Boolean).sort(),
      nonprofitCount,
      governmentCount,
    },
  };
}

export async function queryAllAlertsDeadlinesAndFunding(params: {
  category?: string;
  agencySlug?: string;
  q?: string;
  page?: number;
  limit?: number;
}): Promise<{
  upcomingDeadlines: OpportunityListItemDTO[];
  alerts: PolicyAlertDTO[];
  pagination: PaginationMeta;
  agencies: string[];
  categories: string[];
  topAlnFunding: AlnFundingDTO[];
  totalAlnUsd: number;
  totalAlnRows: number;
}> {
  await connectToDatabase();

  const page = Math.max(1, Math.floor(params.page ?? 1));
  const limit = Math.min(30, Math.max(1, Math.floor(params.limit ?? 12)));

  const alertConds: Record<string, unknown>[] = [];
  if (params.category) alertConds.push({ primaryCategory: params.category });
  if (params.agencySlug) alertConds.push({ agencySlug: params.agencySlug });
  if (params.q && params.q.trim()) {
    const rx = new RegExp(escapeRegex(params.q.trim()), "i");
    alertConds.push({
      $or: [{ title: rx }, { abstractText: rx }, { agencySlug: rx }],
    });
  }
  const alertFilter =
    alertConds.length === 0
      ? {}
      : alertConds.length === 1
        ? alertConds[0]
        : { $and: alertConds };

  const now = new Date();
  const deadlineFilter: Record<string, unknown> = {
    status: { $in: ["open", "upcoming"] },
    "dates.closeDate": { $gte: now },
  };
  if (params.category) {
    deadlineFilter.primaryCategory = params.category;
  }

  const [
    rawDeadlines,
    totalAlerts,
    rawAlerts,
    agencies,
    categories,
    topAlns,
    alnSummary,
  ] = await Promise.all([
    OpportunityModel.find(deadlineFilter)
      .sort({ "dates.closeDate": 1 })
      .limit(12)
      .lean(),
    PolicyChangeAlertModel.countDocuments(alertFilter),
    PolicyChangeAlertModel.find(alertFilter)
      .sort({ publicationDate: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    PolicyChangeAlertModel.distinct("agencySlug"),
    PolicyChangeAlertModel.distinct("primaryCategory"),
    AlnFundingHistoryModel.find(
      params.category ? { primaryCategory: params.category } : {}
    )
      .sort({ obligatedAmountUsd: -1 })
      .limit(18)
      .lean(),
    AlnFundingHistoryModel.aggregate([
      {
        $group: {
          _id: null,
          totalUsd: { $sum: "$obligatedAmountUsd" },
          rows: { $sum: 1 },
        },
      },
    ]),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalAlerts / limit));

  return {
    upcomingDeadlines: (rawDeadlines as Array<Record<string, unknown>>).map(
      serializeOpportunity
    ),
    alerts: (rawAlerts as Array<Record<string, unknown>>).map((a) => ({
      id: String(a._id),
      documentNumber: String(a.documentNumber),
      agencySlug: String(a.agencySlug),
      primaryCategory: String(a.primaryCategory ?? "01"),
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
      total: totalAlerts,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
    agencies: (agencies as string[]).filter(Boolean).sort(),
    categories: (categories as string[]).filter(Boolean).sort(),
    topAlnFunding: (topAlns as Array<Record<string, unknown>>).map((x) => ({
      id: String(x._id),
      aln: String(x.aln),
      fiscalYear: Number(x.fiscalYear ?? 2026),
      programName: String(x.programName),
      primaryCategory: String(x.primaryCategory ?? "01"),
      obligatedAmountUsd: Number(x.obligatedAmountUsd ?? 0),
      sourceKey: String(x.sourceKey ?? ""),
      lastVerifiedAt: x.lastVerifiedAt
        ? new Date(String(x.lastVerifiedAt)).toISOString()
        : "",
    })),
    totalAlnUsd: Number(alnSummary[0]?.totalUsd ?? 0),
    totalAlnRows: Number(alnSummary[0]?.rows ?? 0),
  };
}
