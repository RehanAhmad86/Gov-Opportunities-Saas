import type { Metadata } from "next";
import { buildPublicPageMetadata } from "@/lib/seo/metadata";
import { buildWebOrCollectionPageJsonLd } from "@/lib/seo/schema";

export interface CategorySeoEntry {
  title: string;
  description: string;
}

export const CATEGORY_SEO_META: Record<string, CategorySeoEntry> = {
  "financial-assistance": {
    title: "US Financial Assistance & Cash Relief Grants",
    description:
      "Find US financial assistance programs including SNAP, TANF, WIC, EITC, and emergency relief with official agency eligibility and application links.",
  },
  "housing-assistance": {
    title: "Housing Assistance, Section 8 & Rental Grants",
    description:
      "Browse Section 8 Housing Choice Vouchers, public housing, state HFA down payment grants, rental aid, and HUD-approved counselors across the US.",
  },
  "healthcare-and-medical-support": {
    title: "US Healthcare, Medicaid, CHIP & Rx Assistance",
    description:
      "Compare state Medicaid and CHIP limits, ACA subsidies, Medicare savings programs, HRSA sliding-fee clinics, and prescription aid with official links.",
  },
  "childcare-and-family-support": {
    title: "Childcare Subsidies, Head Start & Family Aid",
    description:
      "Explore 50-state CCDF childcare subsidies, Head Start, paid family leave, foster care credits, and school meal programs with official portal links.",
  },
  "energy-and-utility-assistance": {
    title: "Energy, LIHEAP & Utility Bill Relief Grants",
    description:
      "Find LIHEAP heating and cooling assistance, DOE Weatherization grants, HEAR home energy rebates, and local utility discount programs by US state.",
  },
  "ev-and-transportation-incentives": {
    title: "EV, Charger Rebates & Transit Assistance",
    description:
      "Discover US state and utility EV rebates, home charger incentives, discounted transit passes, and clean fleet grants verified from official sources.",
  },
  "education-and-scholarships": {
    title: "Federal Pell Grants, Scholarships & Aid",
    description:
      "Explore Federal Pell Grants, 50-state scholarships, free community college programs, PSLF student loan relief, and academic research funding.",
  },
  "free-training-and-skill-dev": {
    title: "WIOA Job Training Grants & Apprenticeships",
    description:
      "Find free WIOA job training vouchers, registered apprenticeships, state upskilling grants, and American Job Centers across all US states.",
  },
  "legal-assistance": {
    title: "Free Civil Legal Aid & Tenant Defense Help",
    description:
      "Locate LSC-funded civil legal aid, eviction defense clinics, 50-state LawHelp portals, fair housing centers, and pro bono US legal services.",
  },
  "business-grants-and-funding": {
    title: "Small Business Grants, SBIR & SBA Funding",
    description:
      "Explore federal small business grants, SBIR/STTR awards, state capital programs, and clearly labeled SBA loans with free SBDC advisor links.",
  },
  "nonprofit-and-ngo-funding": {
    title: "Nonprofit Grants, 501(c)(3) & NGO Funding",
    description:
      "Search US federal and state 501(c)(3) nonprofit grants, arts and community awards, and private foundation funding with IRS 990 verification.",
  },
  "employment-and-unemployment": {
    title: "Unemployment Insurance (UI) & Job Assistance",
    description:
      "Access official 50-state Unemployment Insurance portals, Disaster Unemployment Assistance, wage subsidies, and Federal Bonding programs.",
  },
  "agriculture-and-rural-dev": {
    title: "USDA Farm Grants, Conservation & Rural Aid",
    description:
      "Find USDA NRCS conservation cost-share grants, specialty crop awards, rural development funds, and clearly labeled FSA farm loan programs.",
  },
  "environment-and-sustainability": {
    title: "EPA Environmental, Water & Clean Tech Grants",
    description:
      "Browse EPA environmental grants, watershed conservation funding, municipal water rebates, and clean technology incentives across US states.",
  },
  "senior-citizens-and-retirement": {
    title: "Senior Benefits, Retirement & Property Relief",
    description:
      "Explore Social Security benefits, Medicare savings, pension recovery, state senior property tax freezes, meals, and Area Agencies on Aging.",
  },
  "disability-and-veterans-support": {
    title: "Disability & Veterans Grants, VA & GI Bill",
    description:
      "Review SSDI/SSI rules, ABLE accounts, VA disability compensation, SAH housing grants, GI Bill benefits, and free county veteran service officers.",
  },
  "other-government-community": {
    title: "FEMA Disaster Relief, 211 & Community Aid",
    description:
      "Check OpenFEMA disaster relief declarations, 211 food and shelter networks, FCC Lifeline, public libraries, and state unclaimed property portals.",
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
