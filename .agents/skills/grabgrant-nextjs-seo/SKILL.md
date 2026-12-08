---
name: grabgrant-nextjs-seo
description: Audits, implements, and verifies complete in-code technical, architectural, E-E-A-T, and on-page SEO for grabgrant.com (Next.js 16 App Router + MongoDB) targeting United States users. Use whenever auditing routes, fixing metadata, robots.txt, sitemaps, JSON-LD structured data, canonicals, US geo-targeting, internal linking, indexability gates, SSR/Cache Components, Core Web Vitals, or pre-launch SEO verification.
---

# GrabGrant Next.js 16 Technical, YMYL & On-Page SEO Skill (US Target)

## Scope, Stack & Non-Negotiable Rules
- **Canonical Production Domain:** `https://grabgrant.com` (canonical apex domain; redirect `www.grabgrant.com` and `http://` -> `https://grabgrant.com` with permanent `301`/`308`). Never index staging/preview/localhost URLs.
- **Target Market & Locale:** United States (`lang="en-US"`, `openGraph.locale: "en_US"`, `USD`, US English spelling—never British `"programme"`/`"programmes"`—and US date formats like `Dec 8, 2026`).
- **Brand Copy Constraint (User Rule):** NEVER mention `"17 categories"`, `"17 domains"`, or any fixed category count ceiling anywhere in public titles, meta descriptions, headings, copy, badges, or schema. Always write `"all categories"` or `"aid and grant categories"`.
- **Plan Pricing Truthfulness:** Keep any visible plan pricing copy and future offers synced dynamically with `PLAN_CATALOG` in `src/config/billing/plan-entitlements.ts` (never hardcode stale prices).
- **Exact Repo Structure:** Routes live under `src/app/` (not `app/`). Next.js version is `16.4.6` with `cacheComponents: true` and `partialPrefetching: true` enabled in `next.config.ts`.
- **Next.js 16 Compatibility Rules:**
  - Always `await params` and `await searchParams` in `generateMetadata`, Server Components, and `sitemap` `generateSitemaps({ id })` (`id` is a `Promise<string>` in Next.js 16).
  - Under `cacheComponents: true`, **do NOT use** `export const revalidate = 3600` (incompatible route segment config). Use `"use cache"` + `cacheLife(...)` / `cacheTag(...)` on pure public MongoDB read helpers, and isolate `await connection()` / `cookies()` inside dynamic boundaries or `<Suspense>` so public metadata and SSR HTML are never broken.
  - Keep Next.js default `htmlLimitedBots` unchanged (never set `htmlLimitedBots: /.*/`, which disables streaming/PPR and hits cache-component regressions).
- **Zero-Spam / Zero-Fabrication Policy:** Do not fabricate keyword volumes, reviews, `AggregateRating`, fake `lastmod` dates, or thin AI filler pages. Focus strictly on authentic public utility, database-backed precision, YMYL credibility, and clean Next.js code.

---

## 1. Complete Route Inventory & Indexability Matrix (`src/app/`)

Every route in `src/app/` must map unambiguously to one of two buckets:

### A. Public Indexable Routes (`index, follow`)
1. **`/` (`src/app/page.tsx`)** — Homepage (`canonical: "https://grabgrant.com"`).
2. **`/grants/categories/[slug]` (All Category Hub pages under `src/app/grants/categories/*/page.tsx`)** — Clean base URL (`https://grabgrant.com/grants/categories/<slug>`) is `index, follow`. Handle URL query parameters via the three-bucket rule below:
   - Pure pagination (`?page=2+` with no active filters): keep `index, follow` with a self-referencing canonical (`https://grabgrant.com/grants/categories/<slug>?page=N`), and exclude `?page=` URLs from `sitemap.ts`.
   - Search/filter/sort combos (`?q=`, `?sort=`, `?state=`, `?tab=`, `?goal=`, `?grantsOnly=`, `?govOnly=`): set `robots: { index: false, follow: true }` with a self-referencing canonical (or omit `canonical`—never pair `noindex` with a `rel="canonical"` pointing to another URL).
3. **`/grants/[slug]` (`src/app/grants/[slug]/page.tsx`)** — `index, follow` ONLY if it passes the shared quality gate in `src/lib/seo/indexability.ts`. Missing or deleted slugs MUST call `notFound()` (true HTTP `404`, never `200`). Maintain `permanent: true` redirects in `next.config.ts` from legacy routes (`/opportunities/:slug`, `/categories/*`, `/finder`, `/calculators`, `/local-help`, `/alerts`, `/pricing`, `/use-cases*`) -> `/grants/...`.
4. **`/grants/finder` (`src/app/grants/finder/page.tsx`)** — Clean base URL (`https://grabgrant.com/grants/finder`) is `index, follow`. Search/filter/sort parameters (`?q=`, `?state=`, `?goal=`, `?grantsOnly=`, `?govOnly=`, `?sort=`, `?page=`) MUST set `robots: { index: false, follow: true }` with a self-referencing canonical (or omitted canonical); pure clean `?page=N` without search/filters on non-search hubs follows the pagination rule above.
5. **`/grants/calculators` (`src/app/grants/calculators/page.tsx`)** — Clean base URL `index, follow`.
6. **`/grants/local-help` (`src/app/grants/local-help/page.tsx`)** — Clean base URL `index, follow`; pure `?page=N` with no filters keeps `index, follow` + self-canonical; search/filter combinations (`?state=`, `?category=`, `?q=`) use `robots: { index: false, follow: true }` with a self-referencing canonical (or omit canonical).
7. **`/grants/alerts` (`src/app/grants/alerts/page.tsx`)** — Clean base URL `index, follow`; pure `?page=N` with no filters keeps `index, follow` + self-canonical; search/filter combinations use `robots: { index: false, follow: true }` with a self-referencing canonical (or omit canonical).
8. **`/grants/use-cases` & `/grants/use-cases/[role]` (`src/app/grants/use-cases/**/page.tsx`)** — `index, follow` for valid role slugs; call `notFound()` for unknown `[role]` slugs (prevent soft-404s).
9. **`/grants/pricing` (`src/app/grants/pricing/page.tsx`)** — Clean base URL `index, follow`. Tracking/UI query variants (`?welcome=1`, `?plan=`, `?returnTo=`) render the same core page and MUST keep `index, follow` with `canonical` pointing cleanly to `https://grabgrant.com/grants/pricing` (no `noindex`).
10. **Trust & YMYL Core Pages (Audit & Build if Missing):**
    - `/about` (mission, data sources, private-platform clarity, team/editorial ownership)
    - `/editorial-policy` (source verification policy prioritizing `.gov`, Federal Register, USAspending, SAM.gov, and update frequency)
    - `/privacy` and `/terms` (clear privacy/legal policies—note `Privacy` & `Terms` in US YMYL & Google compliance)

### B. Private, Auth, Admin & Non-HTML Routes (`noindex, nofollow` + HTTP `X-Robots-Tag`)
- `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email` -> `metadata.robots: { index: false, follow: false }`
- `/account`, `/dashboard`, `/dashboard/*` (`/billing`, `/calculators`, `/exports`, `/pipeline`, `/preferences`, `/readiness`, `/requests`) -> `robots: { index: false, follow: false }`
- `/admin`, `/admin/*` -> `robots: { index: false, follow: false }`
- `/api/*`, PDF exports (`/api/exports/pdf/*`), calendar feeds (`/api/calendar/*`) -> MUST send `X-Robots-Tag: noindex, nofollow` response headers.

---

## 2. Root Layout, Global Metadata & Brand Assets (`src/app/layout.tsx`)

Ensure `src/app/layout.tsx` configures:
- `<html lang="en-US">` (replace `lang="en"`).
- `metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://grabgrant.com")`.
- `title`:
  ```ts
  title: {
    default: "GrabGrant — Find US Grants, Public Aid & Eligibility Rules",
    template: "%s | GrabGrant",
  }
  ```
- `description`: 140–155 characters, US-focused, plain-English, clearly independent (never imply `.gov` affiliation, never mention `17 categories`, use US spelling `"programs"` not `"programmes"`).
- `openGraph`:
  ```ts
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://grabgrant.com",
    siteName: "GrabGrant",
    title: "GrabGrant — Find US Grants, Public Aid & Eligibility Rules",
    description: "...",
  }
  ```
- `twitter`: `{ card: "summary_large_image" }`.
- `robots`:
  ```ts
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  }
  ```
- **Required File-Convention Assets in `src/app/`:**
  - `src/app/opengraph-image.tsx` (or static `1200x630` PNG) + `src/app/twitter-image.tsx` (can re-export or share image) so social/SERP previews always have valid `1200x630` imagery.
  - `src/app/icon.tsx` / `favicon.ico` and `src/app/apple-icon.tsx` for Google SERP favicon display (must be crisp `>= 48x48` square icon, never blocked by `robots.txt`).
  - `src/app/manifest.ts` returning valid `MetadataRoute.Manifest` for GrabGrant (`name`, `short_name`, `start_url: "/"`, `theme_color`, `background_color`, `icons`).
- **Typography & CLS:** `next/font/local` (Geist Sans + Geist Mono) loaded cleanly with `display: "swap"` in `src/app/layout.tsx`.

---

## 3. Host Canonicalization, Trailing Slashes & Headers (`next.config.ts`)

1. **`trailingSlash: false`** configured explicitly in `next.config.ts`.
2. **Host Canonicalization Redirects (`redirects()` in `next.config.ts`):**
   - Permanent redirect (`permanent: true` -> `308`/`301`) from `host: "www.grabgrant.com"` to `"https://grabgrant.com/:path*"`.
3. **Security & Crawler Headers (`headers()` in `next.config.ts`):**
   - Apply `X-Robots-Tag: noindex, nofollow` on `/api/:path*`, `/dashboard/:path*`, `/account/:path*`, `/admin/:path*`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`.
   - Apply `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and safe `X-Frame-Options: SAMEORIGIN` globally so security scanners and Search Console trust signals are clean.
4. **No Soft-404s:**
   - Unknown `/grants/[slug]` and unknown `/grants/use-cases/[role]` MUST invoke `notFound()`.
   - Update `src/app/grants/[slug]/not-found.tsx` and add a clean root `src/app/not-found.tsx` with US English (`"program"` not `"programme"`), HTTP `404`, helpful links back to `/` and `/grants/finder`, and `robots: { index: false, follow: true }`.
5. **US Edge Delivery:**
   - Pair Next.js with US-region hosting (`us-east-1` / nearest US edge) + Cloudflare DNS/CDN in front of `grabgrant.com` so real-user US CrUX metrics (`TTFB`, `LCP`, `INP`) score fast.

---

## 4. YMYL, E-E-A-T & Anti-"Scaled Content Abuse" Quality Gate

GrabGrant covers civic, financial, healthcare, housing, legal, and veteran benefits—which Google evaluates strictly under **YMYL (Your Money or Your Life)** and **Search Essentials Scaled Content Abuse** policies.

### A. Shared Indexability Helper (`src/lib/seo/indexability.ts`)
Export pure deterministic helpers used by BOTH `generateMetadata` AND `src/app/sitemap.ts`:
- `isOpportunityIndexable(opp)`: returns `{ indexable: boolean; reason?: string }`:
  1. Non-empty `title` (>= 8 chars) and valid clean `slug` (no whitespace, query symbols, or placeholder slugs).
  2. Valid `primaryCategory` and non-empty administering agency (`department`).
  3. Meaningful non-duplicate descriptive substance: total combined unique text across `summary` + `eligibility.summary` / `eligibility.incomeRequirements` / `applicationPrepChecklist` >= **280+ characters** (prevents thin scraped stubs from getting indexed under YMYL / Scaled Content Abuse rules), plus at least one concrete structured program attribute (`fundingType` / grant-vs-loan classification, award amount display, deadline, or geographic/state scope).
  4. Has valid `officialUrl` (`https://` or `http://`) OR verified program details.
  5. Not flagged `duplicate`, `test`, or `draft`.
- `buildPublicAlternates(options)` -> enforces the strict three-case query parameter policy (NEVER combine `noindex` with a `rel="canonical"` pointing to another URL):
  - **Canonical clean URL & UI/tracking params (`?welcome=1`, `?returnTo=`, `?plan=`):** `index, follow`, canonical -> clean base URL (`https://grabgrant.com${pathname === "/" ? "" : pathname}`), with `languages: { "en-US": canonicalUrl, "x-default": canonicalUrl }`.
  - **Pure pagination (`?page=2+` with zero search/filter/sort params):** `index, follow`, self-referencing canonical (`https://grabgrant.com${pathname}?page=N`), with matching `languages: { "en-US": selfUrl, "x-default": selfUrl }`, and exclude `?page=` URLs from `sitemap.ts`.
  - **Search/filter/sort combos (`?q=`, `?sort=`, `?state=`, `?tab=`, `?goal=`, `?grantsOnly=`, `?govOnly=`):** `robots: { index: false, follow: true }` with a self-referencing canonical (or omit `canonical` and `hreflang`).

### B. Paywall / Gated Content Compliance (Anti-Cloaking Rule)
**Critical Codebase Audit Item:** Public pages like `/grants/[slug]`, `/grants/finder`, `/grants/local-help`, `/grants/alerts`, and `/grants/categories/*` currently redact deep eligibility steps/URLs when `isPaid` is false.
- **NEVER serve hidden/different full content only to Googlebot UA** (that triggers Google's **Cloaking** spam policy).
- **Cleanest, safest SEO design for ALL users + Googlebot:**
  - Server-render genuine, helpful, non-thin public overview content in initial HTML for **both guests and Googlebot** on `/grants/[slug]` and `/grants/categories/*` (program title, administering US agency, funding type—Grant vs. Repayable Loan—geography/state scope, summary/purpose, status/deadline display, key eligibility overview, category & related programs).
  - Keep locked deep-dive tools/checklists gated cleanly on the server (`LockedBlurSection` / `UpgradeUnlockModal`), adding `data-nosnippet` on CTA/lock banners so Google snippets pull real program facts instead of `"Create a free account to unlock..."` text.
  - **Do NOT emit paywall `isAccessibleForFree: false` + `hasPart: WebPageElement` structured data** when the server redacts gated text before rendering HTML (that markup is meant only for DOM-present paywalled sections on `CreativeWork`/`NewsArticle` pages, not empty server-redacted placeholders).

### C. E-E-A-T & Trust Signals
- Always show explicit source attribution (`Administered by [Agency]` / official source citation) and real `Last Updated` / synced date (`Dec 8, 2026` US format).
- Distinctly label **Grants/Aid** vs. **Repayable Loans** in visible HTML (high user trust signal).
- Ensure public footer (`src/components/layout/SiteFooter.tsx`) includes:
  `"GrabGrant is an independent private platform and is not affiliated with any U.S. government agency."`
- Include links in footer to `/about`, `/editorial-policy`, `/privacy`, `/terms` once created.

---

## 5. Server-Side Rendering (SSR) & Next.js 16 Caching

- **SSR First:** On `/`, `/grants/categories/*`, `/grants/[slug]`, `/grants/finder`, `/grants/calculators`, `/grants/local-help`, `/grants/alerts`, `/grants/use-cases`, `/grants/use-cases/[role]`, and `/grants/pricing`, core SEO copy (`<h1>`, intro/summary, program list/headings, official metadata, breadcrumbs, internal `<Link>`s, JSON-LD) MUST arrive in the initial HTML document (verify via `curl.exe -s`, NOT client `useEffect`).
- **Keep `"use client"` Minimal:** Push `"use client"` strictly down to interactive leaf controls (search bars, filter dropdowns, save-to-pipeline buttons, calculator widgets, unlock modal).
- **Next.js 16 `cacheComponents` Alignment:**
  - Read `node_modules/next/dist/docs/01-app/02-guides/incremental-static-regeneration-cache-components.md` before refactoring public routes.
  - Wrap pure public MongoDB queries in React `cache()` (request-level dedup between `generateMetadata` and `page.tsx`) and `"use cache"` + `cacheLife("hours")` (or `"days"`) where cookie/session isn't required so repeated crawls don't hammer MongoDB Atlas and TTFB stays `< 200ms`.

---

## 6. Dynamic Metadata & Canonical Helper (`src/lib/seo/metadata.ts`)

Create a shared metadata builder used by every public `page.tsx`:
- **Title length:** 40–60 chars (remember root layout `title.template: "%s | GrabGrant"` adds ` | GrabGrant`—12 chars—so keep page-level `title` around **32–48 chars** unless `title.absolute` is used!).
- **Description length:** 135–158 chars, unique per page, front-loaded with concrete US benefit/grant facts (agency, funding type, state scope, deadline/eligibility highlight). Never truncate mid-word cleanly; use an ellipsis-aware trim helper.
- **US English Check:** Scan every title and description for `"programme"` / `"programmes"` / `"customise"` / `"labour"` and normalize public-facing US copy to `"program"` / `"programs"` (except exact statutory quotes if any).
- **Per-Route `generateMetadata` Audit:**
  - Check `searchParams` (`await searchParams`) on `/grants/finder`, `/grants/local-help`, `/grants/alerts`, `/grants/pricing`, `/grants/categories/*` and route them cleanly through the three-case `buildPublicAlternates` rule (`?page=2+` pure pagination -> `index, follow` + self-canonical; `?welcome=1`/`?returnTo=`/`?plan=` -> `index, follow` + clean base canonical; `?q=`/`?sort=`/`?state=`/`?tab=`/`?goal=` -> `noindex, follow` + self-canonical or omitted canonical).
  - On `/grants/[slug]`: share the cached DB lookup between `generateMetadata` and `Page`, call `notFound()` when missing, check `isOpportunityIndexable(item)` -> set `robots: { index: false, follow: true }` if thin, and include `alternates` + `openGraph` when indexable.

---

## 7. Crawl Control (`src/app/robots.ts` & `src/app/sitemap.ts`)

### `src/app/robots.ts`
- `userAgent: "*"`:
  - `allow: "/"`
  - `disallow: ["/api/", "/dashboard/", "/account/", "/admin/"]`
  - **CRITICAL:** Never add `/_next/` or `/_next/static/` to `disallow` (Googlebot requires Next.js CSS, fonts, and JS bundles to render pages accurately).
  - **Auth Routes:** Never add `/login`, `/register`, `/forgot-password`, `/reset-password`, or `/verify-email` to `robots.ts` `disallow`—keep them crawlable so Googlebot can read their `noindex, nofollow` tags, and never place public `<a href>` links pointing to `/admin` or `/api` HTML endpoints.
- Also allow modern search discovery bots explicitly or via `*` (keep `/api/`, `/dashboard/`, `/account/`, `/admin/` disallowed for all).
- Pair `/api/`, `/dashboard/`, `/account/`, and `/admin/` with `X-Robots-Tag: noindex, nofollow` headers in `next.config.ts`. For public parameterized URLs (`?q=`, `?sort=`, etc.), keep them crawlable (not blocked in `robots.ts`) so Google reads `<meta name="robots" content="noindex, follow">`.
- Declare `sitemap: "https://grabgrant.com/sitemap.xml"`.

### `src/app/sitemap.ts`
- Query MongoDB projecting ONLY `{ slug: 1, primaryCategory: 1, updatedAt: 1, summary: 1, eligibility: 1, department: 1, officialUrl: 1 }`.
- Filter opportunities strictly with `isOpportunityIndexable()`.
- Include ONLY live `200 OK`, canonical, indexable URLs:
  - `/` (homepage)
  - Core static hubs (`/grants/finder`, `/grants/calculators`, `/grants/local-help`, `/grants/alerts`, `/grants/use-cases`, `/grants/pricing`, plus `/about`, `/editorial-policy`, `/privacy`, `/terms` once added)
  - All category hub routes (`CATEGORY_REGISTRY` slugs under `/grants/categories/<slug>`)
  - All valid `PLAYBOOKS` role routes under `/grants/use-cases/<role>`
  - All quality-gated `/grants/<slug>` URLs
- Set genuine W3C ISO `lastModified` dates from MongoDB `updatedAt` (NEVER `new Date()` across unchanged DB pages). For static pages without DB timestamps, omit `lastModified` or use a real release/content revision constant date—do not fake daily freshness!
- Omit `<priority>` and `<changefreq>` clutter (or keep clean; Google ignores both).
- **Scaling:** If total indexable URLs approach or exceed `45,000`, switch to Next.js 16 `generateSitemaps()` (remember `id` is `Promise<string>` in Next.js 16 -> `await props.id`).
- Ensure `export const dynamic = "force-dynamic"` is NOT conflicting under `cacheComponents: true`—test `npm run build` + `GET /sitemap.xml` carefully!

---

## 8. Structured Data (JSON-LD) Architecture (`src/components/seo/JsonLd.tsx`)

Create a strict Server Component helper:
```tsx
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
```

### Schema Map by Route (Zero Deprecated Types, Zero Fake Reviews)
1. **Homepage (`/`)**: `@graph` containing:
   - `Organization` (`@id: "https://grabgrant.com/#organization"`, `name: "GrabGrant"`, `url: "https://grabgrant.com"`, `logo`, `contactPoint` with `support@grabgrant.com` / contact route, `areaServed: "US"`).
   - `WebSite` (`@id: "https://grabgrant.com/#website"`, `name: "GrabGrant"`, `url: "https://grabgrant.com"`, `inLanguage: "en-US"`, `publisher: { "@id": "https://grabgrant.com/#organization" }`, `potentialAction` `SearchAction` targeting `https://grabgrant.com/grants/finder?q={search_term_string}`).
   - *(Note: Do NOT emit `SoftwareApplication` until real, visible user reviews exist—Google requires `aggregateRating` or `review` alongside `offers` and triggers Search Console errors without it.)*
2. **Category Hubs (`/grants/categories/[slug]`)**:
   - `CollectionPage` (`inLanguage: "en-US"`, `url`, `name`, `description`, `isPartOf: { "@id": "https://grabgrant.com/#website" }`) + `BreadcrumbList` (`Home` -> `Category`).
3. **Grant Detail Pages (`/grants/[slug]`)**:
   - `WebPage` (`inLanguage: "en-US"`, `url`, `name`, `description`, `dateModified` from `updatedAt`, `publisher: { "@id": "https://grabgrant.com/#organization" }`) whose `mainEntity` is `GovernmentService` (for official government programs) or `Service` (for nonprofit/community programs) with `name`, `serviceType`, `provider` (`GovernmentOrganization` or `Organization` with `department` + `officialUrl`), and `areaServed` (`US` or specific states).
   - `BreadcrumbList` (`Home` -> `[Category Title]` -> `[Program Title]`).
4. **Pricing Page (`/grants/pricing`)**:
   - Clean `WebPage` (`inLanguage: "en-US"`, `url: "https://grabgrant.com/grants/pricing"`, `name`, `description`, `isPartOf: { "@id": "https://grabgrant.com/#website" }`) + `BreadcrumbList`. Do NOT emit `SoftwareApplication` without real `aggregateRating`/`review`.
5. **Calculators / Use Cases / Local Help / Alerts**:
   - `WebApplication` (`calculators`, `areaServed: "US"`, `inLanguage: "en-US"` — ensure no `offers` / missing-rating triggers, or use `WebPage`), `CollectionPage` (`use-cases/[role]`, `local-help`, `alerts`) + `BreadcrumbList`.
6. **Deprecation & Policy Guard:**
   - Do **NOT** emit `SpecialAnnouncement`, `EstimatedSalary`, `ClaimReview`, `CourseInfo`, `SoftwareApplication` (without verified user reviews), `AggregateRating`, or `Review`.
   - Only emit `FAQPage` if visible FAQs appear verbatim in the HTML AND note Google restricts FAQ rich results visually for commercial sites (keep it strictly semantic if used at all).

---

## 9. Semantic HTML, Accessibility & Internal Linking

- **Strict Heading Hierarchy:** Exactly **one `<h1>`** per page matching core search intent; never skip heading levels (`h1 -> h2 -> h3`). Verify no decorative navbar brand text uses `<h1>` (keep header/footer brand in `<Link>`/`<span>`).
- **Landmarks:** Single `<header>`, `<nav aria-label="...">`, `<main>`, `<article>` (on detail pages), and `<footer>` per page.
- **Detail Page Internal Links (`/grants/[slug]`):**
  - Server-rendered visible `<nav aria-label="Breadcrumb">` trail (`Home` -> `[Category Name]` -> `[Program]`).
  - Server-rendered **"Related US Programs"** section linking to 4–6 related **indexable** opportunities in the same category/agency/state via Next.js `<Link>` (real `<a href>` tags—never `onClick` router pushes for navigation links).
- **Category Hub Internal Links (`/grants/categories/[slug]`):**
  - Short, helpful server-rendered US category intro paragraph (unique per category, plain English).
  - Crawlable pagination `<Link href="?page=...">` + `<Link>` links to related sibling categories and relevant calculators (`/grants/calculators`) or use-cases (`/grants/use-cases`).
- **Footer Trust & Links (`src/components/layout/SiteFooter.tsx`):**
  - Include explicit disclaimer: `"GrabGrant is an independent private platform and is not affiliated with any U.S. government agency."`
  - Ensure all category hubs are reachable in 1–2 clicks from `/` and `/grants/finder` via real `<a>`/`<Link>` elements.

---

## 10. Core Web Vitals & Performance Hygiene (LCP, INP, CLS)

- **LCP (`<= 2.5s`):** Keep above-the-fold hero headings, primary summary copy, and key CTA HTML server-rendered cleanly. Use `next/image` with explicit dimensions/`sizes` and `priority` ONLY on the true above-the-fold LCP image (not below-the-fold lifecycle illustrations!).
- **CLS (`<= 0.1`):** Reserve explicit height/aspect ratios on all `<Image>` / skeleton containers (`aspect-[...]` / `h-*`), keep `next/font` preloaded with `display: "swap"`, and keep CSS motion strictly GPU-composited (`transform`/`opacity` only—no layout-shifting margins/heights).
- **INP (`<= 200ms`):** Audit interactive filter panels, calculators, and drawers; keep initial hydration light by dynamic-importing heavy non-above-the-fold client widgets (`next/dynamic`) and avoiding long main-thread tasks on click/input.
- **Intrusive Interstitial Check:** Ensure `UpgradeUnlockModal` does not trigger immediate page-load layout shift or lock above-the-fold preview content before user engagement on mobile.

---

## 11. Mandatory Verification & Launch Gate (Run Before Finishing SEO Work)

### Automated In-Code & Local Production Verification
After completing SEO implementation edits:
1. **Type & Production Build:**
   - Run `npx tsc --noEmit` (or `node --max-semi-space-size=8 --max-old-space-size=2048 node_modules/typescript/bin/tsc --noEmit` if default heap OOMs) and `npm run lint`.
   - Run `npm run build` and verify zero Next.js metadata, `cacheComponents`, `sitemap`, or route-conflict errors.
2. **Start Production Server & Inspect Raw SSR HTML With Both Crawler User-Agents:**
   Run `npm run start` locally and test raw HTML (no JS execution) using **two explicit User-Agents** while keeping Next.js default `htmlLimitedBots` unchanged:
   - **`curl.exe -s -A "Bingbot" http://localhost:3000/...`** -> verifies blocking `<title>`, `<meta name="description">`, `<link rel="canonical">`, `hreflang="en-US"` + `x-default`, and `og:locale="en_US"` appear directly inside `<head>` for HTML-limited crawlers.
   - **`curl.exe -s -A "Googlebot" http://localhost:3000/...`** -> verifies initial SSR `<h1>`, grant/category summary, breadcrumbs, internal `<a href>` links, and JSON-LD arrive cleanly without client JS.
   Check these specific routes:
   - **Homepage (`/`):** `200 OK`, `<html lang="en-US">`, single `<h1>`, `Organization` + `WebSite` JSON-LD (zero `SoftwareApplication` without reviews), footer disclaimer present, zero `"17 categories"` string.
   - **Category Page (`/grants/categories/financial-assistance`):** `200 OK`, `<h1>`, unique `<title>` + `<meta name="description">`, canonical `/grants/categories/financial-assistance`, `CollectionPage` + `BreadcrumbList` JSON-LD, crawlable `<a href="/grants/...">` links.
   - **Pure Pagination (`/grants/categories/financial-assistance?page=2`):** `index, follow` + self-referencing canonical `https://grabgrant.com/grants/categories/financial-assistance?page=2` (and omitted from `/sitemap.xml`).
   - **Search/Filter URL (`/grants/finder?q=rent` & `/grants/categories/financial-assistance?state=CA`):** `<meta name="robots" content="noindex, follow">` with self-referencing canonical (or no canonical pointing elsewhere).
   - **Tracking/UI Param (`/grants/pricing?welcome=1`):** `index, follow` with canonical `https://grabgrant.com/grants/pricing`.
   - **Opportunity Detail Page (1 real indexable slug at `/grants/<slug>`):** `200 OK`, `<title>`, `<meta name="description">`, canonical, visible breadcrumb + `"Related US Programs"` `<a href>` links, `WebPage` + `GovernmentService` + `BreadcrumbList` JSON-LD, non-thin `280+` char overview in initial HTML.
   - **Invalid Slug (`/grants/non-existent-slug-seo-check` & `/grants/use-cases/non-existent-role`):** genuine HTTP **`404`** status (NOT `200` soft-404!).
   - **Private / Auth Routes (`/dashboard`, `/account`, `/login`, `/register`):** `noindex, nofollow` in HTML `<meta>` and/or HTTP `X-Robots-Tag: noindex, nofollow`.
   - **Crawl Endpoints (`/robots.txt`, `/sitemap.xml`, `/opengraph-image`, `/manifest.webmanifest`):** `200 OK`; `/robots.txt` MUST NOT disallow `/_next/` or auth routes (`/login`, `/register`, etc.); `/sitemap.xml` contains ONLY canonical `https://grabgrant.com/...` URLs (zero `?page=` URLs, zero `?` filter URLs, zero `/dashboard` or `/login` URLs, zero fake `new Date()` timestamps).
   - **Host Redirect Check:** verify `next.config.ts` `redirects()` responds `308`/`301` when `Host: www.grabgrant.com`.
3. **Final Scan Guardrails:**
   - Grep `src/` to ensure zero `"17 categories"` leaks and zero `"programme"`/`"programmes"` leaks in public US UI/metadata.
   - Report every modified/created file cleanly with exact pass/fail evidence.

### Post-Deploy Go-Live Checklist (Manual Infrastructure Steps)
Clearly remind the site owner of these final external steps once deployed to `https://grabgrant.com`:
- Set `NEXT_PUBLIC_APP_URL=https://grabgrant.com` and `NEXT_PUBLIC_SITE_URL=https://grabgrant.com` in production hosting env.
- Verify origin server meets Next.js `16.4.6` **Node.js `20.9+`** requirement (check if WebSouls cPanel Node/RAM handles `next build` & SSR cleanly, or keep WebSouls for email `support@grabgrant.com` and host Next.js in a US region like `us-east-1` if US TTFB exceeds ~600ms). Place **Cloudflare** proxy in front of `grabgrant.com` with `SSL/TLS = Full (Strict)`, `Always Use HTTPS`, and an apex canonical redirect (`www.grabgrant.com/*` -> `https://grabgrant.com/$1`).
- Verify `grabgrant.com` in **Google Search Console** (Domain DNS TXT record) and submit `https://grabgrant.com/sitemap.xml`; inspect `/` and sample `/grants/<slug>` via **URL Inspection -> Test Live URL**.
- Verify **Bing Webmaster Tools** (import from GSC) and run **PageSpeed Insights** / **Schema.org Validator** once live.
