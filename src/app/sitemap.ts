import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { CATEGORY_REGISTRY } from "@/config/categories/category-registry";
import { US_STATE_HUB_ENTRIES } from "@/config/geography/us-states";
import { USE_CASE_PLAYBOOKS } from "@/config/use-cases/use-case-playbooks";
import { connectToDatabase } from "@/lib/db/mongodb";
import {
  isOpportunityIndexable,
  OPPORTUNITY_INDEXABILITY_PROJECTION,
  SITE_ORIGIN,
  type OpportunityIndexabilityInput,
} from "@/lib/seo/indexability";
import { OpportunityModel } from "@/models/Opportunity";

async function getCachedIndexableOpportunities() {
  "use cache";
  cacheLife("hours");

  if (!process.env.MONGODB_URI?.trim()) {
    return [] as Array<{ slug: string; updatedAt?: Date | string | null }>;
  }

  try {
    await connectToDatabase();
    const docs = (await OpportunityModel.find(
      {},
      OPPORTUNITY_INDEXABILITY_PROJECTION
    )
      .sort({ updatedAt: -1 })
      .lean()) as unknown as OpportunityIndexabilityInput[];

    return docs
      .filter((doc) => isOpportunityIndexable(doc).indexable)
      .map((doc) => ({
        slug: String(doc.slug),
        updatedAt: doc.updatedAt ?? null,
      }));
  } catch (err) {
    console.warn("[sitemap] Falling back to static URLs:", err);
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticUrls: MetadataRoute.Sitemap = [
    { url: SITE_ORIGIN },
    { url: `${SITE_ORIGIN}/grants/finder` },
    { url: `${SITE_ORIGIN}/grants/calculators` },
    { url: `${SITE_ORIGIN}/grants/readiness` },
    { url: `${SITE_ORIGIN}/grants/local-help` },
    { url: `${SITE_ORIGIN}/grants/alerts` },
    { url: `${SITE_ORIGIN}/grants/pricing` },
    { url: `${SITE_ORIGIN}/grants/use-cases` },
    { url: `${SITE_ORIGIN}/grants/states` },
    { url: `${SITE_ORIGIN}/rfps` },
    { url: `${SITE_ORIGIN}/research` },
    { url: `${SITE_ORIGIN}/global-funding` },
    { url: `${SITE_ORIGIN}/benefits` },
    { url: `${SITE_ORIGIN}/about` },
    { url: `${SITE_ORIGIN}/editorial-policy` },
    { url: `${SITE_ORIGIN}/privacy` },
    { url: `${SITE_ORIGIN}/terms` },
    ...US_STATE_HUB_ENTRIES.map((state) => ({
      url: `${SITE_ORIGIN}${state.href}`,
    })),
    ...CATEGORY_REGISTRY.map((cat) => ({
      url: `${SITE_ORIGIN}${cat.href}`,
    })),
    ...USE_CASE_PLAYBOOKS.map((playbook) => ({
      url: `${SITE_ORIGIN}/grants/use-cases/${playbook.slug}`,
    })),
  ];

  const grants = await getCachedIndexableOpportunities();
  const grantUrls: MetadataRoute.Sitemap = grants.map((grant) => ({
    url: `${SITE_ORIGIN}/grants/${grant.slug}`,
    ...(grant.updatedAt
      ? { lastModified: new Date(String(grant.updatedAt)) }
      : {}),
  }));

  return [...staticUrls, ...grantUrls];
}
