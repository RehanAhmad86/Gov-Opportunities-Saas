import { cache } from "react";
import { cacheLife } from "next/cache";
import { connectToDatabase } from "@/lib/db/mongodb";
import type {
  GlobalFundingFacetOptionsDTO,
  GlobalFundingItemDTO,
  GlobalFundingListResponseDTO,
  GlobalFundingQueryFilters,
  GlobalFundingSortOption,
} from "@/lib/global-funding/types";
import { GlobalFundingOpportunityModel } from "@/models/GlobalFundingOpportunity";

const MAX_GF_PAGE = 100;
const MONGO_QUERY_MAX_TIME_MS = 8000;
const FACET_TTL_MS = 10 * 60 * 1000;
const DEFAULT_PAGE1_TTL_MS = 60 * 1000;

let facetCache: {
  expiresAt: number;
  data: GlobalFundingFacetOptionsDTO;
} | null = null;
let facetInFlight: Promise<GlobalFundingFacetOptionsDTO> | null = null;
let defaultPageCache: {
  expiresAt: number;
  data: GlobalFundingListResponseDTO;
} | null = null;

export function invalidateGlobalFundingQueryCaches() {
  facetCache = null;
  defaultPageCache = null;
}

function clampInt(
  raw: string | undefined,
  min: number,
  max: number,
  fallback: number
): number {
  if (!raw) return fallback;
  const n = Math.trunc(Number(raw));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function truncateListOverview(raw: unknown, maxLen = 240): string {
  const str = String(raw ?? "").trim();
  if (str.length <= maxLen) return str;
  return `${str.slice(0, maxLen - 3).trim()}...`;
}

export function parseGlobalFundingQueryParams(
  raw: Record<string, string | undefined>
): GlobalFundingQueryFilters {
  const statusRaw = (raw.fundingStatus || "").trim();
  const fundingStatus: GlobalFundingQueryFilters["fundingStatus"] =
    statusRaw === "open" || statusRaw === "pipeline"
      ? statusRaw
      : "all_active";

  const sortRaw = (raw.sort || "").trim();
  const sort: GlobalFundingSortOption =
    sortRaw === "newest_desc" ? "newest_desc" : "deadline_asc";

  return {
    q: (raw.q ?? "").trim().slice(0, 160),
    sector: (raw.sector ?? "").trim().slice(0, 100),
    region: (raw.region ?? "").trim().slice(0, 80),
    fundingType: (raw.fundingType ?? "").trim().slice(0, 80),
    fundingStatus,
    sort,
    page: clampInt(raw.page, 1, MAX_GF_PAGE, 1),
    limit: clampInt(raw.limit, 1, 48, 18),
  };
}

function serializeGlobalFundingDoc(
  doc: Record<string, unknown>,
  listSnippet = false
): GlobalFundingItemDTO {
  return {
    id: String(doc._id),
    externalKey: String(doc.externalKey ?? ""),
    referenceNumber: String(doc.referenceNumber ?? ""),
    title: String(doc.title ?? ""),
    slug: String(doc.slug ?? ""),
    overview: listSnippet
      ? truncateListOverview(doc.overview)
      : String(doc.overview ?? ""),
    institution: String(doc.institution ?? ""),
    fundingType:
      (doc.fundingType as GlobalFundingItemDTO["fundingType"]) ??
      "Open Procurement / Consulting",
    sector:
      (doc.sector as GlobalFundingItemDTO["sector"]) ??
      "Consulting & Technical Assistance",
    region:
      (doc.region as GlobalFundingItemDTO["region"]) ??
      "Global / Multi-Region",
    country: String(doc.country ?? ""),
    fundingStatus:
      (doc.fundingStatus as GlobalFundingItemDTO["fundingStatus"]) ?? "open",
    amountUsd: typeof doc.amountUsd === "number" ? doc.amountUsd : null,
    amountDisplay: String(doc.amountDisplay ?? "Check official notice"),
    publishedDate: doc.publishedDate
      ? new Date(String(doc.publishedDate)).toISOString()
      : null,
    deadlineDate: doc.deadlineDate
      ? new Date(String(doc.deadlineDate)).toISOString()
      : null,
    contactName: String(doc.contactName ?? ""),
    contactEmail: String(doc.contactEmail ?? ""),
    officialUrl: String(doc.officialUrl ?? ""),
    sourceLabel: String(doc.sourceLabel ?? "Institutional Notice"),
  };
}

function buildSortSpec(sort: GlobalFundingSortOption): Record<string, 1 | -1> {
  if (sort === "newest_desc") {
    return { publishedDate: -1, updatedAt: -1 };
  }
  return { deadlineSortAt: 1, publishedDate: -1 };
}

async function getFacetOptions(): Promise<GlobalFundingFacetOptionsDTO> {
  const now = Date.now();
  if (facetCache && facetCache.expiresAt > now) {
    return facetCache.data;
  }
  if (facetInFlight) {
    return facetInFlight;
  }
  if (!process.env.MONGODB_URI?.trim()) {
    return { sectors: [], regions: [], fundingTypes: [] };
  }

  facetInFlight = (async () => {
    try {
      await connectToDatabase();
      const activeMatch = {
        fundingStatus: { $in: ["open", "pipeline"] as const },
      };
      const [rawSectors, rawRegions, rawTypes] = await Promise.all([
        GlobalFundingOpportunityModel.distinct("sector", activeMatch).maxTimeMS(
          MONGO_QUERY_MAX_TIME_MS
        ),
        GlobalFundingOpportunityModel.distinct("region", activeMatch).maxTimeMS(
          MONGO_QUERY_MAX_TIME_MS
        ),
        GlobalFundingOpportunityModel.distinct(
          "fundingType",
          activeMatch
        ).maxTimeMS(MONGO_QUERY_MAX_TIME_MS),
      ]);

      const data: GlobalFundingFacetOptionsDTO = {
        sectors: rawSectors.map(String).filter(Boolean).sort(),
        regions: rawRegions.map(String).filter(Boolean).sort(),
        fundingTypes: rawTypes.map(String).filter(Boolean).sort(),
      };

      facetCache = {
        expiresAt: Date.now() + FACET_TTL_MS,
        data,
      };
      return data;
    } finally {
      facetInFlight = null;
    }
  })();

  return facetInFlight;
}

export async function queryGlobalFundingOpportunities(
  filters: GlobalFundingQueryFilters
): Promise<GlobalFundingListResponseDTO> {
  const isDefaultLanding =
    !filters.q &&
    !filters.sector &&
    !filters.region &&
    !filters.fundingType &&
    filters.fundingStatus === "all_active" &&
    filters.sort === "deadline_asc" &&
    filters.page === 1 &&
    filters.limit === 18;

  if (
    isDefaultLanding &&
    defaultPageCache &&
    defaultPageCache.expiresAt > Date.now()
  ) {
    return defaultPageCache.data;
  }

  const facets = await getFacetOptions();
  if (!process.env.MONGODB_URI?.trim()) {
    return {
      items: [],
      pagination: {
        page: filters.page,
        limit: filters.limit,
        total: 0,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
      filters: facets,
    };
  }

  await connectToDatabase();

  const todayUtc = new Date();
  todayUtc.setUTCHours(0, 0, 0, 0);

  const match: Record<string, unknown> = {
    $or: [{ deadlineDate: null }, { deadlineDate: { $gte: todayUtc } }],
  };

  if (filters.fundingStatus === "open") {
    match.fundingStatus = "open";
  } else if (filters.fundingStatus === "pipeline") {
    match.fundingStatus = "pipeline";
  } else {
    match.fundingStatus = { $in: ["open", "pipeline"] };
  }

  if (filters.sector) match.sector = filters.sector;
  if (filters.region) match.region = filters.region;
  if (filters.fundingType) match.fundingType = filters.fundingType;
  if (filters.q) match.$text = { $search: filters.q };

  const sortSpec = filters.q
    ? ({ score: { $meta: "textScore" }, ...buildSortSpec(filters.sort) } as Record<
        string,
        1 | -1 | { $meta: "textScore" }
      >)
    : buildSortSpec(filters.sort);

  const [initialDocs, total] = await Promise.all([
    GlobalFundingOpportunityModel.find(match)
      .sort(sortSpec)
      .skip((filters.page - 1) * filters.limit)
      .limit(filters.limit)
      .maxTimeMS(MONGO_QUERY_MAX_TIME_MS)
      .lean(),
    GlobalFundingOpportunityModel.countDocuments(match).maxTimeMS(
      MONGO_QUERY_MAX_TIME_MS
    ),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / filters.limit));
  const safePage = Math.min(filters.page, totalPages);
  const docs =
    total > 0 && safePage < filters.page
      ? await GlobalFundingOpportunityModel.find(match)
          .sort(sortSpec)
          .skip((safePage - 1) * filters.limit)
          .limit(filters.limit)
          .maxTimeMS(MONGO_QUERY_MAX_TIME_MS)
          .lean()
      : initialDocs;

  const result: GlobalFundingListResponseDTO = {
    items: (docs as Array<Record<string, unknown>>).map((d) =>
      serializeGlobalFundingDoc(d, true)
    ),
    pagination: {
      page: safePage,
      limit: filters.limit,
      total,
      totalPages,
      hasNextPage: safePage < totalPages,
      hasPrevPage: safePage > 1,
    },
    filters: facets,
  };

  if (isDefaultLanding) {
    defaultPageCache = {
      expiresAt: Date.now() + DEFAULT_PAGE1_TTL_MS,
      data: result,
    };
  }

  return result;
}

export const getGlobalFundingBySlug = cache(
  async (slug: string): Promise<GlobalFundingItemDTO | null> => {
    const cleanSlug = slug.trim().toLowerCase();
    if (!cleanSlug || !process.env.MONGODB_URI?.trim()) return null;

    await connectToDatabase();
    const doc = await GlobalFundingOpportunityModel.findOne({ slug: cleanSlug })
      .maxTimeMS(MONGO_QUERY_MAX_TIME_MS)
      .lean();
    if (!doc) return null;
    return serializeGlobalFundingDoc(doc as unknown as Record<string, unknown>);
  }
);

export async function getCachedGlobalFundingMetadataBySlug(slug: string) {
  "use cache";
  cacheLife("hours");
  const item = await getGlobalFundingBySlug(slug);
  if (!item) return null;
  return {
    title: item.title,
    institution: item.institution,
    overview: item.overview,
    sector: item.sector,
    region: item.region,
    country: item.country,
    fundingType: item.fundingType,
    referenceNumber: item.referenceNumber,
    fundingStatus: item.fundingStatus,
  };
}

export async function getCachedActiveGlobalFundingSlugs(): Promise<
  Array<{ slug: string; updatedAt?: Date | string | null }>
> {
  "use cache";
  cacheLife("hours");
  if (!process.env.MONGODB_URI?.trim()) return [];
  try {
    await connectToDatabase();
    const todayUtc = new Date();
    todayUtc.setUTCHours(0, 0, 0, 0);
    const docs = await GlobalFundingOpportunityModel.find({
      fundingStatus: { $in: ["open", "pipeline"] },
      $or: [{ deadlineDate: null }, { deadlineDate: { $gte: todayUtc } }],
    })
      .select("slug updatedAt")
      .sort({ updatedAt: -1 })
      .limit(2000)
      .lean();
    return docs.map((d) => ({
      slug: String(d.slug),
      updatedAt: d.updatedAt ?? null,
    }));
  } catch {
    return [];
  }
}
