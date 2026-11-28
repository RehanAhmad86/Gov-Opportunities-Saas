# Project Folder Structure & Modularity Standards

This specification defines the strict directory layout, file-naming conventions, and modularity rules for `gov-opportunities-saas`. Every documentation file, config, type, schema, service, connector, and UI component must live inside its dedicated folder—**never loose in the project root or flat inside top-level directories**.

---

## 1. Non-Negotiable Structural Rules

1. **Zero Root Clutter:**
   - Only standard tooling/config files (`package.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `.env.example`, `.gitignore`), Next.js-managed `AGENTS.md`, and `README.md` belong in the repository root.
   - All project specs, guides, architecture notes, and category plans go inside `docs/` subfolders.
   - Never place loose scripts, scratch files, or extra markdown files in the root.
2. **Small, Single-Responsibility Files:**
   - Target **80–250 lines per file**. Never write 1,000-line monoliths.
   - Split large modules into focused sub-files inside a dedicated feature/domain folder (e.g., `src/services/ingestion/connectors/sam-gov/`).
3. **Consistent Naming:**
   - **Folders & non-component `.ts` / `.md` files:** `kebab-case` (e.g., `01-financial-assistance.md`, `source-registry.ts`, `sam-gov/`).
   - **React components & Mongoose model files:** `PascalCase` (e.g., `OpportunityCard.tsx`, `SourceRegistry.ts`).
   - **Next.js App Router files:** Framework conventions (`page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `route.ts`).
4. **Thin Route & Page Layers:**
   - `src/app/**/page.tsx` and `src/app/api/**/route.ts` stay thin: parse params/inputs, invoke `src/services/*`, and render components or return typed JSON.
   - Business logic, DB queries, validation, and data normalization never live inside UI components or API route files.

---

## 2. Documentation Layout (`docs/`)

No loose `.md` files in `docs/` root; every document belongs in one of three dedicated folders:

```text
docs/
├── architecture/                        # Cross-cutting technical & structural specs
│   ├── folder-structure.md              # This file (directory & modularity standards)
│   └── data-integrity-and-ingestion.md  # Phase 3 prep: 3-entity model, dedup, Source Registry rules
├── categories/                          # Phase 1: One spec per category (01..17)
│   ├── 01-financial-assistance.md
│   ├── 02-housing-assistance.md
│   ├── ...
│   └── 17-other-government-and-community-services.md
└── sections/                            # Phase 2: One spec per global site/workspace section
    ├── 01-navigation-and-category-hub.md
    ├── 02-explore-and-search.md
    ├── 03-opportunity-detail.md
    └── 04-user-workspace.md
```

---

## 3. Application Source Layout (`src/`)

Implemented in **Phase 3** (core) and **Phase 4** (AI & billing), strictly following this modular layout:

```text
src/
├── app/                                 # Next.js 16 App Router (routes & API handlers)
│   ├── (marketing)/                     # Public landing & pricing (Phase 4)
│   ├── (platform)/                      # Discovery & workspace routes
│   │   ├── explore/page.tsx
│   │   ├── for-you/page.tsx
│   │   ├── categories/
│   │   │   ├── page.tsx                 # 17-category hub
│   │   │   └── [slug]/page.tsx          # Individual category view
│   │   ├── opportunities/[slug]/page.tsx
│   │   ├── saved/page.tsx
│   │   ├── downloads/page.tsx
│   │   ├── eligibility/page.tsx
│   │   ├── compare/page.tsx
│   │   ├── alerts/page.tsx
│   │   ├── applications/page.tsx
│   │   ├── profile/page.tsx
│   │   └── subscription/page.tsx        # Phase 4
│   └── api/                             # Thin REST endpoints delegating to src/services/
│       ├── opportunities/
│       ├── categories/
│       ├── workspace/
│       ├── ingestion/
│       ├── ai/                          # Phase 4
│       └── billing/                     # Phase 4
│
├── config/                              # Static typed configuration (never one giant file)
│   ├── categories/                      # One file per category (01..17) + registry index
│   │   ├── index.ts
│   │   ├── 01-financial-assistance.ts
│   │   └── ...
│   ├── audiences/                       # 9 target user role definitions
│   ├── geography/                       # Countries, US states, government levels
│   ├── navigation/                      # Header/sidebar/hub navigation config
│   └── billing/                         # Basic ($9) / Pro ($29) / Premium ($49) plan matrix (Phase 4)
│
├── types/                               # Pure TypeScript types/interfaces by domain
│   ├── opportunity.ts                   # Programme, Opportunity, ServiceProvider & 15 detail fields
│   ├── source-registry.ts               # Free data source registry contracts
│   ├── category.ts                      # Category & typed categorySpecificData contracts
│   ├── workspace.ts                     # Profile, Saved, Compare, Applications, Alerts
│   └── api.ts                           # Filter queries & paginated API response DTOs
│
├── models/                              # Mongoose schemas (strictly 1 model per file)
│   ├── Opportunity.ts
│   ├── ServiceProvider.ts
│   ├── SourceRegistry.ts
│   ├── UserProfile.ts
│   ├── SavedOpportunity.ts
│   ├── TrackedApplication.ts
│   ├── AlertSubscription.ts
│   └── Subscription.ts                  # Phase 4
│
├── lib/                                 # Stateless low-level utilities
│   ├── db/
│   │   └── mongodb.ts                   # Cached Mongoose connection helper
│   ├── http/                            # Rate-limited fetcher, retry policy, robots/ToS helpers
│   ├── validation/                      # Input/schema validators
│   └── formatting/                      # Dates, currency, status labels, slug helpers
│
├── services/                            # All business logic, split by domain
│   ├── opportunities/                   # Querying, filtering, pagination, deduplication
│   ├── verification/                    # Expiry checks & lastVerifiedAt enforcement
│   ├── eligibility/                     # Rule-based matching & required-document builders
│   ├── exports/                         # Report & checklist exports (CSV/PDF/JSON)
│   ├── workspace/                       # Saved, compare, self-tracked applications, alerts
│   ├── ingestion/                       # Free data acquisition engine
│   │   ├── core/                        # Base connector contract, normalizer, deduplicator, runner
│   │   ├── registry/                    # 100+ free source definitions split by agency/level
│   │   ├── connectors/                  # One isolated folder per source (e.g. sam-gov/, grants-gov/, usda/)
│   │   └── category-mappers/            # Per-category categorySpecificData mappers (01..17)
│   ├── ai/                              # Phase 4: 7 AI capabilities (one module each)
│   └── billing/                         # Phase 4: Auth & subscription gating
│
└── components/                          # Presentational & feature-scoped React components
    ├── ui/                              # Reusable primitives (Button, Badge, Card, Modal, Checklist, Table)
    ├── layout/                          # AppShell, Sidebar, Header, Footer, Breadcrumbs
    ├── filters/                         # LocationFilter (Fed/State/County/City), AudienceFilter, StatusFilter
    ├── opportunities/                   # OpportunityCard, DetailHeader, EligibilityPanel, DocsChecklist, StepsTimeline
    ├── categories/                      # CategoryHubGrid, CategoryFilterBar, category-specific subcomponents
    └── workspace/                       # SavedList, CompareTable, ApplicationTracker, AlertManager, ProfileForm
```
