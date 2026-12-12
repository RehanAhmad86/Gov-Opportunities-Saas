import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { connectToDatabase } from "@/lib/db/mongodb";
import { SITE_ORIGIN } from "@/lib/seo/indexability";
import { GlobalFundingOpportunityModel } from "@/models/GlobalFundingOpportunity";

const MAX_GF_SITEMAP_URLS = 10_000;

async function getCachedActiveGlobalFundingSitemapRows() {
  "use cache";
  cacheLife("hours");

  if (!process.env.MONGODB_URI?.trim()) {
    return [] as Array<{ slug: string; updatedAt?: Date | string | null }>;
  }

  try {
    await connectToDatabase();
    const todayUtc = new Date();
    todayUtc.setUTCHours(0, 0, 0, 0);

    const docs = await GlobalFundingOpportunityModel.find(
      {
        fundingStatus: { $in: ["open", "pipeline"] },
        $or: [{ deadlineDate: null }, { deadlineDate: { $gte: todayUtc } }],
      },
      { _id: 0, slug: 1, updatedAt: 1, deadlineSortAt: 1 }
    )
      .sort({ deadlineSortAt: 1 })
      .limit(MAX_GF_SITEMAP_URLS)
      .maxTimeMS(8000)
      .lean();

    return docs
      .filter((d) => Boolean(d.slug))
      .map((d) => ({
        slug: String(d.slug),
        updatedAt: d.updatedAt ?? null,
      }));
  } catch (err) {
    console.warn("[global-funding/sitemap] Falling back cleanly:", err);
    return [];
  }
}

export default async function globalFundingSitemap(): Promise<MetadataRoute.Sitemap> {
  const rows = await getCachedActiveGlobalFundingSitemapRows();

  return [
    { url: `${SITE_ORIGIN}/global-funding` },
    ...rows.map((row) => ({
      url: `${SITE_ORIGIN}/global-funding/${row.slug}`,
      ...(row.updatedAt
        ? { lastModified: new Date(String(row.updatedAt)) }
        : {}),
    })),
  ];
}
