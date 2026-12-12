import { cache } from "react";
import { cacheLife } from "next/cache";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db/mongodb";
import { getRfpStateName } from "@/lib/rfps/normalize-rfp";
import type {
  RfpFilterOptionsDTO,
  RfpListItemDTO,
  RfpListResponseDTO,
  RfpQueryFilters,
  RfpSortOption,
} from "@/lib/rfps/types";
import { RfpModel } from "@/models/Rfp";

export const UNRESTRICTED_SET_ASIDE_VALUE = "__none__";
export const MAX_RFP_PAGE = 200;
const MONGO_QUERY_MAX_TIME_MS = 8000;
const FACET_TTL_MS = 10 * 60 * 1000;
const DEFAULT_PAGE1_TTL_MS = 60 * 1000;

interface CachedFacetState {
  expiresAt: number;
  data: RfpFilterOptionsDTO;
}

interface CachedLandingState {
  expiresAt: number;
  data: RfpListResponseDTO;
}

let facetCache: CachedFacetState | null = null;
let facetInFlight: Promise<RfpFilterOptionsDTO> | null = null;

let defaultLandingCache: CachedLandingState | null = null;
let defaultLandingInFlight: Promise<RfpListResponseDTO> | null = null;

export function invalidateRfpQueryCaches() {
  facetCache = null;
  defaultLandingCache = null;
}

const RfpQuerySchema = z.object({
  q: z.string().trim().max(160).optional().default(""),
  industryCategory: z.string().trim().max(120).optional().default(""),
  popState: z
    .string()
    .trim()
    .max(10)
    .optional()
    .default("")
    .transform((s) => s.toUpperCase()),
  noticeType: z.string().trim().max(80).optional().default(""),
  setAside: z.string().trim().max(200).optional().default(""),
  status: z.enum(["open", "closed", "all"]).optional().default("open"),
  sort: z
    .enum(["deadline_asc", "posted_desc"])
    .optional()
    .default("deadline_asc"),
  page: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_RFP_PAGE)
    .optional()
    .default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(18),
});

export function parseRfpQueryParams(
  raw: Record<string, string | undefined>
): RfpQueryFilters {
  const parsed = RfpQuerySchema.safeParse({
    q: raw.q ?? "",
    industryCategory: raw.industryCategory ?? "",
    popState: raw.popState ?? "",
    noticeType: raw.noticeType ?? "",
    setAside: raw.setAside ?? "",
    status: raw.status || "open",
    sort: raw.sort || "deadline_asc",
    page: raw.page ?? 1,
    limit: raw.limit ?? 18,
  });

  if (parsed.success) {
    return parsed.data;
  }

  return {
    q: "",
    industryCategory: "",
    popState: "",
    noticeType: "",
    setAside: "",
    status: "open",
    sort: "deadline_asc",
    page: 1,
    limit: 18,
  };
}

function toIso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function truncateOverviewSnippet(raw: unknown, maxLen = 220): string {
  const str = String(raw ?? "").trim();
  if (str.length <= maxLen) return str;
  return `${str.slice(0, maxLen - 3).trim()}...`;
}

const RFP_LIST_PROJECTION = {
  noticeId: 1,
  solicitationNumber: 1,
  title: 1,
  slug: 1,
  overview: 1,
  agency: 1,
  subTier: 1,
  noticeType: 1,
  naicsCode: 1,
  industryCategory: 1,
  setAside: 1,
  popCity: 1,
  popState: 1,
  stateName: 1,
  postedDate: 1,
  responseDeadline: 1,
  status: 1,
  samUrl: 1,
  source: 1,
} as const;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function serializeRfpListItem(doc: any): RfpListItemDTO {
  const popState = String(doc.popState ?? "").toUpperCase();
  return {
    id: String(doc._id),
    noticeId: String(doc.noticeId ?? ""),
    solicitationNumber: String(doc.solicitationNumber ?? ""),
    title: String(doc.title ?? ""),
    slug: String(doc.slug ?? ""),
    overview: truncateOverviewSnippet(doc.overview, 220),
    agency: String(doc.agency ?? ""),
    subTier: String(doc.subTier ?? ""),
    office: "",
    noticeType: String(doc.noticeType ?? ""),
    naicsCode: String(doc.naicsCode ?? ""),
    industryCategory: String(doc.industryCategory ?? ""),
    setAsideCode: "",
    setAside: String(doc.setAside ?? ""),
    popCity: String(doc.popCity ?? ""),
    popState,
    stateName: String(doc.stateName || getRfpStateName(popState)),
    popZip: "",
    postedDate: toIso(doc.postedDate),
    responseDeadline: toIso(doc.responseDeadline),
    status: String(doc.status ?? "open"),
    primaryContact: {
      name: "",
      email: "",
      phone: "",
    },
    samUrl: String(doc.samUrl ?? ""),
    source: String(doc.source ?? "sam.gov"),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function serializeRfpDoc(doc: any): RfpListItemDTO {
  const popState = String(doc.popState ?? "").toUpperCase();
  return {
    id: String(doc._id),
    noticeId: String(doc.noticeId ?? ""),
    solicitationNumber: String(doc.solicitationNumber ?? ""),
    title: String(doc.title ?? ""),
    slug: String(doc.slug ?? ""),
    overview: String(doc.overview ?? ""),
    agency: String(doc.agency ?? ""),
    subTier: String(doc.subTier ?? ""),
    office: String(doc.office ?? ""),
    noticeType: String(doc.noticeType ?? ""),
    naicsCode: String(doc.naicsCode ?? ""),
    industryCategory: String(doc.industryCategory ?? ""),
    setAsideCode: String(doc.setAsideCode ?? ""),
    setAside: String(doc.setAside ?? ""),
    popCity: String(doc.popCity ?? ""),
    popState,
    stateName: String(doc.stateName || getRfpStateName(popState)),
    popZip: String(doc.popZip ?? ""),
    postedDate: toIso(doc.postedDate),
    responseDeadline: toIso(doc.responseDeadline),
    status: String(doc.status ?? "open"),
    primaryContact: {
      name: String(doc.primaryContact?.name ?? ""),
      email: String(doc.primaryContact?.email ?? ""),
      phone: String(doc.primaryContact?.phone ?? ""),
    },
    samUrl: String(doc.samUrl ?? ""),
    source: String(doc.source ?? "sam.gov"),
    createdAt: toIso(doc.createdAt),
    updatedAt: toIso(doc.updatedAt),
  };
}

/**
 * Fetches distinct RFP facet options with a 10-minute in-memory TTL + in-flight
 * deduplication so 5x distinct() scans never run on every search or page turn.
 */
export async function getRfpFilterOptions(): Promise<RfpFilterOptionsDTO> {
  const now = Date.now();
  if (facetCache && facetCache.expiresAt > now) {
    return facetCache.data;
  }
  if (facetInFlight) {
    return facetInFlight;
  }

  facetInFlight = (async () => {
    await connectToDatabase();

    const [rawIndustries, rawStates, rawNoticeTypes, rawSetAsides, rawStatuses] =
      await Promise.all([
        RfpModel.distinct("industryCategory").maxTimeMS(MONGO_QUERY_MAX_TIME_MS),
        RfpModel.distinct("popState").maxTimeMS(MONGO_QUERY_MAX_TIME_MS),
        RfpModel.distinct("noticeType").maxTimeMS(MONGO_QUERY_MAX_TIME_MS),
        RfpModel.distinct("setAside").maxTimeMS(MONGO_QUERY_MAX_TIME_MS),
        RfpModel.distinct("status").maxTimeMS(MONGO_QUERY_MAX_TIME_MS),
      ]);

    const industryCategories = rawIndustries
      .map((v) => String(v || "").trim())
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b));

    const states = rawStates
      .map((v) => String(v || "").trim().toUpperCase())
      .filter((code) => /^[A-Z]{2}$/.test(code))
      .map((code) => ({ code, name: getRfpStateName(code) || code }))
      .sort((a, b) => a.name.localeCompare(b.name));

    const noticeTypes = rawNoticeTypes
      .map((v) => String(v || "").trim())
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b));

    const setAsides = rawSetAsides
      .map((v) => String(v || "").trim())
      .filter((v) => v && v.toLowerCase() !== "no set aside used")
      .sort((a, b) => a.localeCompare(b));

    const statuses = rawStatuses
      .map((v) => String(v || "").trim().toLowerCase())
      .filter(Boolean)
      .sort((a, b) => (a === "open" ? -1 : b === "open" ? 1 : a.localeCompare(b)));

    const data: RfpFilterOptionsDTO = {
      industryCategories,
      states,
      noticeTypes,
      setAsides,
      statuses: statuses.length > 0 ? statuses : ["open"],
    };

    facetCache = {
      expiresAt: Date.now() + FACET_TTL_MS,
      data,
    };

    return data;
  })();

  try {
    return await facetInFlight;
  } finally {
    facetInFlight = null;
  }
}

function buildSortSpec(sort: RfpSortOption): Record<string, 1 | -1> {
  if (sort === "posted_desc") {
    return { postedDate: -1, responseDeadline: 1 };
  }
  return { responseDeadline: 1, postedDate: -1 };
}

function isDefaultLandingQuery(f: RfpQueryFilters): boolean {
  return (
    !f.q &&
    !f.industryCategory &&
    !f.popState &&
    !f.noticeType &&
    !f.setAside &&
    f.status === "open" &&
    f.sort === "deadline_asc" &&
    f.page === 1 &&
    f.limit === 18
  );
}

async function executeRfpQuery(
  filters: RfpQueryFilters
): Promise<RfpListResponseDTO> {
  await connectToDatabase();

  const query: Record<string, unknown> = {};

  if (filters.status && filters.status !== "all") {
    query.status = filters.status;
  }

  if (filters.industryCategory) {
    query.industryCategory = filters.industryCategory;
  }

  if (filters.popState && /^[A-Z]{2}$/.test(filters.popState)) {
    query.popState = filters.popState;
  }

  if (filters.noticeType) {
    query.noticeType = filters.noticeType;
  }

  if (filters.setAside) {
    if (filters.setAside === UNRESTRICTED_SET_ASIDE_VALUE) {
      query.setAside = { $in: ["", "No Set aside used"] };
    } else {
      query.setAside = filters.setAside;
    }
  }

  const trimmedQ = filters.q.trim();
  if (trimmedQ && /[a-z0-9]/i.test(trimmedQ)) {
    query.$text = { $search: trimmedQ };
  }

  const safePage = Math.min(MAX_RFP_PAGE, Math.max(1, filters.page));
  const sortSpec = buildSortSpec(filters.sort);
  const skip = (safePage - 1) * filters.limit;

  const [docs, total, availableFilters] = await Promise.all([
    RfpModel.find(query, RFP_LIST_PROJECTION)
      .sort(sortSpec)
      .skip(skip)
      .limit(filters.limit)
      .maxTimeMS(MONGO_QUERY_MAX_TIME_MS)
      .lean(),
    RfpModel.countDocuments(query).maxTimeMS(MONGO_QUERY_MAX_TIME_MS),
    getRfpFilterOptions(),
  ]);

  const rawTotalPages = Math.max(1, Math.ceil(total / filters.limit));
  const totalPages = Math.min(MAX_RFP_PAGE, rawTotalPages);

  return {
    ok: true,
    items: docs.map(serializeRfpListItem),
    total,
    pagination: {
      page: safePage,
      limit: filters.limit,
      total,
      totalPages,
      hasNextPage: safePage < totalPages && safePage < MAX_RFP_PAGE,
      hasPrevPage: safePage > 1,
    },
    filters: availableFilters,
  };
}

export async function queryRfps(
  filters: RfpQueryFilters
): Promise<RfpListResponseDTO> {
  if (isDefaultLandingQuery(filters)) {
    const now = Date.now();
    if (defaultLandingCache && defaultLandingCache.expiresAt > now) {
      return defaultLandingCache.data;
    }
    if (defaultLandingInFlight) {
      return defaultLandingInFlight;
    }

    defaultLandingInFlight = executeRfpQuery(filters).then((result) => {
      defaultLandingCache = {
        expiresAt: Date.now() + DEFAULT_PAGE1_TTL_MS,
        data: result,
      };
      return result;
    });

    try {
      return await defaultLandingInFlight;
    } finally {
      defaultLandingInFlight = null;
    }
  }

  return executeRfpQuery(filters);
}

export async function getRfpBySlug(slug: string): Promise<RfpListItemDTO | null> {
  const cleanSlug = slug.trim().toLowerCase();
  if (!cleanSlug || !/^[a-z0-9-]+$/.test(cleanSlug) || cleanSlug.length > 140) {
    return null;
  }
  await connectToDatabase();
  const doc = await RfpModel.findOne({ slug: cleanSlug }, { __v: 0 })
    .maxTimeMS(MONGO_QUERY_MAX_TIME_MS)
    .lean();
  if (!doc) return null;
  return serializeRfpDoc(doc);
}

export const getCachedRfpMetadataBySlug = cache(async (slug: string) => {
  "use cache";
  cacheLife("hours");
  if (!process.env.MONGODB_URI?.trim()) {
    return null;
  }
  return getRfpMetadataBySlug(slug);
});

export async function getRfpMetadataBySlug(slug: string): Promise<{
  title: string;
  agency: string;
  solicitationNumber: string;
  noticeType: string;
  stateName: string;
  popState: string;
  overview: string;
  industryCategory: string;
  status: string;
} | null> {
  const cleanSlug = slug.trim().toLowerCase();
  if (!cleanSlug || !/^[a-z0-9-]+$/.test(cleanSlug) || cleanSlug.length > 140) {
    return null;
  }
  await connectToDatabase();
  const doc = await RfpModel.findOne(
    { slug: cleanSlug },
    {
      _id: 0,
      title: 1,
      agency: 1,
      solicitationNumber: 1,
      noticeType: 1,
      stateName: 1,
      popState: 1,
      overview: 1,
      industryCategory: 1,
      status: 1,
    }
  )
    .maxTimeMS(MONGO_QUERY_MAX_TIME_MS)
    .lean();

  if (!doc) return null;

  return {
    title: String(doc.title ?? ""),
    agency: String(doc.agency ?? ""),
    solicitationNumber: String(doc.solicitationNumber ?? ""),
    noticeType: String(doc.noticeType ?? ""),
    stateName: String(doc.stateName ?? ""),
    popState: String(doc.popState ?? ""),
    overview: String(doc.overview ?? ""),
    industryCategory: String(doc.industryCategory ?? ""),
    status: String(doc.status ?? "open"),
  };
}
