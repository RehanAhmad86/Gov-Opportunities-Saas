import {
  findStateVetDisabilityPortal,
  type StateVetDisabilityPortal,
} from "@/config/geography/state-vet-disability-portals";
import { normalizeUsStateFilter } from "@/config/geography/us-states";
import { connectToDatabase } from "@/lib/db/mongodb";
import { cleanDisplaySummary } from "@/lib/formatting/display";
import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import type { Cat16QueryFilters } from "@/lib/validation/cat16-query-params";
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

const CAT16_SYNONYMS: Array<{ match: RegExp; expansions: string[] }> = [
  {
    match: /\bssdi\b|\bssi\b|\bsga\b|\btwp\b|\bticket to work\b|\bwipa\b/i,
    expansions: ["96.001", "SSDI", "SGA", "TWP", "Ticket to Work"],
  },
  {
    match: /\bable\b|\b529a\b|\b46\b|\bvr\b|\brehab\b|\bcil\b|\bindependent living\b|\baccess pass\b/i,
    expansions: ["ABLE", "529A", "84.126", "93.464", "ILRU", "Access Pass"],
  },
  {
    match: /\bva\b|\bpact\b|\btdiu\b|\bsmc\b|\baid and attendance\b|\ba&a\b|\bdic\b|\bpension\b/i,
    expansions: ["64.109", "64.104", "PACT Act", "TDIU", "163,699"],
  },
  {
    match: /\bpcafc\b|\bchampva\b|\bcaregiver\b|\bvet center\b|\b988\b|\bmental health\b/i,
    expansions: ["PCAFC", "CHAMPVA", "988", "64.009", "64.055"],
  },
  {
    match: /\bgi bill\b|\bch\.? ?33\b|\bvet tec\b|\bvre\b|\bch\.? ?31\b|\bhazlewood\b|\byellow ribbon\b/i,
    expansions: ["64.130", "64.116", "VET TEC 2.0", "17.801", "GIDS"],
  },
  {
    match: /\bsah\b|\bsha\b|\bhisa\b|\btra\b|\bva loan\b|\bssvf\b|\bhud-vash\b/i,
    expansions: ["64.022", "64.114", "64.033", "64.024", "133,042", "HISA"],
  },
  {
    match: /\bvetcert\b|\bsdvosb\b|\bvosb\b|\bvboc\b|\bproperty tax\b|\bp&t\b/i,
    expansions: ["VetCert", "SDVOSB", "VBOC", "100% P&T", "Homestead"],
  },
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildSearchCondition(rawQ: string): Record<string, unknown> | null {
  const q = rawQ.trim();
  if (!q) return null;

  const terms = new Set<string>([q]);
  for (const entry of CAT16_SYNONYMS) {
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

export interface Cat16OverviewStats {
  opportunitiesTotal: number;
  stateVetTaxReliefCount: number;
  stateSdiStatesCount: number;
  providersCount: number;
  gidsSchoolsCount: number;
  alertsCount: number;
  fy26ObligatedUsdTotal: number;
}

export async function getCat16OverviewStats(): Promise<Cat16OverviewStats> {
  await connectToDatabase();

  const [
    opportunitiesTotal,
    stateVetTaxReliefCount,
    stateSdiStatesCount,
    providersCount,
    gidsSchoolsCount,
    alertsCount,
    alnTotals,
  ] = await Promise.all([
    OpportunityModel.countDocuments({ primaryCategory: "16", status: { $ne: "closed" } }),
    OpportunityModel.countDocuments({
      primaryCategory: "16",
      sourceKey: "state_vet_cat16",
    }),
    OpportunityModel.countDocuments({
      primaryCategory: "16",
      sourceKey: "state_vet_cat16",
      tags: "state-sdi-disability",
    }),
    ServiceProviderModel.countDocuments({ primaryCategory: "16" }),
    ServiceProviderModel.countDocuments({
      primaryCategory: "16",
      providerType: "va_gids_institution",
    }),
    PolicyChangeAlertModel.countDocuments({ primaryCategory: "16" }),
    AlnFundingHistoryModel.aggregate([
      { $match: { primaryCategory: "16" } },
      { $group: { _id: null, total: { $sum: "$obligatedAmountUsd" } } },
    ]),
  ]);

  return {
    opportunitiesTotal,
    stateVetTaxReliefCount,
    stateSdiStatesCount,
    providersCount,
    gidsSchoolsCount,
    alertsCount,
    fy26ObligatedUsdTotal: Number(alnTotals[0]?.total ?? 0),
  };
}

export async function queryCat16Opportunities(
  rawFilters: Partial<Cat16QueryFilters>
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

  const baseCategoryFilter: Record<string, unknown> = { primaryCategory: "16" };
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
  if (rawFilters.targetGroup) {
    conditions.push({ "categorySpecificData.targetGroup": rawFilters.targetGroup });
  }
  if (rawFilters.vaRating) {
    const rPct = Number(rawFilters.vaRating);
    if (Number.isFinite(rPct)) {
      conditions.push({
        $or: [
          { "categorySpecificData.minimumVaDisabilityRatingPct": { $lte: rPct } },
          { "categorySpecificData.minimumVaDisabilityRatingPct": null },
          { "categorySpecificData.minimumVaDisabilityRatingPct": { $exists: false } },
        ],
      });
    }
  }
  if (rawFilters.entityType) conditions.push({ entityType: rawFilters.entityType });
  if (rawFilters.level) conditions.push({ "geography.level": rawFilters.level });
  if (rawFilters.audience) conditions.push({ audienceTypes: rawFilters.audience });
  if (rawFilters.ableUnder46Only) {
    conditions.push({ "categorySpecificData.ableOnsetAgeCutoff": 46 });
  }
  if (rawFilters.noIncomeTestOnly) {
    conditions.push({
      "categorySpecificData.incomeOrMeansTested": { $ne: true },
    });
  }
  if (rawFilters.propertyTaxOnly) {
    conditions.push({ tags: "100-pt-property-tax" });
  }
  if (rawFilters.giBillVettecOnly) {
    conditions.push({ subsection: "va_gi_bill_employment" });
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
    OpportunityModel.countDocuments({ primaryCategory: "16", status: "closed" }),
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

export async function queryCat16Providers(params: {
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

  const conditions: Record<string, unknown>[] = [{ primaryCategory: "16" }];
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
    ServiceProviderModel.distinct("geography.state", { primaryCategory: "16" }),
    ServiceProviderModel.distinct("providerType", { primaryCategory: "16" }),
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

export async function queryCat16AlertsAndFunding(params: {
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

  const conditions: Record<string, unknown>[] = [{ primaryCategory: "16" }];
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
    PolicyChangeAlertModel.distinct("agencySlug", { primaryCategory: "16" }),
    AlnFundingHistoryModel.find({ primaryCategory: "16" })
      .sort({ obligatedAmountUsd: -1 })
      .lean(),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    alerts: (rawAlerts as Array<Record<string, unknown>>).map((a) => ({
      id: String(a._id),
      documentNumber: String(a.documentNumber),
      agencySlug: String(a.agencySlug),
      primaryCategory: String(a.primaryCategory ?? "16"),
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
      primaryCategory: String(x.primaryCategory ?? "16"),
      obligatedAmountUsd: Number(x.obligatedAmountUsd ?? 0),
      sourceKey: String(x.sourceKey ?? ""),
      lastVerifiedAt: x.lastVerifiedAt
        ? new Date(String(x.lastVerifiedAt)).toISOString()
        : "",
    })),
  };
}

export interface GidsSchoolMatch {
  facilityCode: string;
  name: string;
  city: string;
  state: string;
  bah: number | null;
  yellowRibbon: boolean;
  vetTecProvider: boolean;
  studentVeteran: boolean;
  giBillUrl: string;
}

export interface Cat16ScreenerResult {
  stateCode: string;
  track: "veteran" | "civilian_disability" | "caregiver_survivor";
  vaRatingPct: number;
  disabilityOnsetAge: number;
  monthlyEarningsUsd: number;
  isBlind: boolean;
  ableEligibleUnder46: boolean;
  ableNote: string;
  below2026SgaNonBlind: boolean;
  below2027SgaNonBlind: boolean;
  applicable2026SgaLimitUsd: number;
  applicable2027SgaLimitUsd: number;
  belowApplicable2026Sga: boolean;
  belowApplicable2027Sga: boolean;
  triggers2026Twp: boolean;
  triggers2027Twp: boolean;
  ssi2026SingleUsd: number;
  ssi2027SingleUsd: number;
  vaUnlockBadges: string[];
  statePortal: StateVetDisabilityPortal | null;
  gidsLive: boolean;
  gidsSchools: GidsSchoolMatch[];
}

export async function evaluateCat16GidsAndScreener(params: {
  state: string;
  schoolQuery: string;
  track: "veteran" | "civilian_disability" | "caregiver_survivor";
  vaRatingPct: number;
  disabilityOnsetAge: number;
  monthlyEarningsUsd: number;
  isBlind?: boolean;
  fetchLiveGids?: boolean;
}): Promise<Cat16ScreenerResult> {
  const isBlind = Boolean(params.isBlind);
  const stateCode = normalizeUsStateFilter(params.state) || "TX";
  const ableEligibleUnder46 = params.disabilityOnsetAge < 46;
  const ableNote = ableEligibleUnder46
    ? `Rule-based reference: onset age ${params.disabilityOnsetAge} < 46 falls within the §529A ABLE Age Adjustment Act threshold (eff. Jan 1, 2026: $20,000/yr cap, $100,000 SSI resource rule). Verify directly with SSA/program administrator.`
    : `Rule-based reference: onset age ${params.disabilityOnsetAge} >= 46 falls outside the §529A <46 age threshold. Consult SSA or an accredited benefits counselor regarding statutory rules.`;

  const vaUnlockBadges: string[] = [];
  if (params.vaRatingPct >= 10) {
    vaUnlockBadges.push("VR&E (Ch. 31) Rating Threshold Met", "$0 VA Home Loan Funding Fee");
  }
  if (params.vaRatingPct >= 50) {
    vaUnlockBadges.push("VHA Priority Group 1 Reference", "$6,800 HISA Housing Grant Threshold");
  }
  if (params.vaRatingPct >= 70) {
    vaUnlockBadges.push("PCAFC Family Caregiver Tier Reference");
  }
  if (params.vaRatingPct === 100) {
    vaUnlockBadges.push(
      "CHAMPVA & DEA (Ch. 35) Dependents",
      `${stateCode} 100% P&T Property Tax Relief`
    );
  }
  if (vaUnlockBadges.length === 0) {
    vaUnlockBadges.push("VA Home Loans ($0 Down)", "GI Bill / VET TEC 2.0", "VA Pension ($163,699 Net Worth Cap)");
  }

  let gidsSchools: GidsSchoolMatch[] = [];
  let gidsLive = false;

  if (params.fetchLiveGids !== false) {
    const q = (params.schoolQuery || "university").trim();
    try {
      const url = `https://www.va.gov/gids/v1/institutions?name=${encodeURIComponent(
        q
      )}&per_page=8`;
      const res = await fetchJsonWithRetry<{
        data?: Array<{
          attributes?: {
            facility_code?: string;
            name?: string;
            city?: string;
            state?: string;
            bah?: number | null;
            yr?: boolean;
            vet_tec_provider?: boolean;
            student_veteran?: boolean;
          };
        }>;
      }>(url, { timeoutMs: 8000, retries: 1 });

      gidsSchools = (res.data ?? [])
        .map((d) => d.attributes)
        .filter((a): a is NonNullable<typeof a> => Boolean(a?.facility_code && a?.name))
        .slice(0, 6)
        .map((a) => ({
          facilityCode: String(a.facility_code),
          name: String(a.name),
          city: String(a.city ?? ""),
          state: String(a.state ?? ""),
          bah: typeof a.bah === "number" ? a.bah : null,
          yellowRibbon: Boolean(a.yr),
          vetTecProvider: Boolean(a.vet_tec_provider),
          studentVeteran: Boolean(a.student_veteran),
          giBillUrl: `https://www.va.gov/education/gi-bill-comparison-tool/institution/${a.facility_code}`,
        }));
      gidsLive = gidsSchools.length > 0;
    } catch {
      gidsLive = false;
    }
  }

  const applicable2026SgaLimitUsd = isBlind ? 2830 : 1690;
  const applicable2027SgaLimitUsd = isBlind ? 2950 : 1770;

  return {
    stateCode,
    track: params.track,
    vaRatingPct: params.vaRatingPct,
    disabilityOnsetAge: params.disabilityOnsetAge,
    monthlyEarningsUsd: params.monthlyEarningsUsd,
    isBlind,
    ableEligibleUnder46,
    ableNote,
    below2026SgaNonBlind: params.monthlyEarningsUsd <= 1690,
    below2027SgaNonBlind: params.monthlyEarningsUsd <= 1770,
    applicable2026SgaLimitUsd,
    applicable2027SgaLimitUsd,
    belowApplicable2026Sga: params.monthlyEarningsUsd <= applicable2026SgaLimitUsd,
    belowApplicable2027Sga: params.monthlyEarningsUsd <= applicable2027SgaLimitUsd,
    triggers2026Twp: params.monthlyEarningsUsd >= 1210,
    triggers2027Twp: params.monthlyEarningsUsd >= 1270,
    ssi2026SingleUsd: 994,
    ssi2027SingleUsd: 1029,
    vaUnlockBadges,
    statePortal: findStateVetDisabilityPortal(stateCode) ?? null,
    gidsLive,
    gidsSchools,
  };
}
