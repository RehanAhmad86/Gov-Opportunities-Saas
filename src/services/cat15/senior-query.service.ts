import {
  findAclPensionProject,
  findStateAgingPortal,
  type AclPensionProjectInfo,
  type StateAgingTaxPortal,
} from "@/config/geography/state-aging-tax-portals";
import { normalizeUsStateFilter } from "@/config/geography/us-states";
import { connectToDatabase } from "@/lib/db/mongodb";
import { cleanDisplaySummary } from "@/lib/formatting/display";
import type { Cat15QueryFilters } from "@/lib/validation/cat15-query-params";
import { AlnFundingHistoryModel } from "@/models/AlnFundingHistory";
import { OpportunityModel } from "@/models/Opportunity";
import { PolicyChangeAlertModel } from "@/models/PolicyChangeAlert";
import { ServiceProviderModel } from "@/models/ServiceProvider";
import { calculateCat01Fpl } from "@/services/cat01/support-data.service";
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

const CAT15_SYNONYMS: Array<{ match: RegExp; expansions: string[] }> = [
  {
    match: /\bssa\b|\bsocial security\b|\bcola\b|\bssi\b|\bsurvivor\b|\brailroad\b|\bopm\b/i,
    expansions: ["96.002", "96.004", "96.006", "COLA", "SSI Aged", "Railroad"],
  },
  {
    match: /\bpension\b|\bpbgc\b|\b401k\b|\blost\b|\bebsa\b|\bsecure 2\.0\b/i,
    expansions: ["PBGC", "93.048", "PensionHelp", "EBSA", "Missing Participants"],
  },
  {
    match: /\bpace\b|\bhcbs\b|\b1915\b|\bmfp\b|\bmedicaid\b|\bhome health\b|\bdementia\b/i,
    expansions: ["PACE", "HCBS", "Money Follows", "93.071", "Alzheimer"],
  },
  {
    match: /\b6000\b|\b6,000\b|\bobbba\b|\btce\b|\bproperty tax\b|\bfreeze\b|\bhomestead\b|\bcircuit breaker\b|\brenter\b/i,
    expansions: ["OBBBA", "Schedule 1-A", "Homestead", "Freeze", "Circuit Breaker", "TCE"],
  },
  {
    match: /\bmeals\b|\bcaregiver\b|\brespite\b|\bsfmnp\b|\bcsfp\b|\boaa\b|\baging\b/i,
    expansions: ["93.045", "93.052", "93.072", "10.576", "10.565", "Eldercare"],
  },
  {
    match: /\bscsep\b|\bsenior pass\b|\bpark\b|\bjob\b|\bemployment\b/i,
    expansions: ["17.235", "SCSEP", "Senior Pass", "America the Beautiful"],
  },
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildSearchCondition(rawQ: string): Record<string, unknown> | null {
  const q = rawQ.trim();
  if (!q) return null;

  const terms = new Set<string>([q]);
  for (const entry of CAT15_SYNONYMS) {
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

export interface Cat15OverviewStats {
  opportunitiesTotal: number;
  stateTaxReliefCount: number;
  renterReliefStatesCount: number;
  providersCount: number;
  cmsHomeHealthCount: number;
  alertsCount: number;
  fy26ObligatedUsdTotal: number;
}

export async function getCat15OverviewStats(): Promise<Cat15OverviewStats> {
  await connectToDatabase();

  const [
    opportunitiesTotal,
    stateTaxReliefCount,
    renterReliefStatesCount,
    providersCount,
    cmsHomeHealthCount,
    alertsCount,
    alnTotals,
  ] = await Promise.all([
    OpportunityModel.countDocuments({ primaryCategory: "15", status: { $ne: "closed" } }),
    OpportunityModel.countDocuments({
      primaryCategory: "15",
      sourceKey: "state_aging_cat15",
    }),
    OpportunityModel.countDocuments({
      primaryCategory: "15",
      sourceKey: "state_aging_cat15",
      "categorySpecificData.appliesToRenters": true,
    }),
    ServiceProviderModel.countDocuments({ primaryCategory: "15" }),
    ServiceProviderModel.countDocuments({
      primaryCategory: "15",
      providerType: "cms_home_health_agency",
    }),
    PolicyChangeAlertModel.countDocuments({ primaryCategory: "15" }),
    AlnFundingHistoryModel.aggregate([
      { $match: { primaryCategory: "15" } },
      { $group: { _id: null, total: { $sum: "$obligatedAmountUsd" } } },
    ]),
  ]);

  return {
    opportunitiesTotal,
    stateTaxReliefCount,
    renterReliefStatesCount,
    providersCount,
    cmsHomeHealthCount,
    alertsCount,
    fy26ObligatedUsdTotal: Number(alnTotals[0]?.total ?? 0),
  };
}

export async function queryCat15Opportunities(
  rawFilters: Partial<Cat15QueryFilters>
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

  const baseCategoryFilter: Record<string, unknown> = { primaryCategory: "15" };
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
  if (rawFilters.entityType) conditions.push({ entityType: rawFilters.entityType });
  if (rawFilters.level) conditions.push({ "geography.level": rawFilters.level });
  if (rawFilters.audience) conditions.push({ audienceTypes: rawFilters.audience });
  if (rawFilters.incomeRule) {
    conditions.push({ "categorySpecificData.incomeLimitType": rawFilters.incomeRule });
  }
  if (rawFilters.ageGroup === "55") {
    conditions.push({
      $or: [
        { "categorySpecificData.minimumAge": 55 },
        { "categorySpecificData.caregiverEligible": true },
      ],
    });
  } else if (rawFilters.ageGroup === "60") {
    conditions.push({ "categorySpecificData.minimumAge": { $lte: 60 } });
  } else if (rawFilters.ageGroup === "62") {
    conditions.push({ "categorySpecificData.minimumAge": { $lte: 62 } });
  } else if (rawFilters.ageGroup === "65") {
    conditions.push({ "categorySpecificData.minimumAge": { $gte: 65 } });
  } else if (rawFilters.ageGroup === "caregiver") {
    conditions.push({ "categorySpecificData.caregiverEligible": true });
  } else if (rawFilters.ageGroup === "any_pension") {
    conditions.push({ subsection: "pension_recovery_counseling" });
  }

  if (rawFilters.housingStatus === "renter" || rawFilters.renterReliefOnly) {
    conditions.push({ "categorySpecificData.appliesToRenters": true });
  } else if (rawFilters.housingStatus === "homeowner" || rawFilters.propertyTaxOnly) {
    conditions.push({ subsection: "senior_property_tax_relief" });
  }

  if (rawFilters.noIncomeTestOnly) {
    conditions.push({
      "categorySpecificData.incomeLimitType": "none_contribution_only",
    });
  }
  if (rawFilters.pensionRecoveryOnly) {
    conditions.push({ subsection: "pension_recovery_counseling" });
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
    OpportunityModel.countDocuments({ primaryCategory: "15", status: "closed" }),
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

export async function queryCat15Providers(params: {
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

  const conditions: Record<string, unknown>[] = [{ primaryCategory: "15" }];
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
    ServiceProviderModel.distinct("geography.state", { primaryCategory: "15" }),
    ServiceProviderModel.distinct("providerType", { primaryCategory: "15" }),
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

export async function queryCat15AlertsAndFunding(params: {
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

  const conditions: Record<string, unknown>[] = [{ primaryCategory: "15" }];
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
    PolicyChangeAlertModel.distinct("agencySlug", { primaryCategory: "15" }),
    AlnFundingHistoryModel.find({ primaryCategory: "15" })
      .sort({ obligatedAmountUsd: -1 })
      .lean(),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    alerts: (rawAlerts as Array<Record<string, unknown>>).map((a) => ({
      id: String(a._id),
      documentNumber: String(a.documentNumber),
      agencySlug: String(a.agencySlug),
      primaryCategory: String(a.primaryCategory ?? "15"),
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
      primaryCategory: String(x.primaryCategory ?? "15"),
      obligatedAmountUsd: Number(x.obligatedAmountUsd ?? 0),
      sourceKey: String(x.sourceKey ?? ""),
      lastVerifiedAt: x.lastVerifiedAt
        ? new Date(String(x.lastVerifiedAt)).toISOString()
        : "",
    })),
  };
}

export interface Cat15QuickCheckResult {
  stateCode: string;
  taxYear: 2026 | 2027;
  age: number;
  householdSize: number;
  annualMagiUsd: number;
  filingStatus: "single" | "hoh" | "mfj" | "mfs";
  housingStatus: "homeowner" | "renter";
  fpl100Usd: number;
  scsep125FplCapUsd: number;
  csfp130FplCapUsd: number;
  sfmnp185FplCapUsd: number;
  scsepIncomeEligible: boolean;
  csfpIncomeEligible: boolean;
  sfmnpIncomeEligible: boolean;
  estimatedSeniorDeductionUsd: number;
  seniorDeductionNote: string;
  ssi2026Rates: { single: number; couple: number; essentialPerson: number };
  ssi2027Rates: { single: number; couple: number; essentialPerson: number };
  colaPct: number;
  medicarePartBMonthlyUsd: number;
  medicarePartBStandardUsd: number;
  medicarePartBDeductibleUsd: number;
  medicarePartAHospitalDeductibleUsd: number;
  irmaaTierLabel: string;
  irmaaSurchargeApplied: boolean;
  irmaaLookbackReturnYear: number;
  mspQmb100Eligible: boolean;
  mspSlmb120Eligible: boolean;
  mspQi135Eligible: boolean;
  stateAgingPortal: StateAgingTaxPortal | null;
  aclPensionProject: AclPensionProjectInfo;
}

function evaluateMedicareIrmaa(params: {
  taxYear: 2026 | 2027;
  filingStatus: "single" | "hoh" | "mfj" | "mfs";
  magi: number;
}) {
  const { taxYear, filingStatus, magi } = params;
  if (taxYear === 2027) {
    const standard = 209.4;
    if (filingStatus === "mfs") {
      if (magi <= 112000) return { monthly: 209.4, tier: "Standard Tier (MFS <= $112k)", surcharge: false, standard, partBDed: 292, partADed: 1776, lookback: 2025 };
      if (magi < 403000) return { monthly: 670.1, tier: "IRMAA Tier 4 (MFS > $112k – <$403k)", surcharge: true, standard, partBDed: 292, partADed: 1776, lookback: 2025 };
      return { monthly: 711.8, tier: "IRMAA Top Tier (MFS >= $403k)", surcharge: true, standard, partBDed: 292, partADed: 1776, lookback: 2025 };
    }
    if (filingStatus === "mfj") {
      if (magi <= 224000) return { monthly: 209.4, tier: "Standard Tier (Joint <= $224k)", surcharge: false, standard, partBDed: 292, partADed: 1776, lookback: 2025 };
      if (magi <= 282000) return { monthly: 293.1, tier: "IRMAA Tier 1 (Joint $224k–$282k)", surcharge: true, standard, partBDed: 292, partADed: 1776, lookback: 2025 };
      if (magi <= 354000) return { monthly: 418.8, tier: "IRMAA Tier 2 (Joint $282k–$354k)", surcharge: true, standard, partBDed: 292, partADed: 1776, lookback: 2025 };
      if (magi <= 424000) return { monthly: 544.4, tier: "IRMAA Tier 3 (Joint $354k–$424k)", surcharge: true, standard, partBDed: 292, partADed: 1776, lookback: 2025 };
      if (magi < 750000) return { monthly: 670.1, tier: "IRMAA Tier 4 (Joint $424k–<$750k)", surcharge: true, standard, partBDed: 292, partADed: 1776, lookback: 2025 };
      return { monthly: 711.8, tier: "IRMAA Tier 5 (Joint >= $750k)", surcharge: true, standard, partBDed: 292, partADed: 1776, lookback: 2025 };
    }
    if (magi <= 112000) return { monthly: 209.4, tier: "Standard Tier (Individual <= $112k)", surcharge: false, standard, partBDed: 292, partADed: 1776, lookback: 2025 };
    if (magi <= 141000) return { monthly: 293.1, tier: "IRMAA Tier 1 ($112k–$141k)", surcharge: true, standard, partBDed: 292, partADed: 1776, lookback: 2025 };
    if (magi <= 177000) return { monthly: 418.8, tier: "IRMAA Tier 2 ($141k–$177k)", surcharge: true, standard, partBDed: 292, partADed: 1776, lookback: 2025 };
    if (magi <= 212000) return { monthly: 544.4, tier: "IRMAA Tier 3 ($177k–$212k)", surcharge: true, standard, partBDed: 292, partADed: 1776, lookback: 2025 };
    if (magi < 500000) return { monthly: 670.1, tier: "IRMAA Tier 4 ($212k–<$500k)", surcharge: true, standard, partBDed: 292, partADed: 1776, lookback: 2025 };
    return { monthly: 711.8, tier: "IRMAA Tier 5 (>= $500k)", surcharge: true, standard, partBDed: 292, partADed: 1776, lookback: 2025 };
  }

  const standard = 202.9;
  if (filingStatus === "mfs") {
    if (magi <= 109000) return { monthly: 202.9, tier: "Standard Tier (MFS <= $109k)", surcharge: false, standard, partBDed: 283, partADed: 1736, lookback: 2024 };
    if (magi < 391000) return { monthly: 649.2, tier: "IRMAA Tier 4 (MFS > $109k – <$391k)", surcharge: true, standard, partBDed: 283, partADed: 1736, lookback: 2024 };
    return { monthly: 689.9, tier: "IRMAA Top Tier (MFS >= $391k)", surcharge: true, standard, partBDed: 283, partADed: 1736, lookback: 2024 };
  }
  if (filingStatus === "mfj") {
    if (magi <= 218000) return { monthly: 202.9, tier: "Standard Tier (Joint <= $218k)", surcharge: false, standard, partBDed: 283, partADed: 1736, lookback: 2024 };
    if (magi <= 274000) return { monthly: 284.1, tier: "IRMAA Tier 1 (Joint $218k–$274k)", surcharge: true, standard, partBDed: 283, partADed: 1736, lookback: 2024 };
    if (magi <= 342000) return { monthly: 405.8, tier: "IRMAA Tier 2 (Joint $274k–$342k)", surcharge: true, standard, partBDed: 283, partADed: 1736, lookback: 2024 };
    if (magi <= 410000) return { monthly: 527.5, tier: "IRMAA Tier 3 (Joint $342k–$410k)", surcharge: true, standard, partBDed: 283, partADed: 1736, lookback: 2024 };
    if (magi < 750000) return { monthly: 649.2, tier: "IRMAA Tier 4 (Joint $410k–<$750k)", surcharge: true, standard, partBDed: 283, partADed: 1736, lookback: 2024 };
    return { monthly: 689.9, tier: "IRMAA Tier 5 (Joint >= $750k)", surcharge: true, standard, partBDed: 283, partADed: 1736, lookback: 2024 };
  }
  if (magi <= 109000) return { monthly: 202.9, tier: "Standard Tier (Individual <= $109k)", surcharge: false, standard, partBDed: 283, partADed: 1736, lookback: 2024 };
  if (magi <= 137000) return { monthly: 284.1, tier: "IRMAA Tier 1 ($109k–$137k)", surcharge: true, standard, partBDed: 283, partADed: 1736, lookback: 2024 };
  if (magi <= 171000) return { monthly: 405.8, tier: "IRMAA Tier 2 ($137k–$171k)", surcharge: true, standard, partBDed: 283, partADed: 1736, lookback: 2024 };
  if (magi <= 205000) return { monthly: 527.5, tier: "IRMAA Tier 3 ($171k–$205k)", surcharge: true, standard, partBDed: 283, partADed: 1736, lookback: 2024 };
  if (magi < 500000) return { monthly: 649.2, tier: "IRMAA Tier 4 ($205k–<$500k)", surcharge: true, standard, partBDed: 283, partADed: 1736, lookback: 2024 };
  return { monthly: 689.9, tier: "IRMAA Tier 5 (>= $500k)", surcharge: true, standard, partBDed: 283, partADed: 1736, lookback: 2024 };
}

export async function evaluateSeniorQuickCheck(params: {
  state: string;
  taxYear?: 2026 | 2027;
  age: number;
  householdSize: number;
  annualMagiUsd: number;
  filingStatus: "single" | "hoh" | "mfj" | "mfs";
  housingStatus: "homeowner" | "renter";
  bothSpouses65Plus?: boolean;
}): Promise<Cat15QuickCheckResult> {
  const taxYear: 2026 | 2027 = params.taxYear === 2027 ? 2027 : 2026;
  const normalizedState = normalizeUsStateFilter(params.state) || "CA";
  const fpl = await calculateCat01Fpl({
    state: normalizedState,
    householdSize: params.householdSize,
    annualIncomeUsd: params.annualMagiUsd,
  });

  const fpl100 = fpl.fpl100AnnualUsd;
  const scsepCap = Math.round(fpl100 * 1.25);
  const csfpCap = Math.round(fpl100 * 1.3);
  const sfmnpCap = Math.round(fpl100 * 1.85);

  // OBBBA Enhanced $6,000 Senior Deduction (2025-2028)
  let deduction = 0;
  let deductionNote = "";
  if (params.age < 65) {
    deductionNote = "Enhanced $6,000 Senior Deduction requires age 65+ by Dec 31 of the tax year.";
  } else if (params.filingStatus === "mfs") {
    deductionNote = "Outside statutory rule: Married Filing Separately (MFS) returns are excluded under OBBBA Schedule 1-A.";
  } else {
    const mfjMax = params.bothSpouses65Plus === false ? 6000 : 12000;
    const baseMax = params.filingStatus === "mfj" ? mfjMax : 6000;
    const threshold = params.filingStatus === "mfj" ? 150000 : 75000;
    const excess = Math.max(0, params.annualMagiUsd - threshold);
    const reduction = Math.ceil(excess * 0.06);
    deduction = Math.max(0, baseMax - reduction);
    const fullPhaseoutAt = threshold + Math.ceil(baseMax / 0.06);
    deductionNote =
      deduction === baseMax
        ? `Within full $${baseMax.toLocaleString("en-US")} OBBBA Schedule 1-A Senior Deduction bracket per published IRS rule (separate from standard age-65+ deductions; confirm with IRS guidance).`
        : deduction > 0
          ? `Phased-down OBBBA Senior Deduction estimated at $${deduction.toLocaleString("en-US")} (6% phaseout above $${threshold.toLocaleString("en-US")} MAGI).`
          : `Phased out at MAGI above $${fullPhaseoutAt.toLocaleString("en-US")}.`;
  }

  const irmaa = evaluateMedicareIrmaa({
    taxYear,
    filingStatus: params.filingStatus,
    magi: params.annualMagiUsd,
  });

  return {
    stateCode: normalizedState,
    taxYear,
    age: params.age,
    householdSize: params.householdSize,
    annualMagiUsd: params.annualMagiUsd,
    filingStatus: params.filingStatus,
    housingStatus: params.housingStatus,
    fpl100Usd: fpl100,
    scsep125FplCapUsd: scsepCap,
    csfp130FplCapUsd: csfpCap,
    sfmnp185FplCapUsd: sfmnpCap,
    scsepIncomeEligible: params.age >= 55 && params.annualMagiUsd <= scsepCap,
    csfpIncomeEligible: params.age >= 60 && params.annualMagiUsd <= csfpCap,
    sfmnpIncomeEligible: params.age >= 60 && params.annualMagiUsd <= sfmnpCap,
    estimatedSeniorDeductionUsd: deduction,
    seniorDeductionNote: deductionNote,
    ssi2026Rates: { single: 994, couple: 1491, essentialPerson: 498 },
    ssi2027Rates: { single: 1029, couple: 1544, essentialPerson: 516 },
    colaPct: taxYear === 2027 ? 3.6 : 2.8,
    medicarePartBMonthlyUsd: irmaa.monthly,
    medicarePartBStandardUsd: irmaa.standard,
    medicarePartBDeductibleUsd: irmaa.partBDed,
    medicarePartAHospitalDeductibleUsd: irmaa.partADed,
    irmaaTierLabel: irmaa.tier,
    irmaaSurchargeApplied: irmaa.surcharge,
    irmaaLookbackReturnYear: irmaa.lookback,
    mspQmb100Eligible: params.annualMagiUsd <= fpl100,
    mspSlmb120Eligible: params.annualMagiUsd <= Math.round(fpl100 * 1.2),
    mspQi135Eligible: params.annualMagiUsd <= Math.round(fpl100 * 1.35),
    stateAgingPortal: findStateAgingPortal(normalizedState) ?? null,
    aclPensionProject: findAclPensionProject(normalizedState),
  };
}
