import { connectToDatabase } from "@/lib/db/mongodb";
import {
  normalizeUsStateFilter,
  resolveFplRegionFromState,
} from "@/config/geography/us-states";
import { AlnFundingHistoryModel } from "@/models/AlnFundingHistory";
import { FplGuidelineModel } from "@/models/FplGuideline";
import { OpportunityModel } from "@/models/Opportunity";
import { PolicyChangeAlertModel } from "@/models/PolicyChangeAlert";
import { ServiceProviderModel } from "@/models/ServiceProvider";
import type {
  AlnFundingDTO,
  Cat01OverviewStats,
  FplBenchmarkMatch,
  FplCalculationResponse,
  FplGuidelineDTO,
  PaginationMeta,
  PolicyAlertDTO,
  ServiceProviderDTO,
} from "@/types/cat01-discovery";
import type { SourceClassification } from "@/types/ingestion";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function getCat01OverviewStats(): Promise<Cat01OverviewStats> {
  await connectToDatabase();

  const [
    opportunitiesTotal,
    programmesCount,
    openDisastersCount,
    stateDirectoryCount,
    providersCount,
    fplRecordsCount,
    alertsCount,
    alnTotals,
  ] = await Promise.all([
    OpportunityModel.countDocuments({ primaryCategory: "01" }),
    OpportunityModel.countDocuments({ primaryCategory: "01", entityType: "programme" }),
    OpportunityModel.countDocuments({
      primaryCategory: "01",
      sourceKey: "openfema_ihp",
      status: "open",
    }),
    OpportunityModel.countDocuments({
      primaryCategory: "01",
      sourceKey: "state_dir_seed",
    }),
    ServiceProviderModel.countDocuments({ primaryCategory: "01" }),
    FplGuidelineModel.countDocuments({ year: 2026 }),
    PolicyChangeAlertModel.countDocuments({ primaryCategory: "01" }),
    AlnFundingHistoryModel.aggregate([
      { $match: { primaryCategory: "01" } },
      { $group: { _id: null, total: { $sum: "$obligatedAmountUsd" } } },
    ]),
  ]);

  return {
    opportunitiesTotal,
    programmesCount,
    openDisastersCount,
    stateDirectoryCount,
    providersCount,
    fplRecordsCount,
    alertsCount,
    fy26ObligatedUsdTotal: Number(alnTotals[0]?.total ?? 0),
  };
}

export async function queryCat01Providers(params: {
  state?: string;
  providerType?: string;
  parentCanonicalKey?: string;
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

  const conditions: Record<string, unknown>[] = [{ primaryCategory: "01" }];
  if (state) conditions.push({ "geography.state": state });
  if (params.providerType) conditions.push({ providerType: params.providerType });
  if (params.parentCanonicalKey) {
    conditions.push({ parentCanonicalKeys: params.parentCanonicalKey });
  }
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
    ServiceProviderModel.distinct("geography.state", { primaryCategory: "01" }),
    ServiceProviderModel.distinct("providerType", { primaryCategory: "01" }),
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

export async function calculateCat01Fpl(params: {
  state?: string;
  householdSize?: number;
  annualIncomeUsd?: number | null;
}): Promise<FplCalculationResponse> {
  await connectToDatabase();

  const docs = (await FplGuidelineModel.find({ year: 2026 })
    .sort({ state: 1, householdSize: 1 })
    .lean()) as unknown as Array<Record<string, unknown>>;

  const serialized: FplGuidelineDTO[] = docs.map((d) => ({
    year: Number(d.year),
    state: d.state as "us" | "ak" | "hi",
    householdSize: Number(d.householdSize),
    incomeUsd: Number(d.incomeUsd),
    sourceKey: String(d.sourceKey),
    lastVerifiedAt: new Date(String(d.lastVerifiedAt)).toISOString(),
  }));

  const referenceTable = {
    us: serialized.filter((r) => r.state === "us"),
    ak: serialized.filter((r) => r.state === "ak"),
    hi: serialized.filter((r) => r.state === "hi"),
  };

  const region = resolveFplRegionFromState(params.state);
  const rows = referenceTable[region];
  const householdSize = Math.min(20, Math.max(1, Math.floor(params.householdSize ?? 3)));

  const row7 = rows.find((r) => r.householdSize === 7)?.incomeUsd ?? 0;
  const row8 = rows.find((r) => r.householdSize === 8)?.incomeUsd ?? 0;
  const perAdditionalPersonUsd = Math.max(0, row8 - row7);

  const fpl100AnnualUsd =
    householdSize <= 8
      ? (rows.find((r) => r.householdSize === householdSize)?.incomeUsd ?? 0)
      : row8 + (householdSize - 8) * perAdditionalPersonUsd;

  const fpl100MonthlyUsd = Math.round(fpl100AnnualUsd / 12);
  const reported =
    typeof params.annualIncomeUsd === "number" && Number.isFinite(params.annualIncomeUsd) && params.annualIncomeUsd >= 0
      ? params.annualIncomeUsd
      : null;

  const percentOfFpl =
    reported !== null && fpl100AnnualUsd > 0
      ? Math.round((reported / fpl100AnnualUsd) * 100)
      : null;

  const benchmarkSpecs = [
    {
      program: "Federal Poverty Level Baseline (100% FPL)",
      pct: 100,
      note: "Core ASPE 2026 poverty guideline baseline (also Medicare QMB Part B reference).",
    },
    {
      program: "SNAP Gross Income Standard (130% FPL)",
      pct: 130,
      note: "Federal SNAP gross monthly/annual income test before deductions.",
    },
    {
      program: "FCC Lifeline & Medicare QI (135% FPL)",
      pct: 135,
      note: "FCC Lifeline ($9.25/mo · $34.25 Tribal) broadband discount & Medicare QI relief.",
    },
    {
      program: "ACA Adult Medicaid Expansion (138% FPL)",
      pct: 138,
      note: "Statutory 133% + 5% MAGI disregard threshold in Medicaid expansion states.",
    },
    {
      program: "LIHEAP / Energy Crisis Cap (150% FPL)",
      pct: 150,
      note: "Common federal minimum floor across state LIHEAP utility relief plans (many states allow up to 60% SMI).",
    },
    {
      program: "WIC Nutrition Threshold (185% FPL)",
      pct: 185,
      note: "USDA WIC income limit for pregnant/postpartum women, infants, and children under 5.",
    },
    {
      program: "SNAP Broad-Based Categorical Eligibility (200% FPL)",
      pct: 200,
      note: "Used by most states under BBCE rules (verify your specific state portal).",
    },
  ];

  const benchmarks: FplBenchmarkMatch[] = benchmarkSpecs.map((spec) => {
    const maxAnnualUsd = Math.round((fpl100AnnualUsd * spec.pct) / 100);
    const maxMonthlyUsd = Math.ceil(maxAnnualUsd / 12);
    return {
      program: spec.program,
      thresholdPct: spec.pct,
      maxAnnualUsd,
      maxMonthlyUsd,
      eligibleAtReportedIncome: reported !== null ? reported <= maxAnnualUsd : null,
      note: spec.note,
    };
  });

  const regionLabel =
    region === "ak"
      ? "Alaska (2026 HHS Poverty Guidelines)"
      : region === "hi"
        ? "Hawaii (2026 HHS Poverty Guidelines)"
        : "48 Contiguous States & DC (2026 HHS Poverty Guidelines)";

  return {
    year: 2026,
    region,
    regionLabel,
    householdSize,
    fpl100AnnualUsd,
    fpl100MonthlyUsd,
    perAdditionalPersonUsd,
    reportedAnnualIncomeUsd: reported,
    percentOfFpl,
    benchmarks,
    referenceTable,
  };
}

export async function queryCat01AlertsAndFunding(params: {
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

  const conditions: Record<string, unknown>[] = [{ primaryCategory: "01" }];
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
    PolicyChangeAlertModel.distinct("agencySlug", { primaryCategory: "01" }),
    AlnFundingHistoryModel.find({ primaryCategory: "01" })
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
