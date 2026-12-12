import type { MetadataRoute } from "next";
import { SITE_ORIGIN } from "@/lib/seo/indexability";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/dashboard/", "/account/", "/admin/"],
      },
    ],
    sitemap: [
      `${SITE_ORIGIN}/sitemap.xml`,
      `${SITE_ORIGIN}/rfps/sitemap.xml`,
      `${SITE_ORIGIN}/research/sitemap.xml`,
      `${SITE_ORIGIN}/global-funding/sitemap.xml`,
    ],
  };
}
