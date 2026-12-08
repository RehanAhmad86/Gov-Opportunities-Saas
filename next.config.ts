import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  serverExternalPackages: ["pdfkit"],
  cacheComponents: true,
  partialPrefetching: true,
  async redirects() {
    return [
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
};

export default nextConfig;
