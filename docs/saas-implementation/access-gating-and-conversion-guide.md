# FindGovAid — Access Gating, Search Trial, Home Lightening & Conversion Architecture Guide

> **Objective:** Protect high-value grant intelligence (`requiredDocuments`, eligibility rules, official application portals, full catalog rows, and comprehensive search) from unauthenticated guests and unpaid `free` accounts—enforcing hard backend redaction and query caps while delivering a calm, non-technical, high-converting user experience across Home, Categories, Finder, Opportunity Details, Registration, and Pricing.

---

## 1. Access Rules Summary (Zero Loopholes)

| Capability | Guest (Unauthenticated) & Signed-Up `free` (No Paid Plan) | Paid (`basic`, `professional`, `premium`) |
|---|---|---|
| **Home Page** | Clean lightened sections, zero dense jargon, no embedded pricing grid (links cleanly to `/pricing`) | Same clean homepage + workspace shortcuts |
| **Catalog Browsing (`/finder`, `/local-help`, `/categories/*`, `/alerts`)** | **Hard cap of `5` results per view**, `page = 1` locked (`total` shown as teaser e.g. *"Showing 5 of 42 matching programs"*) | Full paginated results per plan tier |
| **Comprehensive Search Bar** | **Hidden / Locked advanced filters**. Allowed **only `1` live keyword trial search** (tracked server-side); `2nd+` searches return `403` + open Unlock Modal | Full unlocked search bar & all filters |
| **Opportunity Cards (`OpportunityCard`)** | Shows Title, Agency, Category, Status, State & Benefit range teaser; **`officialApplicationUrl` & `officialSourceUrl` redacted to `null`**, action opens Unlock Modal | Full card + direct external `.gov` link + Save to Pipeline |
| **Opportunity Detail Page (`/opportunities/[slug]`)** | Header preview only. **Eligibility, Income Guidelines, Required Documents Checklist, Application Steps, Key Facts, Tables, Related Offices & Official URLs are OMITTED server-side** and rendered as blurred placeholder sections (`click -> Unlock Modal`) | Full unredacted detail breakdown, checklist, official portals & PDF download |
| **Post-Signup Flow (`/register`)** | Signing up redirects cleanly to **`/pricing?welcome=1`** showcasing what the platform unlocks across all 17 categories | Redirects cleanly to `/dashboard` or checkout success |

---

## 2. Backend Security & Redaction Architecture (No Client-Only Tricks)

Relying only on CSS `filter: blur(...)` with real text in HTML or API JSON is insecure because anyone can inspect DOM/Network responses. Every rule below **must** run on the server before data leaves Next.js:

### 2.1 Central Entitlement & Access Helper (`src/lib/auth/content-access.ts`)
- `hasPaidAccess(user: AuthUserDTO | null): boolean`
  - Uses `getEffectivePlanTier(user)` (`["basic", "professional", "premium"].includes(tier)`).
  - Returns `false` for `null` (guests) and `"free"` users (including expired/canceled plans past period end).
- `enforceCatalogPreviewCap<T>(items: T[], total: number, isPaid: boolean)`:
  - When `!isPaid`: slices/limits query to **`5` items**, forces `page = 1`, disables `hasNextPage`, and returns `{ isLockedPreview: true, hiddenCount: Math.max(0, total - 5) }`.
- `redactOpportunityListItem(item: OpportunityListItemDTO, isPaid: boolean)`:
  - If `isPaid`, returns `item` unchanged.
  - If `!isPaid`: sets `officialApplicationUrl: null`, `officialSourceUrl: ""`, strips detailed `keyFacts` beyond top label/value teaser (or strips all `keyFacts`), and sets `isLockedPreview: true` flag.
- `redactOpportunityDetail(item: OpportunityDetailDTO, isPaid: boolean)`:
  - If `isPaid`, returns `item` unchanged.
  - If `!isPaid`: clears **in memory before RSC / JSON serialization**:
    - `officialApplicationUrl = null`, `officialSourceUrl = ""`
    - `description = null`
    - `eligibility = null`
    - `requiredDocuments = []`
    - `applicationProcedure = []`
    - `keyFacts = []`, `structuredTables = []`, `notices = []`
    - `linkedProviders = []`, `alnFunding = []`
    - Adds `isLockedPreview: true` + teaser metadata (`lockedCounts: { docsCount, stepsCount, rulesCount }`) so the UI can display truthful teaser counts (e.g. *"4 required documents & 5 application steps locked"*) without leaking a single requirement word!

### 2.2 Server-Side 1-Search Trial Enforcement (`src/lib/auth/search-gate.ts`)
Covers BOTH interactive `/api/*` endpoints AND Server-Component URL queries (`?q=...`) so changing the URL bar directly cannot bypass the limit:
- **User Model Addition (`src/models/User.ts`):** Add `usage.freeSearchesUsed: { type: Number, default: 0, min: 0 }` and `usage.lastFreeSearchAt: { type: Date, default: null }` + expose `freeSearchesUsed` on `AuthUserDTO`.
- **When a request triggers a search** (`q.trim().length > 0` or any comprehensive filter beyond default landing state):
  1. If `hasPaidAccess(user)` -> allow immediately (no limit).
  2. If signed-in **`free` user** -> inspect `user.usage.freeSearchesUsed`:
     - If `>= 1` -> throw `403 { ok: false, code: "SEARCH_TRIAL_USED", message: "Your 1 free trial search has been used. Choose a plan to unlock unlimited search across all 17 categories." }` (for SSR routes, strip filters cleanly to default landing preview and pass `searchBlockedReason: "SEARCH_TRIAL_USED"` so the Unlock Modal opens smoothly!).
     - If `0` -> atomically increment `usage.freeSearchesUsed` to `1` (`$inc`) and allow returning up to **5 redacted items**.
  3. If **unauthenticated Guest** -> check TWO server signals together:
     - Signed HMAC `HttpOnly` cookie (`fga_gst_srch`) AND MongoDB `RateLimitBucketModel` (`key: guest_trial_srch:<ipHash>`, `maxAttempts: 1`, `windowMs: 24 * 60 * 60 * 1000`).
     - If either indicates `>= 1` trial search already consumed -> block cleanly with `403 SEARCH_TRIAL_USED` (never allowing incognito cookie clearing alone on the same IP to bypass it!).
     - Note: Navigating `/finder`, `/local-help`, or `/categories/[slug]` with **no search query** shows the initial `5`-item preview without consuming the `1` trial search.

### 2.3 All Routes & Endpoints Protected Uniformly
Every public grant/directory query route and SSR page applies `enforceCatalogPreviewCap` (`5` items max) + `redactOpportunityListItem` + `search-gate`:
1. `GET /api/finder` and `src/app/finder/page.tsx`
2. `GET /api/local-help` and `src/app/local-help/page.tsx` (caps providers at `5` & hides direct `website`/`phone` behind lock for `guest`/`free`)
3. **All 17 Category Opportunity APIs** (`src/app/api/cat-01/opportunities/route.ts` through `src/app/api/cat-17/opportunities/route.ts`) & **All 17 Category Pages** (`src/app/categories/*/page.tsx`) + provider routes (`cat-01..17/providers`)
4. `src/app/opportunities/[slug]/page.tsx` (`redactOpportunityDetail`)
5. `src/app/alerts/page.tsx` & `GET /api/alerts/overview` (`5` deadline preview cap for unpaid/guests)
6. `plan-entitlements.ts`: Update `GUEST_ENTITLEMENTS` and `PLAN_CATALOG.free.entitlements` so `finderMaxPerPage: 5`, `finderMaxPages: 1`, `localHelpMaxPerPage: 5`, `localHelpMaxPages: 1`.

---

## 3. Clean Frontend Gating, Unlock Modal & Non-Technical Conversion UX

### 3.1 Reusable Lock & Teaser Modal (`src/components/auth/UpgradeUnlockModal.tsx`)
Triggered whenever an unpaid/guest user clicks:
- Any blurred card link (`Official Portal`, `Save`, `View Requirements`)
- Any blurred detail section on `/opportunities/[slug]`
- A locked `2nd+` search bar attempt or locked filter (`Grants Only`, `Government Only`, `All States`, pagination)
- Locked remaining-items banner (*"You're viewing 5 of 42 programs — 37 more available"*)

**Modal Content (Clean, Plain English, Zero Technical Jargon):**
- Clear headline: *"Unlock Full Grant Requirements & Direct Application Links"* (or *"You've Used Your 1 Free Search — Unlock Unlimited Search"* when triggered by search limit).
- Simple, scannable value bullets:
  - Full step-by-step eligibility rules & income cutoffs
  - Complete document checklists so your application isn't rejected
  - Direct verified `.gov` & local agency portal links
  - Unlimited search & smart filters across all 17 assistance areas
  - Save grants, track deadlines, and get email alerts before cutoffs
- Primary CTA:
  - If **Guest** -> `"Create Account & Choose a Plan"` (`/register?next=/pricing?welcome=1`) + secondary `"Already have an account? Sign In"` (`/login?next=/pricing`).
  - If **Signed-In `free`** -> `"Compare Plans & Unlock Access ($9/mo)"` (`/pricing?welcome=1`).

### 3.2 Shared Search Bar & Locked Card UX Across All 17 Categories & Discovery Hubs
- Create a shared wrapper/banner `src/components/auth/LockedSearchBarNotice.tsx`:
  - **First visit (`trialRemaining === 1`):** Renders the simple keyword search input labeled *"Try 1 free search (preview up to 5 results)"*, while comprehensive filter controls (advanced multi-facet filters, level, entity, grants-only toggles, pagination) are hidden or replaced by a compact `"Unlock Full Filters & Search 🔒"` button opening the modal.
  - **After `1` search (`trialRemaining === 0`):** Disables/replaces the search bar cleanly with a crisp locked bar (`"1 Free Search Used — Sign Up & Choose a Plan for Unlimited Search"` -> opens `UpgradeUnlockModal`).
- **On `OpportunityCard` (`isLockedPreview`):**
  - Masks/blurs external portal host chip (`Official Portal 🔒`) and keeps card CTA simple: clicking `"View Preview"` goes to `/opportunities/[slug]` (blurred requirements page) OR clicking `"Unlock Official Link"` opens the modal directly.
- **After the `5` visible cards:** Display a clean teaser footer (`GuestPreviewBanner` upgraded for both guest & `free`) showing:
  - *"Showing 5 sample programs — X more verified grants & aid programs are waiting in this category."*
  - Button to open modal / visit `/pricing`.

### 3.3 Opportunity Detail Page (`/opportunities/[slug]`) Visual Blur Layer
- Keeps Top Header (Title, Agency, Category, Status, Benefit range badge) sharp so visitors know they found the exact right program.
- Whenever `item.isLockedPreview === true`:
  - All gated sections (`Direct Official Portal`, `Overview Details`, `Eligibility & Income Rules`, `Required Documents Checklist (X docs)`, `Step-by-Step Application Guide (Y steps)`, `Key Facts & Income Tables`, `Local Service Offices`) are **never in HTML** — they render crisp **dummy blurred placeholder rows (`filter: blur(5px)`, `select-none`, synthetic filler lines)** inside an interactive clickable card with a clean lock overlay badge:
    - Shows real counts (`"Unlock 5 Required Documents, 4 Application Steps & Direct .gov Portal"`).
    - Clicking anywhere in a blurred section opens `UpgradeUnlockModal`.

---

## 4. Home Page Cleanup, `/register` Flow & Enhanced `/pricing` Page

### 4.1 De-congest Under-Hero Home Sections & Remove `#plans` from Home
1. **`src/components/home/HowItWorksSection.tsx`:**
   - Remove the entire `#plans` (`Planned Membership Tiers` / `PLANS` 3-card pricing grid) section from the bottom of Home.
   - Simplify the 4-step strip copy to short, non-technical 1-sentence descriptions.
   - Update CTA pill cleanly to `/pricing` (`"See Plans & Full Access"`).
2. **`src/components/home/CategoryExplorerSection.tsx`, `HouseholdAidLifecycleSection.tsx`, & `GovernanceTrustSection.tsx`:**
   - Lighten verbose paragraphs, long stat citations, and technical terms (like `"statutory cutoffs"`, `"OpenFEMA IA"`, `"Federal Register rules"`, `"DSIRE"`, `"MAGI/AMI"`) into concise, plain-English 1-line statements with lighter spacing and cleaner visual breathing room.

### 4.2 Post-Registration Redirect to Teaser `/pricing`
- Update `src/app/register/page.tsx` default `nextPath` from `"/account"` to `"/pricing?welcome=1"` (and adjust `RegisterForm.tsx` CTA copy cleanly so new users understand signup takes them straight to pick how they want to unlock full site access).

### 4.3 Enhanced, Non-Technical `/pricing` Page (`src/app/pricing/page.tsx` & `src/components/billing/PricingWorkspace.tsx`)
- Add a clean **Welcome / Feature Teaser Strip** when `?welcome=1` (e.g., *"Your account is ready! Choose a plan below to unlock full eligibility requirements, official .gov portals, unlimited search across all 17 categories, and your personal grant tracker."*).
- Rewrite feature cards & comparison matrix in **plain, everyday language** (no engineering terms like `"presets"`, `"Track B"`, `"ICS feed"`, `"snapshots"` — instead: *"Direct Official Agency Portals"*, *"Full Step-by-Step Eligibility & Doc Checklists"*, *"Unlimited Search Across All 17 Categories"*, *"Deadline Email & Calendar Alerts"*, *"Printable PDF Readiness Packets"*, *"Custom Grant Research Requests"*).
- Add a clean **"What You Unlock Immediately"** 4-card visual highlight grid + **Plain-English FAQ** (no hidden fees, apply direct on `.gov`, cancel anytime) so choosing a plan feels effortless and trustworthy.

---

## 5. Phased Execution Order

1. **Step 1 — Security Foundations & Redaction Engine:**
   Update `User.ts`, `auth.ts`, `plan-entitlements.ts`, and create `content-access.ts` & `search-gate.ts` (`5`-item limit, field redaction, and `1` trial search limit).
2. **Step 2 — Backend API & Page Route Enforcement Across All 17 Categories + Hubs:**
   Wire `content-access.ts` & `search-gate.ts` into `/api/finder`, `/finder`, `/api/local-help`, `/local-help`, `/alerts`, `/opportunities/[slug]`, and all 17 `/categories/*` + `/api/cat-01..17/{opportunities,providers}` routes cleanly via shared helpers (zero duplicated code across 17 files).
3. **Step 3 — Unlock Modal, Blurred Detail Sections & Search Trial UI:**
   Build `UpgradeUnlockModal`, `LockedBlurSection`, update `OpportunityCard`, `/opportunities/[slug]`, `FinderWorkspace`, `LocalHelpDirectory`, `AlertsWorkspace`, and all 17 `CatXXProgrammesBrowser` search/pagination layers cleanly.
4. **Step 4 — Home Lightening, `/register` Redirect & Enhanced `/pricing`:**
   Remove `#plans` from `HowItWorksSection.tsx`, lighten copy under Hero across Home components, route `/register` -> `/pricing?welcome=1`, and upgrade `PricingWorkspace.tsx` + `/pricing`.
5. **Step 5 — Security & End-to-End Verification:**
   Run `npx tsc --noEmit`, `npm run lint`, and live HTTP/cURL/DOM assertions verifying that unauthenticated guests & `free` users **never** receive >5 rows, **never** receive `requiredDocuments`/`eligibility`/`officialApplicationUrl` in raw HTML or JSON, and are cleanly blocked with `403` on their 2nd search, while paid users see 100% of everything.


---

## 7. Agreed Next Enhancements (Noted — Pending Implementation)

### A. 5-Second Once-Per-Session Auto-Modal
- **Trigger Timing & Frequency:** Automatically open `UpgradeUnlockModal` once per browser session after **5 seconds** of browsing (`sessionStorage` key `fga_auto_modal_seen = "1"`), so once dismissed it does not reappear until a new browser session.
- **Global Auth Sync:** Have `AccessGateProvider` read `/api/auth/me` on mount (and listen to `fga-auth-changed`) so static pages like Home (`/`) and `/calculators` know whether the visitor is truly a guest, `free`, or paid user—never auto-showing to paid plans.
- **Route Exclusions:** Suppress the auto-timer on `/login`, `/register`, `/pricing`, `/forgot-password`, `/reset-password`, `/verify-email`, and `/dashboard/billing`.
- **Guest vs. Free User Copy & Selling Points:**
  - Guests see a **Sign Up** call to action (`/register?next=/pricing?welcome=1`), which redirects automatically to `/pricing?welcome=1`.
  - Signed-in `free` users see an **Upgrade** call to action (`/pricing?welcome=1`).
  - Keep strictly high-interest selling points in the modal: direct official apply links, all grants across 17 categories, clear income & eligibility rules, required document checklists, unlimited search & state filters, Personal Grant Pipeline & PDF briefs, deadline email alerts & calendar sync, and missing-grant research requests (plus calculators & local help offices note).

### B. Optional Auth & Conversion Flow Refinements
1. **Paid-User Smart Redirect After Login:**
   - When an existing **paid** user clicks *"Sign in"* inside the unlock modal (`/login?next=/pricing?welcome=1`), inspect their active plan tier on login and route paid users back to their original page (`returnTo`) or `/dashboard` instead of `/pricing?welcome=1`, while keeping `/pricing?welcome=1` for unpaid `free` accounts.
2. **Preserve `returnTo` Back to the Exact Grant/Category:**
   - When the modal is triggered from a specific locked listing (e.g., `/opportunities/[slug]` or `/categories/[slug]`), pass `returnTo` through `/register` and `/pricing` so right after plan activation/checkout the user is returned directly to that unlocked program page (or offered a prominent *"Back to Your Grant"* action).
