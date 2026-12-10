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
  finderMaxPerPage: 5,
  finderMaxPages: 1,
  localHelpMaxPerPage: 5,
  localHelpMaxPages: 1,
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
    name: "Free Preview",
    tagline: "5-program preview + 1 trial search to explore",
    monthlyPriceUsd: 0,
    annualPriceUsd: 0,
    recommended: false,
    highlights: [
      "Up to 5 preview listings per category page",
      "1 free trial keyword search & 3 calculator runs",
      "Full eligibility rules, checklists & apply links locked",
    ],
    entitlements: {
      tier: "free",
      finderMaxPerPage: 5,
      finderMaxPages: 1,
      localHelpMaxPerPage: 5,
      localHelpMaxPages: 1,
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
    tagline: "All categories, official links & starter tools",
    monthlyPriceUsd: 19,
    annualPriceUsd: 190,
    recommended: false,
    highlights: [
      "All aid categories & 50 states + DC",
      "Unlimited search & state/city filters",
      "Direct .gov apply links (zero broker fees)",
      "Full income rules & document checklists",
      "Local help offices & phone directory",
      "Save up to 3 custom search filters",
      "Compare up to 3 programs side by side",
      "Track up to 15 programs in your grant list",
      "25 calculator runs & 10 saved checks / month",
      "3 single-program PDF summaries / month",
      "Weekly email alerts (up to 5 categories)",
      "Downloadable deadline calendar (.ics)",
      "Household checklist & denial appeal guide",
      "Basic tips for combining multiple benefits",
      "1 custom grant lookup request / month",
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
    tagline: "Daily deadline alerts, full combining guides & PDF reports",
    monthlyPriceUsd: 29,
    annualPriceUsd: 290,
    recommended: true,
    highlights: [
      "All aid categories & 50 states + DC",
      "Unlimited search & state/city filters",
      "Direct .gov apply links (zero broker fees)",
      "Full income rules & document checklists",
      "Local help offices & phone directory",
      "Save up to 15 custom search filters",
      "Compare up to 4 programs side by side",
      "Track up to 100 programs in your grant list",
      "150 calculator runs & 50 saved checks / month",
      "Unlimited single-program PDF summaries",
      "20 full list & comparison PDFs / month",
      "Daily email alerts (all categories)",
      "Live auto-updating deadline calendar",
      "3 program renewal reminders",
      "Full benefit combining guide & denial appeals",
      "4 custom grant lookup requests / month",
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
    tagline: "Unlimited tracking, instant alerts & business grant tools",
    monthlyPriceUsd: 49,
    annualPriceUsd: 490,
    recommended: false,
    highlights: [
      "All aid categories & 50 states + DC",
      "Unlimited search & state/city filters",
      "Direct .gov apply links (zero broker fees)",
      "Full income rules & document checklists",
      "Local help offices & phone directory",
      "Unlimited custom search filters",
      "Compare up to 6 programs side by side",
      "Track unlimited programs in your grant list",
      "Unlimited calculator runs & saved checks",
      "Unlimited single, list & comparison PDFs",
      "Instant deadline alerts (all categories)",
      "Live auto-updating deadline calendar",
      "Unlimited program renewal reminders",
      "Full cross-program benefit combining guide",
      "Denial appeals & Business/Nonprofit grant checklist",
      "12 priority grant lookup requests / month",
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
