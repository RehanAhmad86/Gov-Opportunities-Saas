import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  trailingSlash: false,
  serverExternalPackages: ["pdfkit"],
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    cpus: 3,
    memoryBasedWorkersCount: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.grabgrant.com" }],
        destination: "https://grabgrant.com/:path*",
        permanent: true,
      },
      {
        source: "/opportunities/:slug",
        destination: "/grants/:slug",
        permanent: true,
      },
      {
        source: "/categories",
        destination: "/#categories",
        permanent: true,
      },
      {
        source: "/categories/:path*",
        destination: "/grants/categories/:path*",
        permanent: true,
      },
      {
        source: "/finder",
        destination: "/grants/finder",
        permanent: true,
      },
      {
        source: "/calculators",
        destination: "/grants/calculators",
        permanent: true,
      },
      {
        source: "/local-help",
        destination: "/grants/local-help",
        permanent: true,
      },
      {
        source: "/alerts",
        destination: "/grants/alerts",
        permanent: true,
      },
      {
        source: "/pricing",
        destination: "/grants/pricing",
        permanent: true,
      },
      {
        source: "/use-cases",
        destination: "/grants/use-cases",
        permanent: true,
      },
      {
        source: "/use-cases/:path*",
        destination: "/grants/use-cases/:path*",
        permanent: true,
      },
    ];
  },
  async headers() {
    const noIndexHeaders = [
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
    ];

    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
      { source: "/api/:path*", headers: noIndexHeaders },
      { source: "/dashboard/:path*", headers: noIndexHeaders },
      { source: "/account/:path*", headers: noIndexHeaders },
      { source: "/admin/:path*", headers: noIndexHeaders },
      { source: "/login", headers: noIndexHeaders },
      { source: "/register", headers: noIndexHeaders },
      { source: "/forgot-password", headers: noIndexHeaders },
      { source: "/reset-password", headers: noIndexHeaders },
      { source: "/verify-email", headers: noIndexHeaders },
    ];
  },
};

export default nextConfig;
