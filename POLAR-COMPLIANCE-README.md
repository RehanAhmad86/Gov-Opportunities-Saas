# GrabGrant — Polar.sh Compliance & SaaS Repositioning Changelog (`POLAR-COMPLIANCE-README.md`)

**Date:** December 10, 2026  
**Purpose:** Track every architectural, access-control, UI, disclaimer, and copy change made in response to Polar.sh's Merchant of Record compliance review—ensuring that **public grant/benefit information, rules, and official `.gov` links are 100% free and unblurred**, **zero directory/listing-board framing remains**, **paid plans fund strictly SaaS productivity tools**, and **all calculators and rule references stay strictly non-advisory**.

---

## Why This Change Was Required

Polar.sh denied the appeal for two core reasons and flagged an additional compliance check:
1. **Paid Access to Public Listings & Links:** GrabGrant previously capped guests and Free users at 5 preview items per page (`FREE_PREVIEW_LIMIT`), 1 trial keyword search (`FREE_SEARCH_TRIAL_LIMIT`), locked filters, blurred summary/rule placeholders (`LockedDetailBlurCard`, `BlurredMoreResultsGrid`), and redacted official `.gov` application URLs.
2. **Directory / Listing Board Framing:** Site headers, hero chrome, category headings, Terms, and pricing bullets framed GrabGrant as a directory (`GRABGRANT · LIVE DIRECTORY`, `Verified US Agency Directory`, `Local Help Directory`, `US grant discovery directories`, and `"unlock full grants & official links"`).
3. **Advisory / Eligibility-Recommendation Guardrails:** Evaluators asked whether calculators or benefit-combining guides tell users what to claim or which benefits to combine.

---

## Summary of the Compliant SaaS Model

### 100% Free & Unrestricted Public Access (No Login, No Paywall, No Blur)
- Full browsing, search, multi-state/category/audience/grants-only/gov-only filtering, and pagination across all **17 categories**, **Aid & Grant Matcher** (`/grants/finder`), **Local Assistance Offices** (`/grants/local-help`), **Deadlines & Policy Alerts** (`/grants/alerts`), and **Use-Case Playbooks** (`/grants/use-cases/[role]`).
- Full unredacted detail pages (`/grants/[slug]`), eligibility criteria, income rules, interactive document checklists, application steps, local offices, and direct official `.gov` links.
- Legacy paywall/blur components (`BlurredMoreResultsGrid`, `GuestPreviewBanner`, `LockedSearchAndFilterBar`, `LockedDetailBlurCard`, `GatedCategoryPreviewBrowser`, `GatedCategoryProvidersPreview`, `UnlockTriggerButton`) were permanently deleted, and the unsolicited 5-second popup (`AutoModalScheduler`) was removed.

### Paid Plans (`$19 / $29 / $49`) Strictly Fund SaaS Productivity Tools
- **Grant Pipeline & Appeal Timelines:** Save tracked grants and manage stages (`/dashboard/pipeline`), plus published Denial Appeal window trackers.
- **Monthly Calculator Quotas & Saved Snapshots:** Tiered runs (`1` Guest / `3` Free / `25` Basic / `150` Professional / Unlimited Premium) and saved threshold snapshots (`/dashboard/calculators`).
- **Automated Deadline Alerts & Calendar Sync:** Weekly, daily, or instant email digests (`/dashboard/preferences`) and `.ics` calendar feeds.
- **Statutory Threshold & Rule-Interaction Reference:** Informational FPL/MAGI/SGA threshold watches on saved checks (zero recommendations on what to claim or combine).
- **Printable PDF Exports:** Single-program readiness packets, comparisons, and pipeline summaries (`/dashboard/exports`).
- **Document Readiness & Renewal Reminders:** Household/SAM checklists (`/dashboard/readiness`) and renewal trackers.
- **Custom Research Requests:** Monthly missing-grant research requests (`/dashboard/requests`).

### Strictly Non-Government, Non-Advisory Calculators & Rule References
- Persistent **Non-Government, Informational Reference Only** banners added in `CalculatorsWorkspace.tsx`, `Cat01FplCalculator.tsx`, and `SavedCalculatorsWorkspace.tsx` stating clearly that estimates apply published 2026–2027 statutory schedules to user inputs, are not tax/legal/financial/benefits advice, and do not tell users what to claim or combine.
- Removed `"Safe Stack"`, `"Combine"`, `"Stack"`, `"Remember..."`, `"Check your State EITC"`, `"Eligible for ABLE"`, and prescriptive loan/deduction advice across `stacking-rules.ts`, `stacking-advisor.service.ts`, `calculators.service.ts`, `senior-query.service.ts`, `disability-veterans-query.service.ts`, `SeniorAndDisabilityPanels.tsx`, `FplAndEitcPanels.tsx`, `EducationEnergyDisasterPanels.tsx`, and `use-case-playbooks.ts`.

---

## Complete File-by-File Change Log

### 1. Access Control, Gate Helpers & Deleted Legacy Blur Components
- **`src/lib/auth/content-access.ts`**, **`src/lib/auth/search-gate.ts`**, **`src/lib/auth/category-gate.ts`**: Removed the 5-item cap, 1-search trial wall, filter stripping, and item/detail/provider redaction while preserving `hasPaidPlanAccess` for SaaS workspace tools.
- **Deleted 7 legacy gate/blur components:**
  - `src/components/auth/BlurredMoreResultsGrid.tsx`
  - `src/components/auth/GuestPreviewBanner.tsx`
  - `src/components/auth/LockedSearchAndFilterBar.tsx`
  - `src/components/auth/UnlockTriggerButton.tsx`
  - `src/components/opportunities/LockedDetailBlurCard.tsx`
  - `src/components/categories/GatedCategoryPreviewBrowser.tsx`
  - `src/components/categories/GatedCategoryProvidersPreview.tsx`

### 2. API Routes & Discovery Pages
- **`src/app/api/finder/route.ts`** & **`src/app/grants/finder/page.tsx`**
- **`src/app/api/local-help/route.ts`** & **`src/app/grants/local-help/page.tsx`**
- **`src/app/api/alerts/overview/route.ts`** & **`src/app/grants/alerts/page.tsx`**
- **`src/app/api/cat-01/opportunities/[slug]/route.ts`**, **`src/app/grants/[slug]/page.tsx`**, & **`src/app/grants/[slug]/not-found.tsx`**
- **`src/app/grants/use-cases/[role]/page.tsx`**
- **All 17 category pages (`src/app/grants/categories/*/page.tsx`)** & **`src/components/categories/cat01..cat17/CatXXWorkspace.tsx`**
  - Unwrapped all locked preview branches (`initialLockedPreview={false}`), kept real `initialIsPaid` hydration for workspace tools, and stripped `"Directory"` / `"Verified US Agency Directory"` / `"listing"` labels (`Cat04–Cat07ProvidersDirectory.tsx`, `Cat08–Cat16ProgrammesBrowser.tsx`, `Cat16ScreenerAndGidsPanel.tsx`).
- **`src/components/opportunities/OpportunityCard.tsx`**, **`FinderWorkspace.tsx`**, **`LocalHelpDirectory.tsx`**, **`AlertsWorkspace.tsx`**, **`AccessGateContext.tsx`**
  - Removed all blurred teaser UI, lock CTAs, and the 5-second auto-modal trigger.

### 3. Metadata, Legal Pages, Home, Header, Footer, Pricing & Workspace
- **`src/app/layout.tsx`**, **`src/app/page.tsx`**, **`src/app/about/page.tsx`**, **`src/app/terms/page.tsx`**, **`src/app/privacy/page.tsx`**, **`src/app/editorial-policy/page.tsx`**, **`src/app/manifest.ts`**:
  - Stripped `"directory"`, `"listing"`, and `"trial-search"` references; repositioned GrabGrant strictly as an independent **eligibility-estimation and grant-readiness SaaS workflow platform** with explicit non-government, non-advisory disclosures.
- **`src/components/home/HeroSection.tsx`**, **`HeroLiveConsole.tsx`**, **`PlatformBenefitsSection.tsx`**, **`HouseholdAidLifecycleSection.tsx`**:
  - Replaced `GRABGRANT · LIVE DIRECTORY` with `GRABGRANT · ELIGIBILITY WORKSPACE` and reframed hero & benefit cards around eligibility estimation, readiness checklists, pipeline tracking, alerts, and PDF exports.
- **`src/components/layout/SiteHeader.tsx`** & **`SiteFooter.tsx`**:
  - Replaced `Directory Overview`, `Local Help Directory`, and `Tools & Directory` with `All Categories Overview`, `Local Assistance Offices`, and `Tools & Workspace`.
- **`src/config/billing/plan-entitlements.ts`**, **`src/config/platform/services-catalog.ts`**, **`src/app/benefits/page.tsx`**, **`src/app/grants/pricing/page.tsx`**, **`PricingWorkspace.tsx`**, **`UpgradeUnlockModal.tsx`**, **`src/app/register/page.tsx`**, **`src/app/login/page.tsx`**, **`src/app/dashboard/page.tsx`**, **`DashboardShell.tsx`**, **`PipelineWorkspace.tsx`**, **`PreferencesWorkspace.tsx`**, **`ReadinessWorkspace.tsx`**, **`RequestsWorkspace.tsx`**:
  - Tied all sign-up and paid tier highlights solely to SaaS productivity features.

### 4. Non-Advisory Calculator & Rule-Reference Updates
- **`src/config/compliance/stacking-rules.ts`**, **`src/services/workspace/stacking-advisor.service.ts`**, **`src/components/workspace/SavedCalculatorsWorkspace.tsx`**:
  - Replaced `"Safe Stack"` combos and prescriptive suggestions with neutral published statutory rule references and explicit `"Non-Government, Non-Advisory Reference Only"` notices.
- **`src/components/calculators/CalculatorsWorkspace.tsx`**, **`FplAndEitcPanels.tsx`**, **`SeniorAndDisabilityPanels.tsx`**, **`EducationEnergyDisasterPanels.tsx`**, **`Cat01FplCalculator.tsx`**, **`src/services/calculators/calculators.service.ts`**, **`src/services/cat15/senior-query.service.ts`**, **`src/services/cat16/disability-veterans-query.service.ts`**, **`src/config/use-cases/use-case-playbooks.ts`**, **`src/config/categories/home-categories.ts`**:
  - Replaced `"Official Estimates Only"`, `"Eligible"`, `"Safe Stack"`, and combining/claiming verbs with rule-based statutory threshold phrasing and explicit non-advisory disclaimers.

---

## Pre-Submission Verification Checklist
1. Deploy `main` -> `deploy` -> `https://grabgrant.com` and test logged-out in Incognito:
   - Zero auto-popups, zero blurs, zero `"directory"` or `"listing board"` wording, full access to all categories/finder/local offices/alerts/detail pages and `.gov` links.
   - Pricing, modals, `/benefits`, `/register`, `/about`, and `/terms` describe paid plans exclusively as eligibility-estimation and grant-readiness SaaS workflow tools.
   - All calculators and rule-interaction cards carry clear non-government, non-advisory disclosures without telling users what to claim or combine.
