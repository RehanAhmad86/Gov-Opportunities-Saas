# FindGovAid — SaaS Authentication, Plans, Preferences, Pipeline & Retention Implementation Guide

> **Scope:** Complete architectural blueprint for turning FindGovAid into a full multi-tier SaaS platform with first-party manual authentication, payment-ready subscription entitlements, preference-driven email alerts, custom missing-grant sourcing requests, application pipeline tracking, PDF exports, high-retention civic tools, and strict security controls.  
> **Non-Negotiable Platform Boundaries:**
> - **Zero Third-Party Auth Providers:** First-party manual signup/signin (`name`, `email` and/or normalized `phone`, `password`) only—no Google OAuth, no Firebase Auth.
> - **All 17 Discovery Categories Remain Open:** Matching [HowItWorksSection.tsx](../../src/components/home/HowItWorksSection.tsx) (`#plans`), core discovery remains accessible while accounts & paid plans unlock personalization, quotas, pipelines, alerts, custom sourcing, and exports.
> - **Zero Consultancy / Fee-Filing Claims:** Platform provides discovery, organization, calculators, checklists, custom research, and direct official `.gov` / accredited local partner portals—never collects filing fees or acts as an accredited claims broker.
> - **Modular Code Layout:** Follows [folder-structure.md](../architecture/folder-structure.md) (thin pages/routes, service-layer business logic, Zod validation, safe DTO serialization).

---

## 1. End-to-End Capability Map

| Domain | What It Delivers | Who Gets Access |
|---|---|---|
| **1. First-Party Auth & Sessions** | Manual registration (`name`, `email`, optional/login-capable `phone`, `password`), email/phone login, revocable DB sessions, password reset, email verification | Everyone (`guest` → `member` / `admin`) |
| **2. Guest vs. Member & Billing-Ready Plans** | Strict server-enforced feature matrix & quotas across `guest`, `free`, `basic` (`$9/mo`), `professional` (`$29/mo`), `premium` (`$49/mo`) + Stripe/Paddle-ready `BillingAdapter` | All users (enforced on server) |
| **3. Saved Aid Preferences & Email Alerts** | Saved categories (`01`–`17`), state/county/ZIP, audience profile, grant-only preference, automated email alerts on new matches, approaching deadlines, & policy shifts | `free` (limited digest) → `premium` (real-time + custom) |
| **4. "Request Missing Grant / Aid" Concierge** | Guided intake when users cannot find needed support; admin/research triage workflow emailing 2–5 verified candidate options back (with optional catalog ingestion) | `basic` (limited) → `premium` (priority monthly quota) |
| **5. Application Pipeline & PDF Exports** | Kanban/table tracker across application stages, checklist completion, notes, plus server-generated PDF exports (Pipeline Report, Program Brief, Side-by-Side Compare) | `basic` (starter) → `professional` / `premium` |
| **6. Retention & Readiness Services** | Benefit Stacking & "Cliff Effect" Guide, Denial & Appeal-Window Navigator, Document Freshness & Track B `SAM.gov` Readiness Tracker (Zero Raw PII), Saved Calculator History, Renewal Churn Guard & `.ics` Feed | Tiered by plan |
| **7. Zero-Trust Security & RBAC** | `Argon2id`/`scrypt` hashing, HTTP-only sessions, IDOR query scoping, mass-assignment allowlists, rate limiting, CSRF origin checks, audit logs | System-wide baseline |

---

## 2. Access Tiers, Guest Limits & Billing-Ready Plan Matrix

All plan names and baseline pricing align with `#plans` in [HowItWorksSection.tsx](../../src/components/home/HowItWorksSection.tsx):

| Capability / Quota | `guest` (Unauthenticated) | `free` (Signed Up, No Plan) | `basic` (`$9/mo`) | `professional` (`$29/mo`) | `premium` (`$49/mo`) |
|---|---|---|---|---|---|
| **Browse 17 Categories & `/use-cases`** | Full browse + capped preview per query (`limit <= 6` / sample page preview) | Full catalog browse | Full catalog browse | Full catalog browse | Full catalog browse |
| **`/finder` Cross-Category Filters** | Basic state + goal preview (teaser prompt on deep pagination/export) | Full search (`limit` standard) | Full search + saved filter presets (`3`) | Full search + saved presets (`15`) + smart profile autofill | Unlimited presets + cross-category matching |
| **`/calculators` Screeners** | Run live calculations without saving | Run + save up to `2` snapshots | Save up to `10` snapshots | Save `50` snapshots + rule-update alerts | Unlimited snapshots + household members |
| **Saved Opportunities & Pipeline Tracker** | Disabled (`0` — prompts sign up) | Up to `3` saved items (read-only stage starter) | Up to `15` pipeline items across all stages | Up to `100` pipeline items + document checklists | **Unlimited** pipeline items + team collaboration |
| **Side-by-Side Comparison** | View up to `2` teaser | Up to `2` grants | Up to `3` grants | Up to `4` grants + gap tips | Up to `6` grants + deep source links |
| **PDF Exports** | Disabled | Disabled | `3` Single-Grant Brief PDFs / mo | Unlimited Single Briefs + `20` Compare & Pipeline PDFs / mo | **Unlimited** all PDF templates + custom org header |
| **Preferences & Email Alerts** | Disabled | `1` category, monthly digest only | Up to `5` categories, weekly deadline & new-grant digest | All categories, daily alerts + `14d/7d/3d` deadline warnings | **Priority real-time alerts** + Federal Register policy pings |
| **Missing-Grant Custom Sourcing Requests** | Disabled (generic Contact correction form only) | `0` (upgrade prompt) | `1` custom sourcing request / mo | `4` requests / mo (48–72h SLA target) | `12` priority requests / mo |
| **`.ics` Calendar Feed & Renewal Guard** | Disabled | Disabled | Manual `.ics` download per grant | Live `.ics` sync URL + `3` renewal trackers | Unlimited renewal trackers + SAM UEI alerts |
| **Benefit Stacking & "Cliff Effect" Guide** | Disabled | Disabled | Basic grant-vs-loan & stacking notes | Full stack planner + income-cliff warnings (linked to saved calculator snapshots) | Full cross-category stacking + rule-shift impact checks |
| **Denial Troubleshooting & Appeal Navigator** | Disabled | Disabled | State appeal windows + free LSC Legal Aid / CVSO lookup (`archived` pipeline items) | Full appeal checklist + `/local-help` LSC & VSO direct routing | Priority appeal tracking + missing-grant alternative match prompt |
| **Document Freshness & Track B Readiness (`Zero Raw PII`)** | Disabled | Disabled | Household doc freshness checklist & expiry alerts (`30d` paystub, lease, ID ready) | Full household + education (`FSA ID`) freshness alerts | + **Track B Org Console** (`SAM.gov` 12-char UEI expiry countdown, `EBiz POC / AOR`, `Grants.gov` filename validator) |

### Payment-Gateway-Ready Architecture (Pre-Stripe/Checkout Integration)

So connecting Stripe, Paddle, or LemonSqueezy later requires only swapping/implementing one adapter module with minimal code changes:

1. **Single Source of Truth Config (`src/config/billing/plan-entitlements.ts`):**
   - Exports `PLAN_CATALOG` and `getPlanEntitlements(planTier)` mapping `"free" | "basic" | "professional" | "premium"` strictly to exact numeric quotas and boolean feature flags.
   - UI pricing badges, checkout summaries, backend quota checks, and dashboard meters all read from this single file.
2. **Database Separation (`User` vs. `Subscription`):**
   - `User` stores a cached snapshot (`planTier`, `subscriptionStatus`, `currentPeriodEnd`) for fast session lookups.
   - `Subscription` collection stores authoritative billing state: `userId`, `provider` (`"manual" | "stripe" | "paddle"`), `externalCustomerId`, `externalSubscriptionId`, `planTier`, `billingInterval` (`"monthly" | "annual"`), `status` (`"active" | "trialing" | "past_due" | "canceled" | "expired"`), `currentPeriodStart`, `currentPeriodEnd`, `cancelAtPeriodEnd`, and `gracePeriodEndsAt`.
   - `BillingEvent` collection stores idempotent webhook logs (`providerEventId` unique index) so replayed gateway webhooks never double-apply state.
3. **Gateway Adapter Interface (`src/services/billing/billing-provider.ts`):**
   - Defines `createCheckoutSession(user, planTier, interval)`, `createPortalSession(user)`, and `verifyAndParseWebhook(rawBody, signature)`.
   - Until a live payment gateway is enabled, run a clean `ManualBillingAdapter` that allows:
     - Clean "Choose Plan / Activate Trial" or "Simulate Checkout" flow in dev/staging behind `ENABLE_MANUAL_PLAN_ACTIVATION=true` (disabled automatically in strict prod unless intentionally configured).
     - Secure Admin plan-assignment endpoint (`POST /api/admin/subscriptions/assign`) for manual invoicing/comps.
4. **Non-Destructive Downgrade Policy:**
   - If a user downgrades or cancels (say from `50` saved grants to `free` cap of `3`), **never delete their existing pipeline items or calculator snapshots**. Keep existing records visible/exportable if allowed or read-only, while blocking creation of *new* items above the current plan quota until usage drops below the cap or they re-subscribe.

---

## 3. Manual Authentication & Session Design (Zero OAuth / Zero Firebase)

### 3.1 User Registration & Identity Rules
- **Collected Fields (`POST /api/auth/register`):**
  - `fullName` (`2–80` chars, trimmed, control chars stripped)
  - `email` (optional ONLY if `phone` is supplied, though **recommended primary identifier**; normalized lowercase + RFC format validated via Zod)
  - `phone` (optional ONLY if `email` is supplied; normalized cleanly to E.164 e.g. `+1XXXXXXXXXX` via strict parser)
  - `password` (`10–128` chars minimum recommended; must contain mixed character classes cleanly, checked against a top common-password denylist)
  - `acceptedTermsAt` timestamp (explicit acknowledgment that FindGovAid provides discovery & estimates, not official agency guarantees)
  - *Note on Recovery & Notifications:* If a user registers with `phone` only, UI prompts clearly that adding a verified email is required to receive grant alert digests, PDF email attachments, and custom sourcing responses.
- **Unique Sparse Indexes on `users` Collection:**
  - `email`: `{ unique: true, sparse: true }` (stored normalized lowercase)
  - `phoneE164`: `{ unique: true, sparse: true }` (stored normalized E.164)
  - Ensure **no enumeration leak**: on registration collision, either send an existing-account notice email or return a safe generic response without leaking which field matched unless needed with CAPTCHA/rate-limit protection; on login failure, always return `"Invalid credentials"` whether identifier or password was wrong.

### 3.2 Login, Password Hashing & Session Lifecycle
- **Login (`POST /api/auth/login`):**
  - Accepts `{ identifier, password, rememberMe }`, where `identifier` is detected cleanly as either normalized email (contains `@`) or normalized E.164 phone.
  - Constant-time password check using Node's `crypto.scrypt` (`N=16384, r=8, p=1`) or `argon2` (`Argon2id`) with `crypto.timingSafeEqual`.
- **Database-Backed Opaque Sessions (`UserSession` Model):**
  - Generate `32` cryptographically random bytes (`crypto.randomBytes(32).toString("base64url")`) for the cookie value (`fga_session`).
  - Store **only `SHA-256(token)`** in MongoDB (`sessionTokenHash`)—so even a DB read leak cannot forge live session cookies!
  - Store `userId`, `expiresAt` (`7` days default, `30` days with `rememberMe`), `lastActiveAt`, `ipHash` (HMAC of IP, not raw PII if unneeded), `userAgentSummary`, and `revokedAt`.
  - Cookie attributes: `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` (`process.env.NODE_ENV === "production"`).
- **Mandatory Session Management Endpoints:**
  - `POST /api/auth/logout` — revokes current session row & clears cookie.
  - `POST /api/auth/logout-all` — revokes all active sessions for `session.user.id` (also called automatically upon password reset/change!).
  - `GET /api/auth/me` — returns sanitized `UserSessionDTO` (id, fullName, masked phone/email verification states, role, active `planTier`, `entitlements` summary—NEVER `passwordHash` or token hashes).
- **Email Verification & Password Reset (`VerificationToken` Collection):**
  - Uses short-lived single-use random tokens stored as `SHA-256(rawToken)` with strict `expiresAt` (`15m` for password reset, `24h` for email verification) and `consumedAt` lock so tokens can never be replayed.

---

## 4. User Preferences & Proactive Email Alert Engine

### 4.1 Preference Profile (`UserPreference` Model)
Users manage preferences cleanly inside `/dashboard/preferences` (`GET / PUT /api/preferences`):
- **Geographic Target:** `primaryState` (2-letter US code / DC), `additionalStates` (for multi-state businesses/relocators), `county`, `zip`, `includeNationalFederal` (boolean).
- **Topic & Category Subscriptions:** Array of `categoryCodes` (`"01"`..`"17"`, capped by plan tier).
- **Audience & Entity Profile:** `entityTypes` (`individual | household | business | nonprofit | student | senior | veteran`), `grantsOnly` (boolean — exclude repayable SBA/student loans), `govOnly` (boolean — restrict strictly to government sources).
- **Alert Cadence & Triggers:**
  - `emailEnabled` (boolean)
  - `digestFrequency` (`"realtime" | "daily" | "weekly" | "monthly" | "paused"`)
  - `notifyNewMatchingGrants` (boolean)
  - `notifyDeadlineDaysBefore` (`number[]`, e.g. `[14, 3]`)
  - `notifyPolicyChanges` (boolean — Federal Register alerts in subscribed categories)
  - `unsubscribeToken` (HMAC or random URL-safe secret for one-click unsubscribe without forcing login!)

### 4.2 Matching & Email Delivery Architecture (`src/services/notifications/`)
1. **Clean Mailer Interface (`EmailProvider`):**
   - Interface supporting `Resend`, `Postmark`, `Amazon SES`, or `Nodemailer (SMTP)` cleanly via environment config (`RESEND_API_KEY` / `EMAIL_FROM`).
   - Log-only `ConsoleDevEmailAdapter` for local development if API keys aren't configured.
2. **Matching Pipeline & Deduplication (`NotificationLog`):**
   - Runs via scheduled cron endpoint (`POST /api/internal/cron/send-alerts`, authenticated with `CRON_SECRET` timing-safe check) or post-ingestion hook after `sync:cat01`..`sync:cat17`.
   - **Matching Query:** Filters `UserPreference` (`emailEnabled: true`, matching `planTier` cadence) against:
     - Newly added/updated `Opportunity` documents since user's `lastDigestSentAt` where `primaryCategory` and `geography.states` (`state` or `"ALL"`) match, respecting `grantsOnly` and `govOnly`.
     - Upcoming `dates.closeDate` on **user's saved `PipelineItem`s** AND **preference-matched opportunities** within `[14d, 3d]` windows.
     - Newly ingested `PolicyChangeAlert` docs matching followed categories.
   - **Zero-Spam Idempotency Key:** Unique compound index `{ userId, triggerType, resourceId, dedupeBucket }` on `NotificationLog` guarantees even retries or overlapping cron runs never email the same deadline alert twice.
   - Every email includes: direct official `.gov` / FindGovAid link, exact closing date, `"Official links only — FindGovAid never charges filing fees"`, and RFC 8058 one-click unsubscribe URL.

---

## 5. "Request Missing Grant / Custom Aid" Concierge Workflow

When a user searches `/finder` or a category page and doesn't see funding fitting their exact county, niche need, or organization type, they shouldn't hit a dead end—nor should we conflate general bug reports in [ContactSection.tsx](../../src/components/home/ContactSection.tsx) with structured member sourcing.

### 5.1 Two Separate Intake Flows
1. **Public Data Correction Form ([ContactSection.tsx](../../src/components/home/ContactSection.tsx) → `POST /api/contact/feedback`):**
   - Public/guest-friendly for reporting broken `.gov` links, stale deadlines, or general site questions. Persist cleanly to `PublicFeedback` collection with rate-limiting + honeypot/anti-spam.
2. **Member Custom Aid / Missing-Grant Sourcing Request (`MissingGrantRequest` Model → `/dashboard/requests`):**
   - Requires authenticated user on an eligible plan (`basic`+ quota enforced server-side).
   - **Structured Fields:**
     - `title` ("Emergency boiler replacement program in Allegheny County" / "Rural daycare startup grant")
     - `applicantProfile` (`individual_family`, `senior`, `veteran_disability`, `student`, `small_business`, `nonprofit_501c3`, `agriculture`)
     - `state` (required), `countyOrCity`, `zip`
     - `categoryHints` (`"01"`..`"17"`)
     - `needSummary` (`50–1500` chars) & optional `targetAmountUsd` / `deadlineNeededBy`
     - `grantsOnlyRequired` (boolean)
   - **Workflow States & SLA:**
     - `submitted` → `in_review` → `options_sent` → `added_to_catalog` / `closed_no_match`
   - **Staff Fulfillment Flow (`/admin/requests`):**
     - Internal `admin`/`moderator` dashboard views open requests prioritized by plan tier (`premium` first).
     - Staff attaches `curatedOptions` (`2–5` structured recommendations: program title, administering agency, official verified `.gov`/nonprofit URL validated with `isSafeHttpUrl`, estimated benefit, key eligibility rule, deadline).
     - Submitting `"Send Options to User"` atomically marks status `options_sent`, triggers an email containing the curated options + direct links, allows the user to one-click **"Import to My Pipeline"** inside `/dashboard/requests/[id]`, and optionally promotes vetted programs directly into the shared `Opportunity` MongoDB collection so every future user benefits!

---

## 6. Application Pipeline Tracker & Server-Side PDF Exports

### 6.1 Personal Application Pipeline (`PipelineItem` Model)
Turns FindGovAid from a one-time search tool into the user's daily workspace (`/dashboard/pipeline`):
- **Core Pipeline Stages (Enum):**
  1. `shortlisted` ("Shortlisted / Reviewing")
  2. `checking_eligibility` ("Checking Rules & Calculators")
  3. `gathering_docs` ("Gathering Documents")
  4. `in_progress` ("Drafting / Workspace Open")
  5. `submitted` ("Submitted to Agency")
  6. `waitlisted` ("Waitlisted / Pending Review")
  7. `awarded` ("Approved / Awarded")
  8. `archived` ("Declined / Not Eligible / Closed")
- **Per-Item Schema Fields:**
  - `userId` (indexed, required for IDOR isolation)
  - `opportunityId` (optional ref if imported from catalog) OR `customProgramSnapshot` (for imported concierge options/external state grants!)
  - `title`, `agencyName`, `primaryCategory`, `officialUrl`, `isLoanNotGrant`, `estimatedAwardUsd`, `customDeadlineAt`
  - `stage` (above enum) + `priority` (`"high" | "medium" | "low"`)
  - `checklistItems`: Array of `{ id, label, completed, required }` — **auto-populated** from `Opportunity.requirements` & Track B `SAM.gov` UEI / `AOR` steps when saved!
  - `portalSubmissionRef`: user's own confirmation/tracking number (never sensitive SSNs/passwords—warn explicitly in UI: *"Do not enter SSNs, bank numbers, or portal passwords here"*)
  - `notes`: private Markdown/plain notes
  - `stageHistory`: append-only `{ fromStage, toStage, changedAt }` audit trail
  - `actualAwardUsd`: tracked total secured (shows "Total Est. Active Aid Applied / Awarded" KPI widget in dashboard!)
  - **Integrated Appeal Escalation:** Moving a card to `archived` ("Declined / Not Eligible / Closed") opens an inline **Denial Troubleshooting & Appeal-Window Navigator** banner showing standard reconsideration windows and free Legal Aid / accredited VSO offices nearby.

### 6.2 Verified PDF Export Suite (`src/services/exports/pdf-generator.service.ts`)
Use deterministic **server-side PDF generation** (e.g., `pdfkit` — pure Node.js, fast, zero Chromium/Playwright overhead in serverless/containers, full control over headers/footers, page breaks, and typography):
- **Enforce Server Entitlement & Monthly Quota** before streaming `Content-Type: application/pdf` with `Content-Disposition: attachment; filename="..."` (sanitized filename!).
- **Three Export Templates:**
  1. **Application Pipeline Status Report (`/api/exports/pdf/pipeline`):**
     - Filters (`stages`, `categories`, `includeNotes`).
     - Renders summary KPIs (Active Items, Submitted Count, Awarded Value, Nearest Deadlines), stage-grouped table with agency names, deadlines, checklist completion (`4/6 docs ready`), and clickable official URLs.
  2. **Single-Grant Readiness & Checklist Packet (`/api/exports/pdf/opportunity/[pipelineIdOrSlug]`):**
     - Printable 1–2 page dossier: official agency portal, eligibility summary, benefit range, loan-vs-grant notice, checkbox document prep list (`[ ] Photo ID`, `[ ] Form 1040 MAGI`, `[ ] SAM.gov UEI`), and space for confirmation reference numbers.
  3. **Side-by-Side Comparison Sheet (`/api/exports/pdf/compare`):**
     - Landscape matrix comparing `2–4` shortlisted opportunities across Agency, Government Level, Aid Type (Grant vs. Loan), Award Range, Close Date, Income/Residency Rules, and Official URL.
- **Footer Disclaimer on Every Generated Page:** *"Generated by FindGovAid on YYYY-MM-DD for personal planning. Verify final deadlines and submit directly on the official .gov portal."*

---

## 7. High-Retention & Readiness Services (Keeping Users Subscribed)

A grant search tool alone suffers high churn after a user finds 2 programs. These targeted services solve ongoing eligibility, appeal, and compliance pain without storing sensitive raw PII:

1. **Benefit Stacking & "Cliff Effect" Guide (`Professional` / `Premium`):**
   - Cross-references the user's saved `/calculators` snapshot + state rules to highlight **safe benefit stacks** (e.g., `SNAP + LIHEAP + Lifeline + EITC`, `Pell + State Promise + WIOA`, or `SSI + ABLE <46 + QMB Medicare Savings`).
   - Flags non-countable resource protections (e.g., EITC/CTC federal exclusion rules) alongside **income-cliff phase-out warnings** and clear **loan vs. grant** badges so households don't unknowingly trigger reductions.
2. **Denial Troubleshooting & Appeal-Window Navigator (`Basic`+):**
   - Triggered automatically when a pipeline item is moved to `archived` (`Declined / Not Eligible`) or via `/dashboard/pipeline`.
   - Surfaces standard agency appeal/reconsideration windows (`SNAP`, `Medicaid`, `SSDI`, `UI`, `FEMA IHP`) and routes directly to free **Legal Services Corporation (LSC)** offices, **CAP agencies**, and **accredited County VSOs** via `/local-help` (including explicit anti-scam warnings).
3. **Document Freshness & Track B Compliance Tracker — Zero Raw PII (`Basic` → `Premium`):**
   - Stores **only readiness statuses & expiration metadata**—never collects raw SSNs, tax PDFs, or bank statements, eliminating sensitive PII/breach liability.
   - **Households (`Basic`+):** Tracks document freshness (`30-day` paystub currency, lease/utility shutoff notice, FAFSA `FSA ID`, `DD-214`) with advance expiry alerts so agencies don't reject stale proof.
   - **Organizations & Startups (`Premium`):** Interactive **Track B Federal Readiness Console** synced with [use-case-playbooks.ts](../../src/config/use-cases/use-case-playbooks.ts) (`EIN` ready → `SAM.gov` 12-char UEI annual expiry countdown → `Login.gov` → `EBiz POC / AOR` confirmation) plus an instant **`Grants.gov` Attachment Filename Validator** (`<50` chars, standard `A–Z/0–9/-/_`, zero spaces/duplicates).
4. **Saved Calculator Snapshot History & Rule-Shift Alerts (`SavedCalculation` Model):**
   - Adds a **"Save Result to Profile"** button on every tool in `/calculators` (2026 FPL%, IRS EITC, Senior COLA/IRMAA/`$6,000` OBBBA deduction, Disability `ABLE <46`/SGA/VA GIDS, Pell/SAI, NREL utility rates, OpenFEMA IA).
   - Stores non-sensitive calculation inputs/outputs cleanly under `userId` and flags when annual HHS/IRS/SSA rules update so users see immediately if their eligibility tier shifted.
5. **Benefit Renewal & Recertification Churn Guard (`RenewalTracker` Model):**
   - Helps households track 6- and 12-month recertification dates (`SNAP`, `Medicaid`, `WIC`, `LIHEAP`, `Section 8`) and organizations track annual `SAM.gov` UEI renewals with automatic `30d`, `14d`, and `3d` reminders.
6. **Private Tokenized `.ics` Calendar Subscription (`/api/calendar/[token].ics`):**
   - Generates a live RFC 5545 iCalendar feed combining upcoming `PipelineItem` deadlines and `RenewalTracker` dates so dates sync cleanly into Google Calendar / Apple Calendar / Outlook (`feedToken` revocable/rotatable at any time).
---

## 8. Strict Security, Privacy & Authorization Architecture

**Core Principle:** *Zero trust in client state. Every protected route, Server Action, API handler, and database query independently authenticates the caller, checks role + plan entitlement, scopes every query to `userId`, and logs sensitive mutations.*

### 8.1 Security Checklist (Mandatory for Implementation)

1. **Password & Token Cryptography:**
   - Hash passwords with `Argon2id` (`memoryCost >= 19456`, `timeCost >= 2`, `parallelism: 1`) or Node `crypto.scrypt` (`N=16384`, random 16-byte salt). Store only hashes.
   - Hash session cookies, email-verification tokens, password-reset tokens, and `.ics` feed tokens via `SHA-256` before storing in MongoDB. Compare secrets strictly with `crypto.timingSafeEqual`.
2. **Cookie, Session & CSRF Defense:**
   - Session cookie: `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` in production.
   - Validate `Origin` / `Host` headers on all state-changing `POST`/`PUT`/`PATCH`/`DELETE` API routes (reject cross-site form/AJAX mutations cleanly).
   - Bind rotation: issue a fresh session token on login, password change, and privilege escalation; invalidate all old sessions when password resets.
3. **Strict IDOR (Insecure Direct Object Reference) Prevention:**
   - **Rule:** Never look up `PipelineItem.findById(id)`, `UserPreference.findById(id)`, `MissingGrantRequest.findById(id)`, or `SavedCalculation.findById(id)` without scoping!
   - Always query `{ _id: parsedObjectId, userId: session.user.id }` and reject invalid `ObjectId` syntax upfront with `400`.
4. **Privilege Escalation & Mass-Assignment Protection:**
   - User profile `PATCH /api/account/profile` MUST use a strict Zod allowlist (`{ fullName, primaryState, ... }`) and explicitly build the MongoDB `$set` object field-by-field.
   - **Forbidden from user payloads:** `role`, `planTier`, `subscriptionStatus`, `emailVerified`, `phoneVerified`, `quotaOverrides`, `passwordHash`, `curatedOptions`.
   - Separate admin guard `requireAdminSession()` checks BOTH valid session AND `user.role === "admin"` AND fresh DB lookup (`status === "active"`). Never reuse `INGESTION_ADMIN_SECRET` in browser bundles.
5. **Authorization Enforcement Inside Data/Service Layer (Not Just Proxy/UI):**
   - UI hiding ("Lock" badges) and Next.js proxy/layout checks are UX helpers only—**not security**.
   - Every service entry point accepting a user action checks `assertEntitlement(user, featureKey, currentUsage)` before writing or exporting.
6. **Abuse, Brute-Force & Spam Rate Limiting:**
   - Enforce per-IP + per-identifier sliding-window rate limits (MongoDB TTL counter or Redis/Upstash):
     - `POST /api/auth/login`: `5` attempts / `15m` per `(ip + identifier)`, exponential backoff + `15m` cooldown after `10` failures.
     - `POST /api/auth/register` & `forgot-password`: `5` / hour per IP.
     - `POST /api/requests/missing-grant`: `5` / hour per user + plan monthly quota cap.
     - `GET /api/exports/pdf/*`: `20` / hour per user (prevents PDF CPU exhaustion).
7. **Injection, XSS & Sensitive Data Minimization:**
   - Validate every request body/query via Zod (reject unexpected keys with `.strict()`).
   - Escape regex user inputs cleanly (consistent with existing `discovery-hub.service.ts`), validate all URLs through `isSafeHttpUrl` (already in [display.ts](../../src/lib/formatting/display.ts)) to prevent `javascript:` URLs in PDFs or custom grant options.
   - **Explicit PII Caution:** Never collect SSNs, tax returns, bank routing numbers, or external `.gov` login passwords. Add clear UI banners and input sanitization stripping control characters before rendering inside PDFs or HTML emails.
8. **Immutable Security Audit Trail (`SecurityAuditLog` Model):**
   - TTL-retained (`180–365` days) audit records for: `LOGIN_SUCCESS`, `LOGIN_FAILED`, `PASSWORD_RESET`, `PLAN_CHANGED`, `ADMIN_CONCIERGE_FULFILLED`, `ACCOUNT_SUSPENDED`, `SESSION_REVOKED_ALL`.

---

## 9. Target MongoDB Models, File Structure & API Surface

### 9.1 New MongoDB Models (`src/models/`)

| Model File | Collection | Key Fields & Indexes |
|---|---|---|
| `src/models/User.ts` | `users` | `fullName`, `email` (unique sparse), `phoneE164` (unique sparse), `passwordHash`, `emailVerifiedAt`, `phoneVerifiedAt`, `role` (`"member" \| "admin"`), `accountStatus` (`"active" \| "suspended"`), `planSnapshot` (`planTier`, `status`, `currentPeriodEnd`), `failedLoginCount`, `lockedUntil` |
| `src/models/UserSession.ts` | `user_sessions` | `userId` (idx), `tokenHash` (unique), `expiresAt` (TTL index), `revokedAt`, `userAgentSummary`, `ipHash`, `lastActiveAt` |
| `src/models/VerificationToken.ts` | `verification_tokens` | `userId` (idx), `purpose` (`"email_verify" \| "password_reset"`), `tokenHash` (unique), `expiresAt` (TTL index), `consumedAt` |
| `src/models/Subscription.ts` | `subscriptions` | `userId` (unique/idx), `provider` (`"manual" \| "stripe" \| "paddle"`), `externalCustomerId`, `externalSubscriptionId`, `planTier`, `billingInterval`, `status`, `currentPeriodStart`, `currentPeriodEnd`, `cancelAtPeriodEnd` |
| `src/models/BillingEvent.ts` | `billing_events` | `provider`, `providerEventId` (unique), `eventType`, `processedAt`, `payloadSummary` |
| `src/models/UserPreference.ts` | `user_preferences` | `userId` (unique), `primaryState`, `county`, `zip`, `categoryCodes[]`, `entityTypes[]`, `grantsOnly`, `govOnly`, `emailEnabled`, `digestFrequency`, `notifyDeadlineDaysBefore[]`, `notifyPolicyChanges`, `unsubscribeTokenHash`, `lastDigestSentAt` |
| `src/models/PipelineItem.ts` | `pipeline_items` | `{ userId, stage }` (idx), `{ userId, opportunityId }` (unique sparse), `title`, `agencyName`, `primaryCategory`, `officialUrl`, `isLoanNotGrant`, `estimatedAwardUsd`, `actualAwardUsd`, `customDeadlineAt`, `checklistItems[]`, `notes`, `stageHistory[]` |
| `src/models/DocumentReadiness.ts` | `document_readiness` | `{ userId, track }` (idx), `itemKey`, `label`, `track` (`"household" \| "track_b_org"`), `status` (`"missing" \| "ready" \| "expiring"`), `freshUntilDate`, `reminderDaysBefore` (zero raw files/PII) |
| `src/models/SavedCalculation.ts` | `saved_calculations` | `{ userId, toolId, createdAt }` (idx), `inputsSummary`, `headlineResult`, `ruleYear` |
| `src/models/MissingGrantRequest.ts` | `missing_grant_requests` | `{ userId, createdAt }` (idx), `{ status, priorityTier }` (idx), `title`, `applicantProfile`, `state`, `countyOrCity`, `zip`, `needSummary`, `grantsOnlyRequired`, `status`, `curatedOptions[]`, `reviewedByAdminId`, `sentAt` |
| `src/models/RenewalTracker.ts` | `renewal_trackers` | `{ userId, nextRenewalDate }` (idx), `programTitle`, `renewalCycleMonths`, `officialPortalUrl`, `isSamUei`, `notes` |
| `src/models/NotificationLog.ts` | `notification_logs` | `{ userId, triggerType, resourceId, dedupeBucket }` (unique), `channel`, `status`, `sentAt` |
| `src/models/PublicFeedback.ts` | `public_feedback` | `name`, `email`, `topic`, `stateCode`, `message`, `status`, `createdAt` |
| `src/models/SecurityAuditLog.ts` | `security_audit_logs` | `{ userId, createdAt }` (idx), `eventType`, `ipHash`, `metadata`, `expiresAt` (TTL) |

### 9.2 Modular Source Layout (`src/`)

```text
src/
├── config/
│   ├── billing/
│   │   └── plan-entitlements.ts          # Single source of truth for guest/free/basic/pro/premium limits
│   ├── compliance/
│   │   ├── appeal-windows.ts             # Program denial reconsideration windows & LSC/VSO escalation rules
│   │   └── stacking-rules.ts             # Benefit stacking compatibility & income-cliff rules
│   └── auth/
│       └── security-policy.ts            # Session TTLs, password rules, rate-limit thresholds
├── lib/
│   ├── auth/
│   │   ├── crypto.ts                     # scrypt/argon2 password hashing, SHA-256 token hash, timingSafeEqual
│   │   ├── session.ts                    # Read/verify cookie session, getCurrentUser(), requireUser(), requireAdmin()
│   │   ├── entitlements.ts               # assertEntitlement(), getQuotaRemaining()
│   │   └── csrf-and-ratelimit.ts         # Origin validation + sliding-window limiter
│   └── validation/
│       ├── auth-schemas.ts               # Zod schemas for register, login, reset, verify
│       ├── workspace-schemas.ts          # Zod schemas for preferences, pipeline, calculators, renewals
│       └── concierge-schemas.ts          # Zod schemas for missing-grant requests & public feedback
├── services/
│   ├── auth/
│   │   └── auth.service.ts               # Signup, login, session rotation, reset password, verification
│   ├── billing/
│   │   ├── billing-provider.ts           # Gateway interface + ManualBillingAdapter (Stripe-ready swap)
│   │   └── subscription.service.ts       # Plan upgrades, downgrades, webhook idempotency
│   ├── workspace/
│   │   ├── preferences.service.ts
│   │   ├── pipeline.service.ts
│   │   ├── calculators-history.service.ts
│   │   ├── stacking-advisor.service.ts
│   │   ├── readiness.service.ts
│   │   └── renewals.service.ts
│   ├── concierge/
│   │   └── missing-grant-request.service.ts
│   ├── notifications/
│   │   ├── email-provider.ts             # Resend/SES/SMTP interface + ConsoleDevEmailAdapter
│   │   └── digest-matcher.service.ts     # Matches UserPreference against new grants/deadlines/FR alerts
│   └── exports/
│       ├── pdf-generator.service.ts      # pdfkit templates (Pipeline, Opportunity Packet, Compare)
│       └── ics-feed.service.ts           # RFC 5545 calendar generator
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   ├── register/page.tsx
│   │   ├── forgot-password/page.tsx
│   │   └── reset-password/page.tsx
│   ├── pricing/page.tsx                  # Dedicated transparent plan comparison + checkout trigger
│   ├── dashboard/                        # Protected app shell (auth check on layout + every action/API)
│   │   ├── layout.tsx
│   │   ├── page.tsx                      # Overview: saved quota meter, upcoming deadlines, recommended matches
│   │   ├── pipeline/page.tsx             # Kanban + table stage tracker & PDF export actions
│   │   ├── preferences/page.tsx          # Category/state/grant-only/alert frequency manager
│   │   ├── requests/page.tsx             # Missing-grant custom sourcing requests + received options
│   │   ├── calculators/page.tsx          # Saved calculation snapshots, stacking advisor & renewal guard
│   │   ├── readiness/page.tsx            # Document freshness (zero raw PII) & Track B SAM UEI validator
│   │   └── billing/page.tsx              # Current plan, usage meters, upgrade/cancel portal
│   ├── admin/
│   │   └── requests/page.tsx             # Admin triage queue to answer MissingGrantRequests & push to catalog
│   └── api/
│       ├── auth/{register,login,logout,logout-all,me,forgot-password,reset-password,verify-email}/route.ts
│       ├── billing/{plan,checkout,webhook}/route.ts
│       ├── workspace/{preferences,pipeline,pipeline/[id],calculations,readiness,stacking-check,renewals}/route.ts
│       ├── requests/{missing-grant,missing-grant/[id]}/route.ts
│       ├── admin/requests/[id]/fulfill/route.ts
│       ├── exports/pdf/{pipeline,compare,opportunity/[id]}/route.ts
│       ├── calendar/[token]/route.ts
│       ├── contact/feedback/route.ts
│       └── internal/cron/send-alerts/route.ts
└── components/
    ├── auth/                             # Clean warm-civic forms + GuestGateBanner + UpgradeModal
    └── dashboard/                        # PipelineBoard, PreferenceForm, MissingGrantModal, QuotaMeter
```

---

## 10. Wiring Into Existing Site Flows

1. **Header & Navigation ([SiteHeader.tsx](../../src/components/layout/SiteHeader.tsx)):**
   - Replace/augment right-hand CTA so `guest` sees `Sign In` + `Get Started` (or `Check Eligibility` + account drawer), and logged-in members see their Name/Plan badge dropdown (`Dashboard`, `My Pipeline`, `Alert Preferences`, `Missing Grant Request`, `Billing & Plan`, `Sign Out`).
2. **Homepage Plans ([HowItWorksSection.tsx](../../src/components/home/HowItWorksSection.tsx)) & `/pricing`:**
   - Keep `Basic ($9)`, `Professional ($29)`, `Premium ($49)` cards intact; wire CTAs cleanly to `/pricing?plan=basic|professional|premium` (authenticated users proceed to billing adapter checkout; guests route cleanly through `/register?next=/pricing?plan=...`).
3. **Existing Discovery & Category UIs (`FinderWorkspace.tsx`, `OpportunityCard.tsx`, Category Pages, `CalculatorsWorkspace.tsx`):**
   - Add `"Save to Pipeline"` button on `OpportunityCard` / detail pages (`/opportunities/[slug]`).
   - Add `"Compare"` multi-select tray linking directly to Compare PDF export (`professional`+).
   - Add `"Can't find what you need? Request Custom Aid Research"` banner at the bottom of empty or filtered `/finder` & category results pointing directly to `/dashboard/requests` (for paid members) or upgrade CTA.
   - Add `"Save Eligibility Check"` + `"Create Deadline Alert"` button inside `CalculatorsWorkspace.tsx`.
   - Enforce server-side guest preview limits cleanly in `discovery-hub.service.ts` / category routes (never relying solely on client CSS/modals), showing an accessible inline prompt (`"Sign in free to unlock all results, save grants, and set deadline alerts"`).
4. **Public Contact Form ([ContactSection.tsx](../../src/components/home/ContactSection.tsx)):**
   - Keep `ContactSection` wired to `POST /api/contact/feedback` for link corrections & general inquiries, and add a dedicated callout directing logged-in users looking for custom grant sourcing to `/dashboard/requests`.

---

## 11. Recommended Environment Variables (Add to `.env.example`)

```env
# Existing
MONGODB_URI=
MONGODB_DB_NAME=gov_opportunities_saas
INGESTION_ADMIN_SECRET=

# Auth & Security
AUTH_COOKIE_NAME=fga_session
SESSION_SECRET=replace-with-64-char-random-hex
CRON_SECRET=replace-with-64-char-random-hex

# Email Delivery (e.g. Resend / SMTP / SES)
EMAIL_PROVIDER=console # console | resend | smtp
EMAIL_FROM="FindGovAid Alerts <alerts@yourdomain.com>"
RESEND_API_KEY=

# Billing Adapter (swap from manual to stripe when live)
BILLING_PROVIDER=manual # manual | stripe
ENABLE_MANUAL_PLAN_ACTIVATION=true
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## 12. Phased Implementation Sequence (Suggested Build Order)

Build, type-check, and verify one clean milestone at a time:

- **Phase A — Foundation, Crypto & Manual Auth:**
  `plan-entitlements.ts` -> `User`, `UserSession`, `VerificationToken`, `SecurityAuditLog` models -> `crypto.ts`, `session.ts`, rate limiter -> `/api/auth/*` routes -> `/login`, `/register`, `/forgot-password`, `/reset-password` -> `SiteHeader` auth state.
- **Phase B — Billing-Ready Plans & Server Entitlement Gates:**
  `Subscription` & `BillingEvent` models -> `BillingAdapter` (`ManualBillingAdapter` + webhook endpoint skeleton) -> `/pricing` & `/dashboard/billing` -> server-side entitlement guards + non-blocking guest browsing limits.
- **Phase C — User Workspace: Pipeline Tracker & Saved Calculator History:**
  `PipelineItem` & `SavedCalculation` models -> `/api/workspace/pipeline/*` & `calculations` -> wire `"Save to Pipeline"` into `OpportunityCard`, `/finder`, and `/opportunities/[slug]` -> `/dashboard/pipeline` Kanban/table UI + `/dashboard/calculators`.
- **Phase D — Preferences Engine & Automated Email Digests:**
  `UserPreference` & `NotificationLog` models -> `/dashboard/preferences` -> `EmailProvider` (`ConsoleDevEmailAdapter` + `ResendEmailAdapter`) -> `digest-matcher.service.ts` matching new opportunities, upcoming deadlines, and Federal Register policy alerts -> `/api/internal/cron/send-alerts` + one-click signed unsubscribe route.
- **Phase E — PDF Exports & `.ics` Calendar Feeds:**
  Install `pdfkit` (`@types/pdfkit`) -> implement the 3 templates (`Pipeline Report`, `Opportunity Prep Packet`, `Side-by-Side Comparison`) + quota checks + sanitized `.ics` feed endpoint (`/api/calendar/[token].ics`).
- **Phase F — Custom Missing-Grant Sourcing Concierge & Public Feedback DB:**
  `MissingGrantRequest` & `PublicFeedback` models -> wire [ContactSection.tsx](../../src/components/home/ContactSection.tsx) to MongoDB -> build `/dashboard/requests` intake + `/admin/requests` fulfillment panel that emails curated options and imports verified results to the main catalog.
- **Phase G — Retention, Readiness & Security Hardening Audit:**
  `RenewalTracker` (`SAM.gov` UEI & household recertification loop), **Benefit Stacking & Cliff Guide** (`stacking-advisor.service.ts`), **Denial Troubleshooting & Appeal Navigator** on `archived` pipeline items, **Document Freshness & Track B Readiness Console** (`/dashboard/readiness` + `Grants.gov` filename validator), full IDOR / CSRF / rate-limit / authorization integration test pass, and `npm run build` verification.
