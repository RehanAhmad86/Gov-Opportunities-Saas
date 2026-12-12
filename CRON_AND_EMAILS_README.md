# GrabGrant — Production Cron Jobs & Transactional Email Guide

Use this guide when launching **grabgrant.com** in production to configure hosting cron jobs (cPanel) and review every email the platform sends.

---

## 1. Production Hosting Cron Jobs

### A. Daily Alerts, Digests & Deadline Warnings (Required)

- **Endpoint:** `POST https://grabgrant.com/api/internal/cron/send-alerts`
- **Auth Header:** `x-cron-secret: <CRON_SECRET>` *(or `Authorization: Bearer <CRON_SECRET>`; falls back to `INGESTION_ADMIN_SECRET` if `CRON_SECRET` is unset)*
- **What it runs:**
  1. **Saved Alert Digests** (`daily`, `weekly`, `monthly`, `realtime`) matching each member's state, categories, and new policy alerts.
  2. **Pipeline Deadline Countdown Alerts** (`customDeadlineAt`, `agencyCloseDate`, `appealDeadlineAt` matched against the user's `notifyDeadlineDaysBefore` settings, e.g. `14` and `3` days remaining).
  3. **Recurring Benefit & SAM.gov UEI Renewal Reminders** (active `RenewalTracker` rows matched against `reminderDaysBefore`, e.g. `30`, `14`, and `3` days before `nextRenewalDate`).
  - *Duplicate-safe:* Every alert is deduplicated in MongoDB (`NotificationLog`), so running this job multiple times a day will not double-email users.

#### Recommended cPanel Cron Schedule & Command
Run once per day (or hourly `0 * * * *` if you want immediate support for users on `"realtime"` frequency):

```text
Schedule: 0 9 * * *   (Daily at 09:00 server time)
```

```bash
curl -sS -X POST "https://grabgrant.com/api/internal/cron/send-alerts" \
  -H "x-cron-secret: YOUR_CRON_SECRET" \
  -H "Content-Type: application/json" \
  -d '{}' > /dev/null 2>&1
```

**Dry-Run Test Command (Evaluates matches without sending emails):**
```bash
curl -sS -X POST "https://grabgrant.com/api/internal/cron/send-alerts" \
  -H "x-cron-secret: YOUR_CRON_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"dryRun":true}'
```

---

### B. Automated Grant Catalog Sync Crons (Optional — `cat-01` through `cat-17`)

If you want cPanel to refresh live federal/state/local databases automatically instead of running `npm run sync:cat01`–`sync:cat17` manually (see `DB_SYNC_README.md`):

- **Endpoints:** `POST https://grabgrant.com/api/ingestion/cat-01` through `POST https://grabgrant.com/api/ingestion/cat-17`
- **Auth Header:** `Authorization: Bearer <INGESTION_ADMIN_SECRET>`
- **Optional Body Fields:** `{"dryRun":false,"batch":1}` (`batch` can be `1`, `2`, `3`, or `4` to keep cPanel HTTP requests short before timeouts)

#### Example Staggered cPanel Sync Schedule
- **Daily (`0 2 * * *` — 2:00 AM):** Disaster, employment, and active federal feeds (e.g. `cat-01`, `cat-12`, `cat-17`)
- **Weekly (`0 3 * * 0` — Sunday 3:00 AM):** Stagger remaining categories `cat-02` through `cat-16` 15–30 minutes apart so external APIs (`Grants.gov`, `SAM.gov`, `Data.gov`) are not hit simultaneously:

```bash
curl -sS -X POST "https://grabgrant.com/api/ingestion/cat-01" \
  -H "Authorization: Bearer YOUR_INGESTION_ADMIN_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"dryRun":false}' > /dev/null 2>&1
```

---

### C. Required Production Environment Variables Checklist (cPanel)

Ensure these are set in your cPanel Node.js environment before enabling cron jobs:

| Variable | Value in Production | Purpose |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_APP_URL` | `https://grabgrant.com` | Ensures links inside cron & reset emails point to `grabgrant.com` |
| `CRON_SECRET` | Strong random hex string | Authenticates `/api/internal/cron/send-alerts` |
| `INGESTION_ADMIN_SECRET` | Strong random hex string | Authenticates `/api/ingestion/cat-*` endpoints |
| `EMAIL_PROVIDER` | `smtp` | Uses cPanel SMTP (`nodemailer`) |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_SECURE` | `webs26.futuresouls.com` / `465` / `true` | Mail server transport |
| `SMTP_USER` / `SMTP_PASS` | `support@grabgrant.com` / *(mailbox password)* | Authenticated SMTP credentials |
| `EMAIL_FROM` | `"GrabGrant Support <support@grabgrant.com>"` | Sender header displayed in inboxes |
| `CONTACT_EMAIL` | `support@grabgrant.com` | Destination inbox for contact & concierge admin alerts |
| `AUTH_ENABLE_EMAIL_VERIFICATION` | `false` *(paused for now)* | Set `true` later when ready to enforce email verification |

---

## 2. Complete Email Reference (When & Why GrabGrant Sends Emails)

Every email uses the branded `GrabGrant` header (`public/brand/grabgrant-email-lockup-light-on-dark.png`) via `buildBrandedEmailHtml()` in `src/services/notifications/email-provider.ts`.

### Active Transactional & Automated Emails (9 Notifications)

| # | Email Name | Recipient | When It Triggers | Purpose / Contents | Source File |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **Welcome Email** | New member | Immediately on **Sign Up** (`/register`), when email verification is `false` | Confirms account activation; links to Aid Matcher, 2026 Calculators, and Alert Preferences | `src/services/auth/auth.service.ts` |
| **2** | **Password Reset Request** | Member | User submits email on **Forgot Password** (`/forgot-password`) | Sends one-time reset link valid for **15 minutes** | `src/services/auth/auth.service.ts` |
| **3** | **Password Changed Security Alert** | Member | User completes reset on `/reset-password` | Confirms UTC change timestamp, states all active sessions were signed out, and links to support if unauthorized | `src/services/auth/auth.service.ts` |
| **4** | **Contact Form — Admin Alert** | `support@grabgrant.com` | Visitor submits the **Contact / Data Correction** form | Delivers sender details (`Reply-To` set to visitor), topic, state scope, Reference ID, and message | `src/services/concierge/public-feedback.service.ts` |
| **5** | **Contact Form — Visitor Receipt** | Visitor | Visitor submits the **Contact / Data Correction** form | Confirms submission receipt with Reference ID, topic, and scope | `src/services/concierge/public-feedback.service.ts` |
| **6** | **Missing-Grant Request — Admin Queue Alert** | `support@grabgrant.com` | Member submits a **Custom Grant Research Request** | Sends Request ID, user plan tier/priority weight, location, target amount, need summary, and `/admin/requests` link | `src/services/concierge/missing-grant-request.service.ts` |
| **7** | **Missing-Grant Request — Member Receipt** | Submitting member | Member submits a **Custom Grant Research Request** | Confirms queued Reference ID, coverage summary, and `/dashboard/requests` tracking link | `src/services/concierge/missing-grant-request.service.ts` |
| **8** | **Missing-Grant Request — Fulfillment Update** | Requesting member | Admin updates request status to `options_sent`, `added_to_catalog`, or `closed_no_match` | Delivers researcher notes, verified official portal links, and import button for pipeline tracking | `src/services/concierge/missing-grant-request.service.ts` |
| **9** | **Alert Digest & Deadline / Renewal Warnings** | Opted-in members | Scheduled Cron runs `POST /api/internal/cron/send-alerts` | Sends matching grants, policy alerts, urgent pipeline closing countdowns (`14d`/`3d`), renewal reminders (`30d`/`14d`/`3d`), and one-click unsubscribe | `src/services/notifications/digest-matcher.service.ts` |

---

### Paused / Deferred Emails (Not Sent Currently)

| Email | Current Status | Notes |
| :--- | :--- | :--- |
| **Email Verification Link (24h)** | **Paused** (`AUTH_ENABLE_EMAIL_VERIFICATION=false`) | Fully built in `src/services/auth/auth.service.ts`; replaces the automatic Welcome Email on signup once switched to `true` |
| **Billing / Payment Lifecycle** *(Upgrade, Payment Failed, Canceled)* | **Deferred** | Intentionally omitted until live payment checkout/webhooks are enabled |
