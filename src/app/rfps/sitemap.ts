import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { connectToDatabase } from "@/lib/db/mongodb";
import { SITE_ORIGIN } from "@/lib/seo/indexability";
import { RfpModel } from "@/models/Rfp";

const MAX_RFP_SITEMAP_URLS = 45_000;

async function getCachedOpenRfpSitemapRows() {
  "use cache";
  cacheLife("hours");

  if (!process.env.MONGODB_URI?.trim()) {
    return [] as Array<{ slug: string; updatedAt?: Date | string | null }>;
  }

  try {
    await connectToDatabase();
    const docs = await RfpModel.find(
      { status: "open" },
      { _id: 0, slug: 1, updatedAt: 1, postedDate: 1 }
    )
      .sort({ postedDate: -1, updatedAt: -1 })
      .limit(MAX_RFP_SITEMAP_URLS)
      .lean();

    return docs
      .filter((d) => Boolean(d.slug))
      .map((d) => ({
        slug: String(d.slug),
        updatedAt: d.updatedAt ?? d.postedDate ?? null,
      }));
  } catch (err) {
    console.warn("[rfps/sitemap] Falling back cleanly:", err);
    return [];
  }
}

export default async function rfpsSitemap(): Promise<MetadataRoute.Sitemap> {
  const rows = await getCachedOpenRfpSitemapRows();

  return [
    { url: `${SITE_ORIGIN}/rfps` },
    ...rows.map((row) => ({
      url: `${SITE_ORIGIN}/rfps/${row.slug}`,
      ...(row.updatedAt
        ? { lastModified: new Date(String(row.updatedAt)) }
        : {}),
    })),
  ];
}
