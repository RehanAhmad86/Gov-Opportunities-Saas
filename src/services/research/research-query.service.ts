import { cache } from "react";
import { cacheLife } from "next/cache";
import { connectToDatabase } from "@/lib/db/mongodb";
import type {
  ResearchFacetOptionsDTO,
  ResearchListResponseDTO,
  ResearchOpportunityItemDTO,
  ResearchQueryFilters,
  ResearchSortOption,
} from "@/lib/research/types";
import { ResearchOpportunityModel } from "@/models/ResearchOpportunity";

const MAX_RESEARCH_PAGE = 100;
const MONGO_QUERY_MAX_TIME_MS = 8000;
const FACET_TTL_MS = 10 * 60 * 1000;
const DEFAULT_PAGE1_TTL_MS = 60 * 1000;

let facetCache: { expiresAt: number; data: ResearchFacetOptionsDTO } | null = null;
let facetInFlight: Promise<ResearchFacetOptionsDTO> | null = null;
let defaultPageCache: { expiresAt: number; data: ResearchListResponseDTO } | null = null;

export function invalidateResearchQueryCaches() {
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

export function parseResearchQueryParams(
  raw: Record<string, string | undefined>
): ResearchQueryFilters {
  const statusRaw = (raw.opportunityStatus || "").trim();
  const opportunityStatus: ResearchQueryFilters["opportunityStatus"] =
    statusRaw === "open" || statusRaw === "forecasted"
      ? statusRaw
      : "all_active";

  const sortRaw = (raw.sort || "").trim();
  const sort: ResearchSortOption =
    sortRaw === "newest_desc" ? "newest_desc" : "deadline_asc";

  return {
    q: (raw.q ?? "").trim().slice(0, 160),
    programTrack: (raw.programTrack ?? "").trim().slice(0, 100),
    region: (raw.region ?? "").trim().slice(0, 20),
    applicantScope: (raw.applicantScope ?? "").trim().slice(0, 100),
    opportunityStatus,
    sort,
    page: clampInt(raw.page, 1, MAX_RESEARCH_PAGE, 1),
    limit: clampInt(raw.limit, 1, 48, 18),
  };
}

function serializeResearchDoc(
  doc: Record<string, unknown>,
  listSnippet = false
): ResearchOpportunityItemDTO {
  return {
    id: String(doc._id),
    externalKey: String(doc.externalKey ?? ""),
    opportunityNumber: String(doc.opportunityNumber ?? ""),
    title: String(doc.title ?? ""),
    slug: String(doc.slug ?? ""),
    overview: listSnippet
      ? truncateListOverview(doc.overview)
      : String(doc.overview ?? ""),
    funder: String(doc.funder ?? ""),
    programTrack:
      (doc.programTrack as ResearchOpportunityItemDTO["programTrack"]) ??
      "University & Faculty Grants",
    applicantScope:
      (doc.applicantScope as ResearchOpportunityItemDTO["applicantScope"]) ??
      "Universities & Colleges",
    region: (doc.region as ResearchOpportunityItemDTO["region"]) ?? "US",
    opportunityStatus:
      (doc.opportunityStatus as ResearchOpportunityItemDTO["opportunityStatus"]) ??
      "open",
    awardCeilingUsd:
      typeof doc.awardCeilingUsd === "number" ? doc.awardCeilingUsd : null,
    awardFloorUsd:
      typeof doc.awardFloorUsd === "number" ? doc.awardFloorUsd : null,
    awardDisplay: String(doc.awardDisplay ?? "Check official call"),
    openDate: doc.openDate
      ? new Date(String(doc.openDate)).toISOString()
      : null,
    deadlineDate: doc.deadlineDate
      ? new Date(String(doc.deadlineDate)).toISOString()
      : null,
    contactEmail: String(doc.contactEmail ?? ""),
    officialUrl: String(doc.officialUrl ?? ""),
    sourceLabel: String(doc.sourceLabel ?? "Research Call"),
  };
}

function buildSortSpec(sort: ResearchSortOption): Record<string, 1 | -1> {
  if (sort === "newest_desc") {
    return { openDate: -1, updatedAt: -1 };
  }
  return { deadlineSortAt: 1, openDate: -1 };
}

async function getFacetOptions(): Promise<ResearchFacetOptionsDTO> {
  const now = Date.now();
  if (facetCache && facetCache.expiresAt > now) {
    return facetCache.data;
  }
  if (facetInFlight) {
    return facetInFlight;
  }
  if (!process.env.MONGODB_URI?.trim()) {
    return { programTracks: [], regions: [], applicantScopes: [] };
  }

  facetInFlight = (async () => {
    try {
      await connectToDatabase();
      const activeMatch = {
        opportunityStatus: { $in: ["open", "forecasted"] as const },
      };
      const [rawTracks, rawRegions, rawScopes] = await Promise.all([
        ResearchOpportunityModel.distinct("programTrack", activeMatch).maxTimeMS(
          MONGO_QUERY_MAX_TIME_MS
        ),
        ResearchOpportunityModel.distinct("region", activeMatch).maxTimeMS(
          MONGO_QUERY_MAX_TIME_MS
        ),
        ResearchOpportunityModel.distinct("applicantScope", activeMatch).maxTimeMS(
          MONGO_QUERY_MAX_TIME_MS
        ),
      ]);

      const data: ResearchFacetOptionsDTO = {
        programTracks: rawTracks.map(String).filter(Boolean).sort(),
        regions: rawRegions.map(String).filter(Boolean).sort(),
        applicantScopes: rawScopes.map(String).filter(Boolean).sort(),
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

export async function queryResearchOpportunities(
  filters: ResearchQueryFilters
): Promise<ResearchListResponseDTO> {
  const isDefaultLanding =
    !filters.q &&
    !filters.programTrack &&
    !filters.region &&
    !filters.applicantScope &&
    filters.opportunityStatus === "all_active" &&
    filters.sort === "deadline_asc" &&
    filters.page === 1 &&
    filters.limit === 18;

  if (isDefaultLanding && defaultPageCache && defaultPageCache.expiresAt > Date.now()) {
    return defaultPageCache.data;
  }

  const emptyFacets = await getFacetOptions();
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
      filters: emptyFacets,
    };
  }

  await connectToDatabase();

  const todayUtc = new Date();
  todayUtc.setUTCHours(0, 0, 0, 0);

  const match: Record<string, unknown> = {
    $or: [{ deadlineDate: null }, { deadlineDate: { $gte: todayUtc } }],
  };

  if (filters.opportunityStatus === "open") {
    match.opportunityStatus = "open";
  } else if (filters.opportunityStatus === "forecasted") {
    match.opportunityStatus = "forecasted";
  } else {
    match.opportunityStatus = { $in: ["open", "forecasted"] };
  }

  if (filters.programTrack) {
    match.programTrack = filters.programTrack;
  }
  if (filters.region) {
    match.region = filters.region;
  }
  if (filters.applicantScope) {
    match.applicantScope = filters.applicantScope;
  }
  if (filters.q) {
    match.$text = { $search: filters.q };
  }

  const sortSpec = filters.q
    ? ({ score: { $meta: "textScore" }, ...buildSortSpec(filters.sort) } as Record<
        string,
        1 | -1 | { $meta: "textScore" }
      >)
    : buildSortSpec(filters.sort);

  const [initialDocs, total] = await Promise.all([
    ResearchOpportunityModel.find(match)
      .sort(sortSpec)
      .skip((filters.page - 1) * filters.limit)
      .limit(filters.limit)
      .maxTimeMS(MONGO_QUERY_MAX_TIME_MS)
      .lean(),
    ResearchOpportunityModel.countDocuments(match).maxTimeMS(
      MONGO_QUERY_MAX_TIME_MS
    ),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / filters.limit));
  const safePage = Math.min(filters.page, totalPages);
  const docs =
    total > 0 && safePage < filters.page
      ? await ResearchOpportunityModel.find(match)
          .sort(sortSpec)
          .skip((safePage - 1) * filters.limit)
          .limit(filters.limit)
          .maxTimeMS(MONGO_QUERY_MAX_TIME_MS)
          .lean()
      : initialDocs;

  const result: ResearchListResponseDTO = {
    items: (docs as Array<Record<string, unknown>>).map((d) =>
      serializeResearchDoc(d, true)
    ),
    pagination: {
      page: safePage,
      limit: filters.limit,
      total,
      totalPages,
      hasNextPage: safePage < totalPages,
      hasPrevPage: safePage > 1,
    },
    filters: emptyFacets,
  };

  if (isDefaultLanding) {
    defaultPageCache = {
      expiresAt: Date.now() + DEFAULT_PAGE1_TTL_MS,
      data: result,
    };
  }

  return result;
}

export const getResearchBySlug = cache(
  async (slug: string): Promise<ResearchOpportunityItemDTO | null> => {
    const cleanSlug = slug.trim().toLowerCase();
    if (!cleanSlug || !process.env.MONGODB_URI?.trim()) return null;

    await connectToDatabase();
    const doc = await ResearchOpportunityModel.findOne({ slug: cleanSlug })
      .maxTimeMS(MONGO_QUERY_MAX_TIME_MS)
      .lean();
    if (!doc) return null;
    return serializeResearchDoc(doc as unknown as Record<string, unknown>);
  }
);

export async function getCachedResearchMetadataBySlug(slug: string) {
  "use cache";
  cacheLife("hours");
  const item = await getResearchBySlug(slug);
  if (!item) return null;
  return {
    title: item.title,
    funder: item.funder,
    overview: item.overview,
    programTrack: item.programTrack,
    region: item.region,
    opportunityNumber: item.opportunityNumber,
    opportunityStatus: item.opportunityStatus,
  };
}

export async function getCachedActiveResearchSlugs(): Promise<
  Array<{ slug: string; updatedAt?: Date | string | null }>
> {
  "use cache";
  cacheLife("hours");
  if (!process.env.MONGODB_URI?.trim()) return [];
  try {
    await connectToDatabase();
    const todayUtc = new Date();
    todayUtc.setUTCHours(0, 0, 0, 0);
    const docs = await ResearchOpportunityModel.find({
      opportunityStatus: { $in: ["open", "forecasted"] },
      $or: [{ deadlineDate: null }, { deadlineDate: { $gte: todayUtc } }],
    })
      .select("slug updatedAt")
      .sort({ deadlineDate: 1 })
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
