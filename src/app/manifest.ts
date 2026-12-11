import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Grab Grant — US Grants, Funding & Eligibility Rules",
    short_name: "Grab Grant",
    description:
      "Search US federal, state, and local grants, public assistance programs, eligibility calculators, and official application portals.",
    start_url: "/",
    display: "standalone",
    background_color: "#faf6f0",
    theme_color: "#2b1d14",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
      {
        src: "/icon.png",
        sizes: "96x96",
        type: "image/png",
      },
      {
        src: "/brand/grabgrant-icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/brand/grabgrant-logo-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
