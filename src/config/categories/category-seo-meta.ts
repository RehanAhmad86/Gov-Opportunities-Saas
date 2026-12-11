import type { Metadata } from "next";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";
import { buildWebOrCollectionPageJsonLd } from "@/lib/seo/schema";

export interface CategorySeoEntry {
  title: string;
  description: string;
}

export const CATEGORY_SEO_META: Record<string, CategorySeoEntry> = {
  "financial-assistance": {
    title: "US Financial Aid & Cash Assistance Grants",
    description:
      "Find US cash assistance, SNAP food benefits, WIC, EITC tax credits, and emergency relief grants with official agency eligibility and application links.",
  },
  "housing-assistance": {
    title: "Housing Grants, Section 8 & Rental Aid",
    description:
      "Find Section 8 Housing Choice Vouchers, public housing, state first-time homebuyer grants, rental relief, and HUD-approved housing help across the US.",
  },
  "healthcare-and-medical-support": {
    title: "Healthcare Grants, Medicaid & Rx Aid",
    description:
      "Compare state Medicaid and CHIP limits, ACA health subsidies, Medicare savings programs, community clinics, and prescription aid with official links.",
  },
  "childcare-and-family-support": {
    title: "Childcare Grants, Head Start & Family Aid",
    description:
      "Find 50-state childcare assistance, Head Start programs, paid family leave, foster care support, and school meal grants with official application links.",
  },
  "energy-and-utility-assistance": {
    title: "Energy, LIHEAP & Utility Relief Grants",
    description:
      "Find LIHEAP heating and cooling assistance, home weatherization grants, clean energy rebates, and local utility discount programs by US state.",
  },
  "ev-and-transportation-incentives": {
    title: "EV Rebates, Chargers & Transit Grants",
    description:
      "Find US state and utility EV rebates, home charger incentives, discounted transit passes, and clean vehicle grants verified from official sources.",
  },
  "education-and-scholarships": {
    title: "Federal Pell Grants & College Scholarships",
    description:
      "Explore Federal Pell Grants, 50-state college scholarships, free community college programs, student loan relief, and academic research funding.",
  },
  "free-training-and-skill-dev": {
    title: "Free Job Training Grants & Apprenticeships",
    description:
      "Find free job training vouchers, registered apprenticeships, state upskilling grants, and American Job Centers across all US states.",
  },
  "legal-assistance": {
    title: "Free Civil Legal Aid & Tenant Help",
    description:
      "Find free civil legal aid, eviction defense clinics, 50-state LawHelp portals, fair housing centers, and pro bono US legal services.",
  },
  "business-grants-and-funding": {
    title: "Small Business Grants & SBA Funding",
    description:
      "Find US federal small business grants, SBIR innovation awards, state business funding, and clearly labeled SBA loans with free local advisors.",
  },
  "nonprofit-and-ngo-funding": {
    title: "Nonprofit & 501(c)(3) Grants & Funding",
    description:
      "Search US federal, state, and private foundation grants for 501(c)(3) nonprofits, arts groups, and community organizations free.",
  },
  "employment-and-unemployment": {
    title: "Unemployment Benefits & Job Support",
    description:
      "Find official 50-state Unemployment Insurance portals, disaster jobless aid, wage subsidies, and job placement assistance across the US.",
  },
  "agriculture-and-rural-dev": {
    title: "USDA Farm Grants & Rural Funding",
    description:
      "Find USDA farm conservation grants, specialty crop awards, rural business development funding, and clearly labeled farm loan programs.",
  },
  "environment-and-sustainability": {
    title: "EPA Environmental & Clean Energy Grants",
    description:
      "Browse EPA environmental grants, watershed conservation funding, water rebates, and clean energy incentives across all 50 US states.",
  },
  "senior-citizens-and-retirement": {
    title: "Senior Grants, Benefits & Property Relief",
    description:
      "Find Social Security benefits, Medicare savings, state senior property tax relief, meal programs, and local Area Agencies on Aging.",
  },
  "disability-and-veterans-support": {
    title: "Disability & Veterans Grants, VA & GI Bill",
    description:
      "Check SSDI/SSI income limits, ABLE accounts, VA disability benefits, veteran housing grants, GI Bill funding, and free local veteran offices.",
  },
  "other-government-community": {
    title: "FEMA Disaster Relief, 211 & Community Aid",
    description:
      "Find FEMA disaster relief grants, 211 food and shelter help, phone and internet bill discounts, public libraries, and unclaimed property portals.",
  },
};

export function buildCategoryMetadata(
  slug: string,
  searchParams?: Record<string, string | string[] | undefined>
): Metadata {
  const entry = CATEGORY_SEO_META[slug] ?? {
    title: "US Grant & Assistance Programs",
    description:
      "Explore verified US federal, state, and local grant and assistance programs with official agency application links.",
  };

  return buildPublicPageMetadata({
    pathname: `/grants/categories/${slug}`,
    title: entry.title,
    description: entry.description,
    searchParams,
    allowPurePagination: true,
  });
}

export function buildCategoryJsonLd(slug: string): Record<string, unknown> {
  const entry = CATEGORY_SEO_META[slug] ?? {
    title: "US Grant & Assistance Programs",
    description:
      "Explore verified US federal, state, and local grant and assistance programs with official agency application links.",
  };

  return buildWebOrCollectionPageJsonLd({
    pageType: "CollectionPage",
    pathname: `/grants/categories/${slug}`,
    name: entry.title,
    description: entry.description,
    breadcrumbs: [
      { name: "Home", pathname: "/" },
      { name: entry.title, pathname: `/grants/categories/${slug}` },
    ],
  });
}
