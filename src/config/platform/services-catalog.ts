export interface TopBannerSlide {
  id: string;
  badge: string;
  message: string;
  ctaLabel: string;
  ctaHref: string;
}

export interface PlatformServiceItem {
  id: string;
  title: string;
  summary: string;
  tierLabel: string;
  href: string;
  ctaLabel: string;
  iconKey:
    | "search"
    | "calculator"
    | "pipeline"
    | "pdf"
    | "stacking"
    | "calendar"
    | "local"
    | "request";
}

export interface BenefitUseCaseSummary {
  title: string;
  summary: string;
  href: string;
}

export interface BenefitComparisonRow {
  feature: string;
  free: string;
  basic: string;
  professional: string;
  premium: string;
}

export const TOP_BANNER_SLIDES: TopBannerSlide[] = [
  {
    id: "full-directory",
    badge: "50-State Directory",
    message:
      "Unlock all 50 states, direct .gov apply links, and full required-document checklists across 17 categories.",
    ctaLabel: "See Paid Plans",
    ctaHref: "/grants/pricing",
  },
  {
    id: "calculators",
    badge: "7 Calculators",
    message:
      "Run 2026 FPL, IRS EITC, Pell Grant, Medicare IRMAA, VA GIDS, ZIP utility & disaster checks in seconds.",
    ctaLabel: "Open Calculators",
    ctaHref: "/grants/calculators",
  },
  {
    id: "pipeline",
    badge: "Grant Pipeline",
    message:
      "Save programs to your pipeline, track checklists from shortlist to award, and get denial appeal guides.",
    ctaLabel: "See All Benefits",
    ctaHref: "/benefits",
  },
  {
    id: "stacking",
    badge: "Cliff Alerts",
    message:
      "Protect your benefits with our Benefit Stacking Guide and automated FPL, MAGI, and SGA threshold warnings.",
    ctaLabel: "Unlock Pro",
    ctaHref: "/grants/pricing",
  },
  {
    id: "pdf-exports",
    badge: "PDF Reports",
    message:
      "Compare programs side by side and download clean PDF readiness packets and full pipeline reports.",
    ctaLabel: "Compare Plans",
    ctaHref: "/grants/pricing",
  },
  {
    id: "use-cases",
    badge: "All Households",
    message:
      "Tailored guides for families, students, seniors, veterans, homeowners, small businesses, and nonprofits.",
    ctaLabel: "Explore Use Cases",
    ctaHref: "/grants/use-cases",
  },
  {
    id: "alerts-requests",
    badge: "Alerts & Lookups",
    message:
      "Get deadline emails, live calendar sync, and custom research lookups when you cannot find a grant.",
    ctaLabel: "See All Benefits",
    ctaHref: "/benefits",
  },
];

export const PLATFORM_SERVICES: PlatformServiceItem[] = [
  {
    id: "verified-directory",
    title: "All 50 States & Official Links",
    summary:
      "Search federal, state, and local grants with plain-English rules, document checklists, and direct .gov portals—with loans labeled separately.",
    tierLabel: "Paid Plans ($19+)",
    href: "/grants/finder",
    ctaLabel: "Try Aid Matcher",
    iconKey: "search",
  },
  {
    id: "eligibility-calculators",
    title: "7 Live Eligibility Calculators",
    summary:
      "Estimate 2026 FPL, IRS EITC, Pell Grants, Medicare IRMAA, Disability ABLE/SGA, ZIP EV/utility rebates, and OpenFEMA disaster relief.",
    tierLabel: "Trial + Paid Tiers",
    href: "/grants/calculators",
    ctaLabel: "Open Calculators",
    iconKey: "calculator",
  },
  {
    id: "grant-pipeline",
    title: "Application Pipeline & Appeals",
    summary:
      "Save grants into an organized tracker from shortlist to award, check off required documents, and view denial appeal windows.",
    tierLabel: "Basic · Pro · Premium",
    href: "/dashboard/pipeline",
    ctaLabel: "View Pipeline",
    iconKey: "pipeline",
  },
  {
    id: "pdf-compare",
    title: "Side-by-Side Compare & PDFs",
    summary:
      "Compare up to 6 programs side by side and download printable single-grant briefs, full pipeline summaries, and comparison reports.",
    tierLabel: "Basic · Pro · Premium",
    href: "/dashboard/exports",
    ctaLabel: "See PDF Tools",
    iconKey: "pdf",
  },
  {
    id: "stacking-guide",
    title: "Benefit Stacking & Cliff Guide",
    summary:
      "Review safe program combinations and get automated warnings when saved income approaches Medicaid, IRMAA, or SGA phase-outs.",
    tierLabel: "Basic · Pro · Premium",
    href: "/dashboard/calculators",
    ctaLabel: "See Stacking Guide",
    iconKey: "stacking",
  },
  {
    id: "alerts-calendar",
    title: "Deadline Alerts & Calendar Sync",
    summary:
      "Receive weekly, daily, or instant email digests for new grants, approaching close dates, and recurring benefit or SAM.gov renewals.",
    tierLabel: "Paid Plans ($19+)",
    href: "/grants/alerts",
    ctaLabel: "Explore Alerts",
    iconKey: "calendar",
  },
  {
    id: "local-offices",
    title: "Local Help Office Directory",
    summary:
      "Find verified county, city, and community intake offices with phone numbers, addresses, and local waitlist status.",
    tierLabel: "Paid Plans ($19+)",
    href: "/grants/local-help",
    ctaLabel: "Find Local Help",
    iconKey: "local",
  },
  {
    id: "custom-lookups",
    title: "Custom Grant Lookup Requests",
    summary:
      "Missing a local or niche program? Paid members can submit lookup requests and import verified official portals into their pipeline.",
    tierLabel: "1–12 Requests / Mo",
    href: "/dashboard/requests",
    ctaLabel: "See Request Queue",
    iconKey: "request",
  },
];

export const BENEFIT_USE_CASES: BenefitUseCaseSummary[] = [
  {
    title: "Families & Households",
    summary:
      "SNAP, WIC, TANF, child tax credits, childcare subsidies, and emergency utility help.",
    href: "/grants/use-cases/families-and-households",
  },
  {
    title: "Students & Job Seekers",
    summary:
      "2026–27 Pell Grants, state promise scholarships, WIOA training, and unemployment aid.",
    href: "/grants/use-cases/students-and-job-seekers",
  },
  {
    title: "Seniors & Retirees",
    summary:
      "Social Security COLA, Medicare Savings Programs, property tax relief, and nutrition aid.",
    href: "/grants/use-cases/seniors-and-retirees",
  },
  {
    title: "Veterans & Disability",
    summary:
      "VA housing & GI Bill schools, SSI/SSDI work rules, ABLE accounts, and caregiver support.",
    href: "/grants/use-cases/veterans-and-disability",
  },
  {
    title: "Homeowners & Renters",
    summary:
      "Section 8 vouchers, rental relief, weatherization, heat pump rebates, and disaster recovery.",
    href: "/grants/use-cases/homeowners-and-renters",
  },
  {
    title: "Small Businesses & Nonprofits",
    summary:
      "SBIR/STTR innovation grants, federal nonprofit funding, SAM.gov readiness, and SBA comparisons.",
    href: "/grants/use-cases/small-businesses-and-nonprofits",
  },
];

export const BENEFIT_COMPARISON_ROWS: BenefitComparisonRow[] = [
  {
    feature: "Full 50-state listings & direct .gov apply links",
    free: "5 preview items (links locked)",
    basic: "Full access (24/page)",
    professional: "Full access (36/page)",
    premium: "Full access (36/page)",
  },
  {
    feature: "Keyword & state/city search filters",
    free: "1 trial search",
    basic: "Unlimited",
    professional: "Unlimited",
    premium: "Unlimited",
  },
  {
    feature: "Live eligibility & tax calculators",
    free: "3 runs total (1 as guest)",
    basic: "25 runs / month",
    professional: "150 runs / month",
    premium: "Unlimited runs",
  },
  {
    feature: "Save programs to Grant Pipeline",
    free: "Up to 3 manual items",
    basic: "Up to 15 programs",
    professional: "Up to 100 programs",
    premium: "Unlimited programs",
  },
  {
    feature: "Side-by-side program compare",
    free: "Up to 2 (preview)",
    basic: "Up to 3 programs",
    professional: "Up to 4 programs",
    premium: "Up to 6 programs",
  },
  {
    feature: "Printable PDF briefs & reports",
    free: "—",
    basic: "3 single briefs / mo",
    professional: "Unlimited briefs + 20 reports / mo",
    premium: "Unlimited all PDFs",
  },
  {
    feature: "Benefit Stacking & Cliff Guide",
    free: "—",
    basic: "Starter stacking notes",
    professional: "Full guide + cliff alerts",
    premium: "Full cross-program guide",
  },
  {
    feature: "Email deadline alerts & calendar sync",
    free: "Monthly (1 category)",
    basic: "Weekly (5 categories) + .ics",
    professional: "Daily (all 17) + live calendar",
    premium: "Instant alerts + live calendar",
  },
  {
    feature: "Custom missing-grant lookup requests",
    free: "—",
    basic: "1 / month",
    professional: "4 / month",
    premium: "12 priority / month",
  },
];
