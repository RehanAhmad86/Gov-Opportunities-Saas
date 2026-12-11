import {
  buildAbsoluteCanonicalUrl,
  SITE_ORIGIN,
} from "@/lib/seo/indexability";
import {
  normalizeUsEnglish,
  stripInternalCategoryCodes,
} from "@/lib/seo/metadata";

const ORG_ID = `${SITE_ORIGIN}/#organization`;
const WEBSITE_ID = `${SITE_ORIGIN}/#website`;

export interface BreadcrumbItem {
  name: string;
  pathname: string;
}

export function buildBreadcrumbListSchema(
  items: BreadcrumbItem[]
): Record<string, unknown> {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: stripInternalCategoryCodes(normalizeUsEnglish(item.name)),
      item: buildAbsoluteCanonicalUrl(item.pathname),
    })),
  };
}

export function buildHomeJsonLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": ORG_ID,
        name: "Grab Grant",
        alternateName: ["GrabGrant", "GrabGrant.com", "Grab Grant US"],
        url: SITE_ORIGIN,
        description:
          "Independent US grant, public funding, SAM.gov RFP, and eligibility calculator platform covering all 50 states and DC.",
        logo: {
          "@type": "ImageObject",
          url: `${SITE_ORIGIN}/brand/grabgrant-logo-512.png`,
          width: 512,
          height: 512,
        },
        email: "support@grabgrant.com",
        areaServed: "US",
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "customer support",
          email: "support@grabgrant.com",
          areaServed: "US",
          availableLanguage: "en-US",
        },
      },
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        name: "Grab Grant",
        alternateName: ["GrabGrant", "GrabGrant.com"],
        url: SITE_ORIGIN,
        inLanguage: "en-US",
        publisher: { "@id": ORG_ID },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${SITE_ORIGIN}/grants/finder?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };
}

export function buildWebOrCollectionPageJsonLd(options: {
  pageType: "WebPage" | "CollectionPage";
  pathname: string;
  name: string;
  description: string;
  breadcrumbs: BreadcrumbItem[];
  dateModified?: string | null;
}): Record<string, unknown> {
  const url = buildAbsoluteCanonicalUrl(options.pathname);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": options.pageType,
        "@id": `${url}#webpage`,
        url,
        name: stripInternalCategoryCodes(normalizeUsEnglish(options.name)),
        description: stripInternalCategoryCodes(
          normalizeUsEnglish(options.description)
        ),
        inLanguage: "en-US",
        isPartOf: { "@id": WEBSITE_ID },
        publisher: { "@id": ORG_ID },
        ...(options.dateModified ? { dateModified: options.dateModified } : {}),
      },
      buildBreadcrumbListSchema(options.breadcrumbs),
    ],
  };
}

export function buildOpportunityDetailJsonLd(options: {
  slug: string;
  title: string;
  description: string;
  department: string;
  isGovernment: boolean;
  isLoanNotGrant: boolean;
  areaServed: string | string[];
  officialUrl?: string | null;
  categoryName: string;
  categoryPath: string;
  dateModified?: string | null;
}): Record<string, unknown> {
  const url = buildAbsoluteCanonicalUrl(`/grants/${options.slug}`);
  const cleanTitle = stripInternalCategoryCodes(
    normalizeUsEnglish(options.title)
  );
  const cleanDescription = stripInternalCategoryCodes(
    normalizeUsEnglish(options.description)
  );

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${url}#webpage`,
        url,
        name: cleanTitle,
        description: cleanDescription,
        inLanguage: "en-US",
        isPartOf: { "@id": WEBSITE_ID },
        publisher: { "@id": ORG_ID },
        ...(options.dateModified ? { dateModified: options.dateModified } : {}),
        mainEntity: {
          "@type": options.isGovernment ? "GovernmentService" : "Service",
          name: cleanTitle,
          serviceType: options.isLoanNotGrant
            ? "Government or Public Loan Program"
            : "Public Grant & Financial Assistance Program",
          provider: {
            "@type": options.isGovernment
              ? "GovernmentOrganization"
              : "Organization",
            name: options.department,
            ...(options.officialUrl ? { url: options.officialUrl } : {}),
          },
          areaServed: options.areaServed,
          url,
        },
      },
      buildBreadcrumbListSchema([
        { name: "Home", pathname: "/" },
        { name: options.categoryName, pathname: options.categoryPath },
        { name: cleanTitle, pathname: `/grants/${options.slug}` },
      ]),
    ],
  };
}
