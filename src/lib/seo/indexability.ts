import type { Metadata } from "next";

export const SITE_ORIGIN = (
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://grabgrant.com"
).replace(/\/+$/, "");

/**
 * Static sibling routes under /grants/ so dynamic /grants/[slug] records can never
 * collide with directory, discovery, pricing, or playbook pages.
 */
export const RESERVED_GRANTS_SLUGS = new Set<string>([
  "categories",
  "finder",
  "calculators",
  "local-help",
  "alerts",
  "use-cases",
  "pricing",
  "states",
]);

const PLACEHOLDER_SLUG_PREFIXES = ["test-", "draft-", "sample-", "placeholder-"];
const PLACEHOLDER_TITLE_PATTERN = /\b(test|placeholder|dummy|draft)\b/i;
const CLEAN_SLUG_PATTERN = /^[a-z0-9][a-z0-9-]*$/;

/**
 * Shared MongoDB projection containing every field inspected by
 * `isOpportunityIndexable()` plus `updatedAt`. `src/app/sitemap.ts` must import
 * and use this exact projection so valid indexable grants are never dropped.
 */
export const OPPORTUNITY_INDEXABILITY_PROJECTION = {
  _id: 0,
  slug: 1,
  title: 1,
  primaryCategory: 1,
  department: 1,
  summary: 1,
  description: 1,
  eligibility: 1,
  requiredDocuments: 1,
  applicationProcedure: 1,
  entityType: 1,
  isLoanNotGrant: 1,
  benefitAmount: 1,
  geography: 1,
  dates: 1,
  status: 1,
  dataQualityStatus: 1,
  officialApplicationUrl: 1,
  officialSourceUrl: 1,
  updatedAt: 1,
} as const;

export interface OpportunityIndexabilityInput {
  slug?: string | null;
  title?: string | null;
  primaryCategory?: string | null;
  department?: string | null;
  summary?: string | null;
  description?: string | null;
  eligibility?: {
    summary?: string | null;
    criteria?: string[] | null;
    incomeRequirements?: string | null;
  } | null;
  requiredDocuments?: string[] | null;
  applicationProcedure?: string[] | null;
  entityType?: string | null;
  isLoanNotGrant?: boolean | null;
  benefitAmount?: {
    displayText?: string | null;
    minAmount?: number | null;
    maxAmount?: number | null;
    kind?: string | null;
  } | null;
  geography?: {
    scope?: string | null;
    states?: string[] | null;
    level?: string | null;
  } | null;
  dates?: {
    openDate?: Date | string | null;
    closeDate?: Date | string | null;
    isOngoing?: boolean | null;
  } | null;
  status?: string | null;
  dataQualityStatus?: string | null;
  officialApplicationUrl?: string | null;
  officialSourceUrl?: string | null;
  officialUrl?: string | null;
  isDraft?: boolean | null;
  isDuplicate?: boolean | null;
  updatedAt?: Date | string | null;
}

export interface IndexabilityResult {
  indexable: boolean;
  reason?: string;
}

export function isValidHttpUrl(value: string | null | undefined): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function collectOpportunitySubstanceText(
  opp: OpportunityIndexabilityInput
): string {
  const seen = new Set<string>();
  const parts: string[] = [];

  const pushPart = (raw: string | null | undefined) => {
    const cleaned = (raw ?? "").replace(/\s+/g, " ").trim();
    if (!cleaned) return;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    parts.push(cleaned);
  };

  pushPart(opp.summary);
  pushPart(opp.description);
  pushPart(opp.eligibility?.summary);
  pushPart(opp.eligibility?.incomeRequirements);
  for (const c of opp.eligibility?.criteria ?? []) pushPart(c);
  for (const step of opp.applicationProcedure ?? []) pushPart(step);
  for (const doc of opp.requiredDocuments ?? []) pushPart(doc);

  return parts.join(" ");
}

/**
 * Deterministic YMYL quality gate shared between `/grants/[slug]` metadata and
 * `src/app/sitemap.ts`. Note: `dataQualityStatus: "needs_review"` is NOT rejected
 * unless the record fails actual content/substance/structure checks.
 */
export function isOpportunityIndexable(
  opp: OpportunityIndexabilityInput | null | undefined
): IndexabilityResult {
  if (!opp) {
    return { indexable: false, reason: "missing_record" };
  }

  if (opp.isDraft || opp.isDuplicate) {
    return { indexable: false, reason: "draft_or_duplicate" };
  }

  const slug = (opp.slug ?? "").trim().toLowerCase();
  if (!slug || !CLEAN_SLUG_PATTERN.test(slug)) {
    return { indexable: false, reason: "invalid_slug" };
  }
  if (RESERVED_GRANTS_SLUGS.has(slug)) {
    return { indexable: false, reason: "reserved_slug" };
  }
  if (PLACEHOLDER_SLUG_PREFIXES.some((prefix) => slug.startsWith(prefix))) {
    return { indexable: false, reason: "placeholder_slug" };
  }

  const title = (opp.title ?? "").trim();
  if (title.length < 8 || PLACEHOLDER_TITLE_PATTERN.test(title)) {
    return { indexable: false, reason: "invalid_title" };
  }

  if (!(opp.primaryCategory ?? "").trim()) {
    return { indexable: false, reason: "missing_category" };
  }

  if ((opp.department ?? "").trim().length < 2) {
    return { indexable: false, reason: "missing_department" };
  }

  const substance = collectOpportunitySubstanceText(opp);
  if (substance.length < 280) {
    return { indexable: false, reason: "insufficient_content_substance" };
  }

  const hasStructuredAttr =
    Boolean(opp.entityType) ||
    typeof opp.isLoanNotGrant === "boolean" ||
    Boolean((opp.benefitAmount?.displayText ?? "").trim()) ||
    opp.benefitAmount?.minAmount != null ||
    opp.benefitAmount?.maxAmount != null ||
    Boolean(opp.dates?.closeDate) ||
    Boolean(opp.dates?.isOngoing) ||
    Boolean((opp.geography?.scope ?? "").trim()) ||
    Boolean(opp.geography?.states?.length);

  if (!hasStructuredAttr) {
    return { indexable: false, reason: "missing_structured_attributes" };
  }

  const hasOfficialUrl =
    isValidHttpUrl(opp.officialSourceUrl) ||
    isValidHttpUrl(opp.officialApplicationUrl) ||
    isValidHttpUrl(opp.officialUrl);

  if (!hasOfficialUrl && !(opp.status ?? "").trim()) {
    return { indexable: false, reason: "missing_source_url_or_status" };
  }

  return { indexable: true };
}

export type PublicQueryState = "clean" | "tracking" | "pagination" | "filtered";

export interface PublicUrlClassification {
  state: PublicQueryState;
  indexable: boolean;
  canonicalUrl: string;
  pageNumber: number;
  alternates: Metadata["alternates"];
  robots: NonNullable<Metadata["robots"]>;
}

const DEFAULT_FILTER_KEYS = new Set<string>([
  "q",
  "sort",
  "state",
  "stateOnly",
  "tab",
  "goal",
  "audience",
  "level",
  "grantsOnly",
  "govOnly",
  "category",
  "sourceClassification",
  "openOnly",
  "includeClosed",
  "entityType",
  "assistanceType",
  "tool",
  "limit",
]);

const DEFAULT_TRACKING_KEYS = new Set<string>([
  "welcome",
  "returnTo",
  "plan",
  "checkout",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "ref",
  "fbclid",
  "gclid",
]);

export function buildAbsoluteCanonicalUrl(pathname: string): string {
  const normalized = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return normalized === "/" ? SITE_ORIGIN : `${SITE_ORIGIN}${normalized}`;
}

/**
 * Enforces the 3-bucket query-parameter canonical/robots policy:
 * 1. Clean & tracking/UI params (?welcome=1, ?returnTo=, ?plan=) -> index, follow + clean base canonical + en-US/x-default.
 * 2. Pure pagination (?page=2+ with no active filter/search/sort params) -> index, follow + self-canonical (?page=N) + en-US/x-default.
 * 3. Search/filter/sort combinations (?q=, ?state=, ?sort=, ?tab=, etc.) -> noindex, follow + self-canonical (never pointing canonical elsewhere alongside noindex).
 */
export function buildPublicAlternates(
  pathname: string,
  searchParams?: Record<string, string | string[] | undefined>,
  options?: {
    allowPurePagination?: boolean;
    trackingKeys?: Set<string>;
    filterKeys?: Set<string>;
  }
): PublicUrlClassification {
  const baseCanonical = buildAbsoluteCanonicalUrl(pathname);
  const allowPagination = options?.allowPurePagination ?? false;
  const trackingKeys = options?.trackingKeys ?? DEFAULT_TRACKING_KEYS;
  const filterKeys = options?.filterKeys ?? DEFAULT_FILTER_KEYS;

  const entries: Array<[string, string]> = [];
  if (searchParams) {
    for (const [k, rawVal] of Object.entries(searchParams)) {
      const val = (Array.isArray(rawVal) ? rawVal[0] : rawVal)?.trim();
      if (val) entries.push([k, val]);
    }
  }

  let hasFilterParam = false;
  let hasTrackingParam = false;
  let pageNumber = 1;

  for (const [k, val] of entries) {
    if (k === "page") {
      const parsed = Number.parseInt(val, 10);
      if (Number.isFinite(parsed) && parsed > 1) {
        pageNumber = parsed;
      }
      continue;
    }
    if (filterKeys.has(k)) {
      hasFilterParam = true;
      continue;
    }
    if (trackingKeys.has(k)) {
      hasTrackingParam = true;
      continue;
    }
    // Unknown parameter defaults safely to filtered noindex rather than polluting index
    hasFilterParam = true;
  }

  // Case 3: Combinatorial filter/search/sort params -> noindex, follow + self-canonical
  if (hasFilterParam || (pageNumber > 1 && !allowPagination)) {
    const qs = new URLSearchParams(
      entries.sort(([a], [b]) => a.localeCompare(b))
    ).toString();
    const selfUrl = qs ? `${baseCanonical}?${qs}` : baseCanonical;
    return {
      state: "filtered",
      indexable: false,
      canonicalUrl: selfUrl,
      pageNumber,
      alternates: {
        canonical: selfUrl,
      },
      robots: {
        index: false,
        follow: true,
      },
    };
  }

  // Case 2: Pure pagination (?page=2+ with zero filter params) -> index, follow + self-canonical
  if (allowPagination && pageNumber > 1) {
    const selfUrl = `${baseCanonical}?page=${pageNumber}`;
    return {
      state: "pagination",
      indexable: true,
      canonicalUrl: selfUrl,
      pageNumber,
      alternates: {
        canonical: selfUrl,
        languages: {
          "en-US": selfUrl,
          "x-default": selfUrl,
        },
      },
      robots: {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          "max-image-preview": "large",
          "max-snippet": -1,
          "max-video-preview": -1,
        },
      },
    };
  }

  // Case 1: Clean URL or non-content UI/tracking params -> index, follow + clean base canonical
  return {
    state: hasTrackingParam ? "tracking" : "clean",
    indexable: true,
    canonicalUrl: baseCanonical,
    pageNumber: 1,
    alternates: {
      canonical: baseCanonical,
      languages: {
        "en-US": baseCanonical,
        "x-default": baseCanonical,
      },
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
  };
}
