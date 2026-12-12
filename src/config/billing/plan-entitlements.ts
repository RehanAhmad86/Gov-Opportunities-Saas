import type { PlanTier } from "@/models/User";

export type EffectiveTier = "guest" | PlanTier;
export type BillingInterval = "monthly" | "annual";

export type DigestCadence = "none" | "monthly" | "weekly" | "daily" | "realtime";
export type StackingGuideLevel = "none" | "notes" | "full" | "full_cross_category";
export type ReadinessTrackerLevel = "none" | "household" | "household_and_track_b";
export type IcsFeedMode = "none" | "download" | "live_feed";

export interface PlanEntitlements {
  tier: EffectiveTier;
  finderMaxPerPage: number;
  finderMaxPages: number;
  localHelpMaxPerPage: number;
  localHelpMaxPages: number;
  savedPresetsMax: number; // -1 = unlimited
  savedPipelineMax: number; // -1 = unlimited
  savedCalculationsMax: number; // -1 = unlimited
  calculatorRunsLimit: number; // -1 = unlimited
  pdfBriefsPerMonth: number; // -1 = unlimited
  pdfReportsPerMonth: number; // -1 = unlimited
  pdfComparesPerMonth: number; // -1 = unlimited
  conciergeRequestsPerMonth: number;
  preferenceCategoriesMax: number;
  renewalTrackersMax: number; // -1 = unlimited
  compareMaxItems: number;
  emailDigestCadence: DigestCadence;
  stackingGuideLevel: StackingGuideLevel;
  appealNavigatorEnabled: boolean;
  readinessTrackerLevel: ReadinessTrackerLevel;
  icsFeedMode: IcsFeedMode;
}

export interface PlanCatalogEntry {
  tier: PlanTier;
  name: string;
  tagline: string;
  monthlyPriceUsd: number;
  annualPriceUsd: number;
  recommended: boolean;
  highlights: string[];
  entitlements: PlanEntitlements;
}

export const GUEST_ENTITLEMENTS: PlanEntitlements = {
  tier: "guest",
  finderMaxPerPage: 24,
  finderMaxPages: 500,
  localHelpMaxPerPage: 24,
  localHelpMaxPages: 500,
  savedPresetsMax: 0,
  savedPipelineMax: 0,
  savedCalculationsMax: 0,
  calculatorRunsLimit: 1,
  pdfBriefsPerMonth: 0,
  pdfReportsPerMonth: 0,
  pdfComparesPerMonth: 0,
  conciergeRequestsPerMonth: 0,
  preferenceCategoriesMax: 0,
  renewalTrackersMax: 0,
  compareMaxItems: 2,
  emailDigestCadence: "none",
  stackingGuideLevel: "none",
  appealNavigatorEnabled: false,
  readinessTrackerLevel: "none",
  icsFeedMode: "none",
};

export const PLAN_CATALOG: Record<PlanTier, PlanCatalogEntry> = {
  free: {
    tier: "free",
    name: "Free Access",
    tagline: "Free browsing + 3 eligibility calculator runs & 1 saved preset",
    monthlyPriceUsd: 0,
    annualPriceUsd: 0,
    recommended: false,
    highlights: [
      "Browse all categories, filters & .gov links free",
      "3 live calculator runs & 2 saved checks / month",
      "1 saved search preset & monthly deadline digest",
    ],
    entitlements: {
      tier: "free",
      finderMaxPerPage: 24,
      finderMaxPages: 500,
      localHelpMaxPerPage: 24,
      localHelpMaxPages: 500,
      savedPresetsMax: 1,
      savedPipelineMax: 3,
      savedCalculationsMax: 2,
      calculatorRunsLimit: 3,
      pdfBriefsPerMonth: 0,
      pdfReportsPerMonth: 0,
      pdfComparesPerMonth: 0,
      conciergeRequestsPerMonth: 0,
      preferenceCategoriesMax: 1,
      renewalTrackersMax: 0,
      compareMaxItems: 2,
      emailDigestCadence: "monthly",
      stackingGuideLevel: "none",
      appealNavigatorEnabled: false,
      readinessTrackerLevel: "none",
      icsFeedMode: "none",
    },
  },
  basic: {
    tier: "basic",
    name: "Basic",
    tagline: "Grant Pipeline, weekly alerts, comparisons & starter PDFs",
    monthlyPriceUsd: 19,
    annualPriceUsd: 190,
    recommended: false,
    highlights: [
      "Save up to 15 programs in Grant Pipeline",
      "Weekly grant & federal RFP email alerts (5 categories)",
      "Downloadable deadline calendar (.ics)",
      "Compare up to 3 programs side by side",
      "3 single-program PDF packets per month",
      "Document readiness checklist PDF export",
      "PDF export history & audit log",
      "25 eligibility calculator runs per month",
      "Save up to 10 calculator checks",
      "1 custom grant or RFP lookup request per month",
      "Published program overlap & rule notes",
      "10-question document readiness quiz",
      "Custom required document fields & tracker",
      "Denial appeal guide",
      "Save up to 3 custom search filters",
    ],
    entitlements: {
      tier: "basic",
      finderMaxPerPage: 24,
      finderMaxPages: 200,
      localHelpMaxPerPage: 24,
      localHelpMaxPages: 200,
      savedPresetsMax: 3,
      savedPipelineMax: 15,
      savedCalculationsMax: 10,
      calculatorRunsLimit: 25,
      pdfBriefsPerMonth: 3,
      pdfReportsPerMonth: 0,
      pdfComparesPerMonth: 0,
      conciergeRequestsPerMonth: 1,
      preferenceCategoriesMax: 5,
      renewalTrackersMax: 0,
      compareMaxItems: 3,
      emailDigestCadence: "weekly",
      stackingGuideLevel: "notes",
      appealNavigatorEnabled: true,
      readinessTrackerLevel: "household",
      icsFeedMode: "download",
    },
  },
  professional: {
    tier: "professional",
    name: "Professional",
    tagline: "Grant Pipeline, daily alerts, renewal reminders & full PDFs",
    monthlyPriceUsd: 29,
    annualPriceUsd: 290,
    recommended: true,
    highlights: [
      "Save up to 100 programs in Grant Pipeline",
      "3 automated benefit renewal reminders",
      "Daily grant & federal RFP email alerts (all categories)",
      "Compare up to 4 programs side by side",
      "Unlimited single-program PDF packets",
      "20 pipeline & comparison PDF reports per month",
      "Document readiness checklist PDF export",
      "PDF export history & audit log",
      "150 eligibility calculator runs per month",
      "Save up to 50 calculator checks",
      "4 custom grant or RFP lookup requests per month",
      "Published rule interaction notes",
      "Published threshold & eligibility rule updates",
      "10-question document readiness quiz",
      "Custom required document fields & tracker",
      "Denial appeal guide",
      "Save up to 15 custom search filters",
    ],
    entitlements: {
      tier: "professional",
      finderMaxPerPage: 36,
      finderMaxPages: 500,
      localHelpMaxPerPage: 36,
      localHelpMaxPages: 500,
      savedPresetsMax: 15,
      savedPipelineMax: 100,
      savedCalculationsMax: 50,
      calculatorRunsLimit: 150,
      pdfBriefsPerMonth: -1,
      pdfReportsPerMonth: 20,
      pdfComparesPerMonth: 20,
      conciergeRequestsPerMonth: 4,
      preferenceCategoriesMax: 17,
      renewalTrackersMax: 3,
      compareMaxItems: 4,
      emailDigestCadence: "daily",
      stackingGuideLevel: "full",
      appealNavigatorEnabled: true,
      readinessTrackerLevel: "household",
      icsFeedMode: "live_feed",
    },
  },
  premium: {
    tier: "premium",
    name: "Premium",
    tagline: "Unlimited Grant Pipeline, instant alerts & full PDF reporting",
    monthlyPriceUsd: 49,
    annualPriceUsd: 490,
    recommended: false,
    highlights: [
      "Unlimited programs in Grant Pipeline",
      "Unlimited automated benefit renewal reminders",
      "Instant grant & federal RFP email alerts (all categories)",
      "Compare up to 6 programs side by side",
      "Unlimited single-program PDF packets",
      "Unlimited full pipeline & comparison PDF reports",
      "Document readiness checklist PDF export",
      "PDF export history & audit log",
      "Unlimited eligibility calculator runs",
      "Unlimited saved calculator checks",
      "12 priority grant or RFP lookup requests per month",
      "Cross-program rule interaction & overlap reference",
      "10-question document readiness quiz",
      "Custom required document fields (Household + Org)",
      "SAM.gov & UEI business readiness checklist",
      "Denial appeal guide",
      "Unlimited custom search filters",
    ],
    entitlements: {
      tier: "premium",
      finderMaxPerPage: 36,
      finderMaxPages: 500,
      localHelpMaxPerPage: 36,
      localHelpMaxPages: 500,
      savedPresetsMax: -1,
      savedPipelineMax: -1,
      savedCalculationsMax: -1,
      calculatorRunsLimit: -1,
      pdfBriefsPerMonth: -1,
      pdfReportsPerMonth: -1,
      pdfComparesPerMonth: -1,
      conciergeRequestsPerMonth: 12,
      preferenceCategoriesMax: 17,
      renewalTrackersMax: -1,
      compareMaxItems: 6,
      emailDigestCadence: "realtime",
      stackingGuideLevel: "full_cross_category",
      appealNavigatorEnabled: true,
      readinessTrackerLevel: "household_and_track_b",
      icsFeedMode: "live_feed",
    },
  },
};

export const ORDERED_PAID_PLANS: PlanCatalogEntry[] = [
  PLAN_CATALOG.basic,
  PLAN_CATALOG.professional,
  PLAN_CATALOG.premium,
];

export const ALL_PLAN_ENTRIES: PlanCatalogEntry[] = [
  PLAN_CATALOG.free,
  PLAN_CATALOG.basic,
  PLAN_CATALOG.professional,
  PLAN_CATALOG.premium,
];

export function getPlanEntitlements(tier: EffectiveTier): PlanEntitlements {
  if (tier === "guest") return GUEST_ENTITLEMENTS;
  return PLAN_CATALOG[tier].entitlements;
}
