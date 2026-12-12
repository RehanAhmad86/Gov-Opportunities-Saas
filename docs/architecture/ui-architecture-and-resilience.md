# UI Architecture, Sparse-Data & Visual Resilience Specification

> **Architecture Reference README** | Audience: Frontend, Ingestion & Schema Engineers  
> **Scope:** Cross-cutting UI layout, zero-fallback sparse-data handling, anti-overlap CSS rules, WCAG AA+ contrast tokens, page blueprints, and heterogeneous search/filter/sort contracts for **all 17 categories** and **all 11 platform sections**.  
> **Core Principle:** Multi-source government data is messy, asymmetric, raw-HTML-polluted, and unevenly populated. The UI must remain **aligned, legible, contrast-safe, and honest** regardless of which fields exist on a given record.

---

## 1. Zero-Fallback & Honest Sparse-Data Policy

Cascading display fallbacks (`a || b || c || "Not available"`) create brittle interfaces: when `a`, `b`, and `c` are all absent, users see walls of repetitive `"N/A"`, `"Unknown"`, `"See site"`, or misleading guesses.

### Rule 1: Hard Minimum Publish Gate (Ingestion Boundary)
A record may only enter the published catalogue if it passes this non-negotiable minimum contract:
1. **`title`**: Non-empty sanitized plain string (smart Title Case, acronyms preserved).
2. **`officialSourceUrl`** (and/or `officialApplicationUrl`): Valid `https://` official portal or verified directory URL.
3. **Deterministic System Classifications**: `category` (`01`–`17`), `entityType` (`programme | opportunity | service_provider`), `sourceClassification` (`government | nonprofit_community | private_foundation`), `status` (`open | upcoming | ongoing | waitlist_closed | closed`), and `lastVerifiedAt`.

Every other field (`benefitAmount`, `dates.closeDate`, `summary`, `eligibility`, `requiredDocuments`, `applicationProcedure`, `categorySpecificData`, `geography.states`, `serviceProviders`) is **strictly optional** in the UI.

### Rule 2: Zero Cascading Fallbacks — Present-Only Rendering
- **Never write multi-step fallback chains in JSX** (no `amount || range || min || "Check portal"`).
- **Scrub junk strings at ingestion before storage:** Empty strings `""`, `"N/A"`, `"NA"`, `"None"`, `"null"`, `"TBD"`, `"Refer to NOFO"`, and sentinel negative numbers (`-1`) are converted to `null` (or omitted) during ingestion—**never stored as display strings**.
- **Anti-Wipe Upsert Guard:** If an automated sync encounters an upstream outage and returns empty fields for a previously populated record, **keep the last verified non-empty field**, flag `dataQualityStatus: 'needs_review'`, and log an ingestion warning instead of blanking out live UI data.
- **Self-Collapsing Component Slots:**
  - Each optional UI component receives **one canonical field**. If that field is `null` or empty (`[]`), the sub-block **returns `null` and collapses cleanly**—leaving zero placeholder noise (`"N/A"`), zero empty bordered boxes, and zero fallback-of-a-fallback guesswork.
  - Card grids (`grid-cols-*`) use clean spacing (`gap-*`) inside flexible vertical stacks (`flex flex-col gap-3`) so omitting an optional block never leaves awkward blank gaps inside a card.
- **Single Structural Exception (`/compare` Matrix Only):** Side-by-side comparison columns require locked row alignment across 2–4 programmes; if one programme lacks an attribute (e.g., no `closeDate`), that cell renders a semantic `—` (`aria-label="Not applicable or not specified"`) rather than deleting the row and shifting adjacent columns out of sync.

---

## 2. Normalizing Heterogeneous Multi-Source Inputs (Pre-UI Contract)

| Upstream Anomaly | Normalization Rule (`src/services/ingestion/` + `src/lib/formatting/`) | UI Guarantee |
|---|---|---|
| **Raw or double-encoded HTML** (`<p>`, `&nbsp;`, `&amp;rsquo;`, inline `style=""`, `<table border=1>`) | Multi-pass HTML entity decode → strip inline styles/classes/scripts → convert `<ul>/<ol>/<li>` to clean string arrays → resolve relative `<a href="/...">` against `officialSourceUrl`. | **Zero `dangerouslySetInnerHTML`** on external data. Rendered cleanly as plain text, semantic paragraphs, and bullet lists. |
| **Extreme string lengths** (`180`-char `ALL CAPS` titles, `15,000`-char NOFO walls, 30 tags) | Smart Title Case preserving acronyms (`SNAP`, `HUD`, `FEMA`, `SBIR`, `VA`, `OBBBA`); map long bureau chains to `departmentShortName`; slice `summary` at `≤180` chars on word boundaries. | Cards strictly clamp titles (`line-clamp-2`) and cap visible tags (`max 2 + "+N"`). Long official descriptions on detail pages live inside expandable **"Full Official Notice"** accordions. |
| **Asymmetric geography (`state` exists on some, missing on others)** | Never model `state` as a bare nullable string. Use `geography: { scope, states: ['ALL'] \| ['TX', ...], counties, cities, level }`. | Querying Texas (`TX`) matches `states: { $in: ['TX', 'ALL'] }`—cleanly returning Texas + multi-state regional + Federal Nationwide programmes (`ALL`), with a toggle for `State/Local Only`. |
| **Mixed benefit shapes** (`$46,400` cap, `30%` credit, `$9.25/mo`, `0%–100%`, free clinic service, loans) | Normalize into `{ displayText, minAmount, maxAmount, kind }` + explicit `isLoanNotGrant: boolean`. | Card displays crisp short badge when present; **`Loan — Must Be Repaid`** renders an explicit amber warning pill; numeric sorting uses `maxAmount` (`null` last). |
| **Mixed entity granularity** (1 federal `Section 8` vs. 3,000 local PHA waitlists) | Strictly enforce **Three-Entity Split** (`Programme` · `Opportunity` · `Service Provider`). | Main search shows `1` clean parent `Section 8` `Programme`; local PHA offices & `Local Waitlist Closed` statuses live in the parent detail view & Service Finder. |

---

## 3. Zero-Overlap, Zero-Clipping & Layout Alignment Rules

Every component in `src/components/` must satisfy these CSS structural invariants so text **never overlaps text, never hides behind boxes, never clips unexpectedly, and never breaks alignment**:

### A. Forbidden CSS Anti-Patterns
1. **NO `position: absolute` badges, chips, or buttons overlapping text tracks.** Status pills, Entity badges, Save buttons, and Compare checkboxes must occupy dedicated Flex/Grid cells (`flex items-start justify-between gap-3`)—never floating over a wrapping title.
2. **NO fixed pixel heights (`h-[220px]`, `h-64`) on boxes containing variable-length text.** Always let text define intrinsic height, use CSS Grid row stretching (`grid auto-rows-fr` or `h-full flex flex-col`) for equal-height sibling cards, and pin footers with `mt-auto`.
3. **NO unbounded Flex/Grid children.** Every Flex or Grid child containing text must include **`min-w-0`** (`flex-1 min-w-0`), otherwise CSS prevents `truncate`/`break-words` from shrinking below intrinsic text width and pushes content right through sibling boxes.
4. **NO unbreakable horizontal overflow.** All identifiers (`HHS-2027-ACL-AOA-ADPI-0006`, ALN codes, long URLs, assistance numbers) must apply `break-words` (`overflow-wrap: anywhere`) so narrow `320px–375px` mobile viewports never scroll horizontally.
5. **NO overflowing sticky headers covering anchor targets.** Add `scroll-mt-24` to every section anchor (`#15-1`, `#documents`, `#eligibility`) so anchor navigation never lands behind sticky top navigation.

### B. Strict `z-index` Stacking Scale
Never invent ad-hoc `z-[999]` or `z-50` on random cards. Only these exact layers are permitted:
- `z-0`: Base page flow, cards, detail content, accordions
- `z-10`: Sticky table column/header cells inside scrollable containers (`/compare`, data tables)
- `z-20`: Sticky global top bar, desktop facet sidebar, subsection anchor tabs
- `z-30`: Popovers, autocomplete dropdowns, sort/filter menus
- `z-40`: Slide-over mobile filter drawers and modal dialogs (with `overflow-hidden` body scroll lock)
- `z-50`: Toast notifications and critical system banners

---

## 4. WCAG AA+ Color, Typography & Contrast System

Every text element and interactive surface must meet or exceed **WCAG 2.1 AA** (`≥ 4.5:1` for body text, `≥ 3:1` for large headings, icons, and interactive borders/focus rings).

### Base Surface & Ink Tokens
| Role | Token / Value | Usage | Contrast Guarantee |
|---|---|---|---|
| **Page Canvas** | `#F8FAFC` (`bg-slate-50`) | Global platform background | Separates white cards cleanly without harsh glare |
| **Card / Panel Surface** | `#FFFFFF` (`bg-white`) + `1px solid #E2E8F0` (`border-slate-200`) | Cards, detail blocks, sidebars | Crisp card edge definition without blurry shadow overlap |
| **Primary Text** | `#0F172A` (`text-slate-900`) | Titles, numbers, body copy, labels | `> 16:1` on white |
| **Secondary Metadata** | `#475569` (`text-slate-600`) | Agency names, geography, timestamps, captions | **`7.0:1` on white** *(Never use `slate-400` or `slate-300` for readable text)* |
| **Primary Brand / CTA** | `#1E3A8A` / `#1D4ED8` (`bg-blue-800 hover:bg-blue-900 text-white`) | Official CTA buttons, active filters, focus rings | `> 8.5:1` white-on-blue; crisp `focus-visible:ring-2 ring-blue-700 ring-offset-2` |

### Semantic Pill & Status Tokens (Dark-Ink-on-Tint — High Contrast)
| Meaning | Visual Classes | Contrast Notes |
|---|---|---|
| **`Open`** | `bg-emerald-50 text-emerald-900 border border-emerald-300` | Deep `#064E3B` ink on `#ECFDF5` |
| **`Ongoing`** | `bg-teal-50 text-teal-900 border border-teal-300` | Distinct from time-limited `Open` |
| **`Upcoming`** | `bg-sky-50 text-sky-900 border border-sky-300` | Scheduled future opening |
| **`Local Waitlist Closed` / `Loan`** | `bg-amber-50 text-amber-950 border border-amber-300` | High-legibility warning amber (`#451A03` ink — **never yellow text on white**) |
| **`Closed` / `Historical`** | `bg-slate-100 text-slate-700 border border-slate-300` | Clearly muted without losing legibility |
| **`Official Government`** | `bg-indigo-50 text-indigo-950 border border-indigo-200` | Paired with shield icon |
| **`Nonprofit / Community`** | `bg-cyan-50 text-cyan-950 border border-cyan-200` | Mandatory separation per `README.md` §5 & §8 |
| **`Private Foundation`** | `bg-violet-50 text-violet-950 border border-violet-200` | Mandatory separation per `README.md` §5 (`Cat. 11`) |

---

## 5. Unified Card, Page & Search/Filter/Sort Blueprints

### A. Card Slot Contract (`OpportunityCard.tsx` — Fixed Vertical Rhythm)
1. **Top Meta Row** (`flex flex-wrap items-center justify-between gap-2`): Category Pill + Entity Pill on left; Status Pill on right (`shrink-0`).
2. **Heading Stack** (`min-w-0`):
   - `h3` Title (`line-clamp-2 text-base font-semibold text-slate-900`).
   - Agency + Location line (`truncate text-sm text-slate-600`, omitted cleanly if both empty—never shows trailing `·`).
3. **Structured Highlights** (`flex flex-wrap gap-2`, present-only):
   - Benefit Amount badge *(rendered only if `benefitAmount.displayText` exists)*.
   - Loan warning pill *(rendered only if `assistanceType === 'loan'`)*.
   - Deadline / Ongoing chip *(rendered only if `closeDate` or `isOngoing` applies)*.
   - Up to `2` Category-Specific micro-badges *(present-only, e.g., `≤185% FPL`, `Age 65+`, `VetCert`)*.
4. **Optional Teaser** (`line-clamp-2 text-sm text-slate-600`, rendered only if `summary` exists).
5. **Bottom Action Footer** (`mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-2`):
   - Source Classification badge + up to `2` tags (`+N` if more).
   - `Save` + `Compare` + `View Details →` (minimum `40x40`px accessible click targets).

### B. Page Inventory & Responsive Breakpoints
- **Breakpoints:** Mobile (`< 640px`, 1 col, slide-over filter sheet), Tablet (`640px–1023px`, 2 cols), Desktop (`≥ 1024px`, 3–4 cols on Hubs, `280px` sticky left filter rail + fluid right pane on `/explore`, `65% / 35%` two-column layout on `/opportunities/[slug]`).
- **Home (`/`):** Trust Hero + 3-Part Search Bar (`Keyword`, `State / ZIP`, `Audience`) → 9-Audience Switcher → Equal-Height 17-Category Grid → Live Closing/Disaster Feed → 3-Tier Plan Overview (`$9 / $29 / $49`).
- **Explore (`/explore`):** URL-synced filters (`/explore?q=...&cat=...&state=...&sort=...`), active filter chip bar with 1-click removal, Card/Table view switcher, and intelligent zero-result relaxation suggestions (never a dead blank page).
- **Detail (`/opportunities/[slug]`):** Sticky right rail (`Official Portal CTA` with external domain label + `Save` / `Compare` / `Track` / `Export` / `Alert`) + present-only main sections (Overview → Eligibility & Income → Category Specs Accordion → Interactive Document Checklist → Step-by-Step Procedure → Related Local `ServiceProvider` Table).
- **Workspace (`/for-you`, `/saved`, `/compare`, `/eligibility`, `/alerts`, `/applications`, `/downloads`, `/profile`, `/subscription`):** Shared components, zero-overlap responsive tables (`overflow-x-auto` wrapper on `/compare` and `/applications` with `min-w-0` parent).

### C. Search, Two-Tier Filtering & Multi-Mode Sorting
- **Search (`q`):** Synonym & acronym expansion (`"food stamps"` → `SNAP`, `"Section 8"` → `Housing Choice Voucher`, `"Obamacare"` → `ACA Marketplace`) across `title`, `tags`, `summary`, `department`, and `ALN/CFDA` codes.
- **Tier-1 Universal Filters (Always Visible):** `Category (01–17)` · `Geography (Level + State + County/City/ZIP)` · `Audience (9 roles)` · `Assistance Type` · `Entity Type` · `Source Classification` · `Status` *(default hides `Closed`; opt-in toggle to inspect closed/historical programmes)*.
- **Tier-2 Contextual Filters (Revealed Only When Relevant Category Is Active):** e.g., `FPL %` & `Household Size` (`Cat. 01/03/04/15`), `Exclude Loans` (`Cat. 10/13`), `VA Rating %` (`Cat. 16`), `Declared Disaster County FIPS` (`Cat. 17`).
- **Deterministic Sort Modes:**
  1. `Best Match` *(Keyword relevance × Active Status priority × Local County/State specificity)*
  2. `Deadline Soonest` *(`Open` with `closeDate` asc → `Upcoming` → `Ongoing` → `Closed`)*
  3. `Highest Benefit` *(Numeric `maxAmount` desc, `%` credits, then present-non-numeric, `null` last)*
  4. `Recently Verified` *(`lastVerifiedAt` desc)*
