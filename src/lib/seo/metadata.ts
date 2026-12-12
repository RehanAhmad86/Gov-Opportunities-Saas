import type { Metadata } from "next";
import {
  buildPublicAlternates,
  type OpportunityIndexabilityInput,
} from "@/lib/seo/indexability";

export const PRIVATE_NOINDEX_ROBOTS: NonNullable<Metadata["robots"]> = {
  index: false,
  follow: false,
};

export function buildPrivatePageMetadata(options: {
  title: string;
  description: string;
}): Metadata {
  return {
    title: stripInternalCategoryCodes(normalizeUsEnglish(options.title)),
    description: stripInternalCategoryCodes(
      normalizeUsEnglish(options.description)
    ),
    robots: PRIVATE_NOINDEX_ROBOTS,
  };
}

/**
 * Normalizes UK English UI/metadata spelling to US English without ever mutating
 * DB query parameters or `entityType: "programme"` model values.
 */
export function normalizeUsEnglish(input: string): string {
  return input
    .replace(/\bProgrammes\b/g, "Programs")
    .replace(/\bprogrammes\b/g, "programs")
    .replace(/\bProgramme\b/g, "Program")
    .replace(/\bprogramme\b/g, "program")
    .replace(/\bCustomise\b/g, "Customize")
    .replace(/\bcustomise\b/g, "customize")
    .replace(/\bOrganisations\b/g, "Organizations")
    .replace(/\borganisations\b/g, "organizations")
    .replace(/\bOrganisation\b/g, "Organization")
    .replace(/\borganisation\b/g, "organization");
}

/**
 * Strips internal numeric/category codes like `(Category 01)` or `(Cat. 17)` from
 * public titles, meta descriptions, and breadcrumbs.
 */
export function stripInternalCategoryCodes(input: string): string {
  return input
    .replace(/\s*\((?:Category|Cat\.?)\s*\d+\)/gi, "")
    .replace(/\s*·\s*Category\s+\d+\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function truncateAtWord(input: string, maxLength: number): string {
  const clean = input.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLength) return clean;
  const sliced = clean.slice(0, Math.max(1, maxLength - 1));
  const lastSpace = sliced.lastIndexOf(" ");
  const boundary =
    lastSpace > Math.floor(maxLength * 0.55) ? sliced.slice(0, lastSpace) : sliced;
  return `${boundary.replace(/[\s,;:\-–—]+$/, "")}…`;
}

export interface PublicMetadataOptions {
  pathname: string;
  title: string;
  description: string;
  searchParams?: Record<string, string | string[] | undefined>;
  allowPurePagination?: boolean;
  forceNoIndex?: boolean;
  useAbsoluteTitle?: boolean;
  ogType?: "website" | "article";
}

/**
 * Builds canonical, US-targeted metadata for every public page and always
 * assigns `openGraph.url` dynamically to the resolved canonical URL.
 */
export function buildPublicPageMetadata(
  options: PublicMetadataOptions
): Metadata {
  const classification = buildPublicAlternates(
    options.pathname,
    options.searchParams,
    { allowPurePagination: options.allowPurePagination }
  );

  const rawCleanTitle = stripInternalCategoryCodes(
    normalizeUsEnglish(options.title)
  );
  const pageSuffix =
    classification.state === "pagination"
      ? ` — Page ${classification.pageNumber}`
      : "";

  const maxBaseTitleLen = options.useAbsoluteTitle ? 65 : 47;
  const effectiveTitle = pageSuffix
    ? `${truncateAtWord(
        rawCleanTitle,
        Math.max(28, (options.useAbsoluteTitle ? 68 : 54) - pageSuffix.length)
      )}${pageSuffix}`
    : truncateAtWord(rawCleanTitle, maxBaseTitleLen);

  const normalizedDesc = stripInternalCategoryCodes(
    normalizeUsEnglish(options.description)
  );
  const descPageSuffix =
    classification.state === "pagination"
      ? ` (Page ${classification.pageNumber}).`
      : "";
  const effectiveDescription = descPageSuffix
    ? `${truncateAtWord(
        normalizedDesc.replace(/\.+$/, ""),
        Math.max(100, 155 - descPageSuffix.length)
      )}${descPageSuffix}`
    : truncateAtWord(normalizedDesc, 155);

  const robots: NonNullable<Metadata["robots"]> = options.forceNoIndex
    ? { index: false, follow: true }
    : classification.robots;

  const fullOgTitle = options.useAbsoluteTitle
    ? effectiveTitle
    : `${effectiveTitle} | Grab Grant`;

  return {
    title: options.useAbsoluteTitle
      ? { absolute: effectiveTitle }
      : effectiveTitle,
    description: effectiveDescription,
    alternates: options.forceNoIndex
      ? { canonical: classification.canonicalUrl }
      : classification.alternates,
    robots,
    openGraph: {
      type: options.ogType ?? "website",
      locale: "en_US",
      siteName: "Grab Grant",
      url: classification.canonicalUrl,
      title: fullOgTitle,
      description: effectiveDescription,
    },
    twitter: {
      card: "summary_large_image",
      title: fullOgTitle,
      description: effectiveDescription,
    },
  };
}

/**
 * Builds clean, non-boilerplate title and unique data-backed meta description for
 * `/grants/[slug]` detail pages without leaking `(Cat. XX)` or UK spelling.
 */
export function buildOpportunityDetailMetadata(params: {
  slug: string;
  item: OpportunityIndexabilityInput;
  forceNoIndex?: boolean;
}): Metadata {
  const { slug, item, forceNoIndex = false } = params;
  const cleanTitle = stripInternalCategoryCodes(
    normalizeUsEnglish((item.title ?? "Public Grant Program").trim())
  );

  const titleCandidate =
    cleanTitle.length <= 24
      ? `${cleanTitle} — Eligibility & Apply`
      : truncateAtWord(cleanTitle, 48);

  const agency = (item.department ?? "US Public Agency").trim();
  const fundingLabel = item.isLoanNotGrant ? "Repayable Loan" : "Grant / Aid";
  const amountText = (item.benefitAmount?.displayText ?? "").trim();
  const scopeText = (item.geography?.scope ?? "").trim();
  const summaryText = stripInternalCategoryCodes(
    normalizeUsEnglish(
      (item.summary ?? item.eligibility?.summary ?? item.description ?? "").trim()
    )
  );

  const metaParts = [
    `${cleanTitle} (${fundingLabel}) administered by ${agency}.`,
    amountText ? `Funding: ${amountText}.` : "",
    scopeText ? `Coverage: ${scopeText}.` : "",
    summaryText,
  ].filter(Boolean);

  const description = truncateAtWord(metaParts.join(" "), 155);

  return buildPublicPageMetadata({
    pathname: `/grants/${slug}`,
    title: titleCandidate,
    description:
      description ||
      `${cleanTitle} from ${agency}. Review US eligibility rules, required documents, deadlines, and official application steps on GrabGrant.`,
    forceNoIndex,
    ogType: "article",
  });
}
