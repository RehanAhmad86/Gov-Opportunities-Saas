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
  finderMaxPerPage: 6,
  finderMaxPages: 1,
  localHelpMaxPerPage: 6,
  localHelpMaxPages: 1,
  savedPresetsMax: 0,
  savedPipelineMax: 0,
  savedCalculationsMax: 0,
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
    name: "Free",
    tagline: "Full catalog browsing + starter workspace upon sign-up",
    monthlyPriceUsd: 0,
    annualPriceUsd: 0,
    recommended: false,
    highlights: [
      "Full search & pagination across all 17 categories & /local-help",
      "Save up to 3 pipeline items & 2 calculator checks",
      "1 alert category (monthly digest)",
    ],
    entitlements: {
      tier: "free",
      finderMaxPerPage: 18,
      finderMaxPages: 100,
      localHelpMaxPerPage: 18,
      localHelpMaxPages: 100,
      savedPresetsMax: 1,
      savedPipelineMax: 3,
      savedCalculationsMax: 2,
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
    tagline: "Core organization, checklists & weekly grant alerts",
    monthlyPriceUsd: 9,
    annualPriceUsd: 90,
    recommended: false,
    highlights: [
      "15 pipeline items, 10 saved calculator checks & 3 search presets",
      "Denial & Appeal Navigator + household document freshness alerts",
      "3 Single-Grant Brief PDFs/mo & 1 missing-grant request/mo",
      "5 alert categories with weekly email digests",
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
    tagline: "Full stacking guide, daily deadline alerts & PDF reports",
    monthlyPriceUsd: 29,
    annualPriceUsd: 290,
    recommended: true,
    highlights: [
      "100 pipeline items, 50 calculator checks & 15 search presets",
      "Full Benefit Stacking & Cliff Warnings + Appeal Navigator",
      "Unlimited Brief PDFs + 20 Pipeline & Compare PDFs/mo",
      "All 17 categories, daily 14d/7d/3d alerts, live .ics feed & 4 custom grant requests/mo",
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
    tagline: "Unlimited tracking, Track B SAM.gov compliance & priority concierge",
    monthlyPriceUsd: 49,
    annualPriceUsd: 490,
    recommended: false,
    highlights: [
      "Unlimited pipeline items, calculator snapshots, renewals & all PDFs",
      "Track B Federal Readiness Console (SAM.gov UEI + Grants.gov filename check)",
      "Priority real-time alerts + Federal Register policy updates",
      "12 priority missing-grant sourcing requests/mo",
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
