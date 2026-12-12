# FindGovAid — Verified Eligibility Calculators & Live Lookup Blueprint (`/calculators`)

> **Build Standard:** Every calculator, screener, and live lookup tool on `/calculators` MUST derive all statutory thresholds strictly from verified `.gov` official sources (`ASPE`, `IRS`, `SSA`, `CMS/Medicare`, `USDA FNS`, `Ed.gov`, `FEMA`, `VA`, `NREL`, `BLS`) and document exact formulas before implementation.  
> **Non-Negotiable Boundaries:**
> - **Estimates Only:** Display a clear notice that calculator outputs are pre-screening estimates; official federal/state agencies make all final eligibility and benefit determinations.
> - **No Expired Credit Misrepresentation:** Clearly mark terminated programs (e.g., IRS `25C`/`25D` terminated after `2025-12-31`, `30D` terminated after `2025-09-30`, FCC ACP ended `2024-06-01`).
> - **Zero Consultancy:** Direct `.gov` links only—never collect fees or file applications on users' behalf.

---

## 1. Calculator Suite Inventory

| ID | Calculator / Tool | Spec Doc | Backend Endpoint | Primary `.gov` Authorities |
|---|---|---|---|---|
| `01A` | **2026 Household FPL & Safety-Net Checker** | [01-household-fpl-and-eitc.md](./01-household-fpl-and-eitc.md) | `GET /api/cat-01/fpl` | HHS ASPE 2026 Guidelines, USDA FNS, FCC USAC, CMS |
| `01B` | **2026 IRS EITC Estimator** | [01-household-fpl-and-eitc.md](./01-household-fpl-and-eitc.md) | `GET /api/calculators/eitc` | IRS Rev. Proc. 2025-32 |
| `02` | **Senior Benefits, Medicare Part B / IRMAA & `$6,000` OBBBA Estimator** | [02-senior-medicare-and-obbba.md](./02-senior-medicare-and-obbba.md) | `GET /api/cat-15/quick-check` | SSA (2026/2027 COLA & SSI), CMS (2026/2027 Part A/B & IRMAA), IRS Sch. 1-A |
| `03` | **Disability (`ABLE <46`, SGA) & Veterans (`VA Rating` / `GI Bill GIDS`)** | [03-disability-sga-able-and-va.md](./03-disability-sga-able-and-va.md) | `GET /api/cat-16/gids-screener` | SSA SGA 2026/2027, ABLE Age Adjustment Act, VA GIDS v1 |
| `04A` | **College Cost, Net Price & 2026–27 Pell Estimator** | [04-education-pell-scorecard-and-energy-ev.md](./04-education-pell-scorecard-and-energy-ev.md) | `GET /api/cat-07/scorecard-lookup` + Pell Estimator | Ed.gov Dear Colleague `GEN-26-01`, College Scorecard API |
| `04B` | **ZIP Utility Rates, EV Chargers & State Rebate Lookup** | [04-education-pell-scorecard-and-energy-ev.md](./04-education-pell-scorecard-and-energy-ev.md) | `GET /api/cat-05/utility-lookup` & `/api/cat-06/station-utility-lookup` | NREL Utility Rates v3, NREL AFDC Stations v1, IRS OBBBA status |
| `05` | **County FEMA Disaster (`IHP`), CPSC Recalls, State OEM & UI Snapshot** | [05-disaster-ihp-and-recalls.md](./05-disaster-ihp-and-recalls.md) | `GET /api/cat-17/disaster-recall-lookup` & `/api/cat-12/bls-rates` | OpenFEMA v2, CPSC SaferProducts REST API, NAUPA, BLS Public API |

---

## 2. Shared UX & Architecture Rules for `/calculators`

1. **Dedicated Route:** `src/app/calculators/page.tsx` + `loading.tsx`, using Cache Components `connection()` + `<Suspense>` for fast initial SSR without blocking on slow external APIs.
2. **Transparent Output Card Structure:** Every calculator panel renders:
   - **Primary Verdict / Estimated Amount** (large accessible typography, plain-English status pill: `Likely Eligible`, `Phased Out`, `Excluded`, `Live API Result`)
   - **Formula & Threshold Breakdown** ("Why this result?" with exact statutory thresholds shown cleanly)
   - **Verified `.gov` Source Citation Badges**
   - **Matched MongoDB Atlas Programs** (fetched alongside or linked directly into `/opportunities/[slug]` and the relevant category page)
3. **Full Responsive Support:**
   - Top horizontal calculator switcher pills (`no-scrollbar overflow-x-auto`) on mobile and clean grid/tabs on desktop (`320px` through `1440px+`).
   - Zod validation (`src/lib/validation/`) enforcing strict bounds on every query parameter before computation.
