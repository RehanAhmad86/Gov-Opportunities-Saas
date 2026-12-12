# Category 10: Business Grants & Funding

> **Phase 1 Specification** | Slug: `business-grants-and-funding` | Launch Market: **USA (Federal, State, County/City)**  
> **Verification Date:** `2026-11-27` (all endpoints, 2026 SBIR/STTR reauthorization details, `robots.txt` policies, and WAF/DNS notes below were verified live).  
> **Non-Negotiable Boundaries:** Discovery, verified **Loans vs. Grants vs. Tax Credits** classification, document checklists, free SBA resource-partner locators, and direct links to official portals only. **Zero RFP/grant-writer consultancy, zero consultant lead-routing, zero application submission on users' behalf, zero paid grant databases (no Candid).**

---

## 1. Subsections & 3-Level Coverage (Federal, State, County/City)

Category 10 covers small business grants, startup & innovation funding (`SBIR`/`STTR`), **SBA loan programmes *(explicitly distinguished from grants)***, expansion & technical assistance, business tax incentives, and rural business grants across **6 subsections** and all **3 US government levels**.

| Code | Subsection | Level 1 — Federal Coverage | Level 2 — State Coverage (All 50 States + DC) | Level 3 — County, City & Local Coverage |
|---|---|---|---|---|
| `10.1` | **Small Business & Startup Grants** | **Grants.gov** small-business-eligible federal grants (`SBA STEP 59.061` export grants, `SBA FAST 59.058`, `DOC EDA 11.300`, `MBDA`); *(Note: SBA directly clarifies it does **not** issue general startup grants—direct federal grants live on Grants.gov)* | State economic development & small-business startup/export grants (e.g., state **STEP** export reimbursements, state commercialization/seed grants) | Municipal & county storefront/facade improvement grants, local microbusiness recovery grants, downtown revitalization grants |
| `10.2` | **SBIR / STTR Innovation Funding** | **SBIR / STTR ("America's Seed Fund")** across 11 federal agencies (`DoD, HHS/NIH, NSF, DOE, NASA, USDA, DHS, DOC, DOT, ED, EPA`) — **2026 Status:** Reauthorized on **April 13, 2026 (`S. 3971`) through Sept 30, 2031** (adds up to `\$30M` Phase II strategic breakthrough tier, tightened foreign risk screening, & FY2027 submission caps) | State **SBIR/STTR Phase 0 & Phase I/II Matching Grants** (e.g., NC, KY, VA, CO, MA, NY, WI state SBIR match funds) | University/regional SBIR/STTR accelerator cohorts (`SBA FAST` & `APEX Accelerators`) |
| `10.3` | **SBA Loan Programmes *(Explicitly Labeled as Loans — Not Grants)*** | **SBA 7(a)** Loans, **SBA 504** Fixed-Asset Loans, **SBA Microloans** (`59.046` up to `\$50,000` via nonprofits), **SBA Disaster Loans (`59.008` — physical/EIDL for declared disasters)**; **US Treasury SSBCI (`21.031`)** Loan Guarantees, Collateral Support, Loan Participation, Capital Access & Venture Equity | **State SSBCI 2.0 Capital Programs** (all 50 states + DC — venture capital, loan guarantees, collateral support, CAPs via `home.treasury.gov`), state small-business revolving loan funds | County/city `CDBG` & `EDA` Revolving Loan Funds (`RLFs`), local CDFI microlenders (`cdfifund.gov`), SBA Microloan intermediaries |
| `10.4` | **Expansion Support & Free Technical Assistance** | **SBA Resource Partners:** `SBDCs` (Small Business Development Centers), `WBCs` (Women's Business Centers), `VBOCs` (Veterans Business Outreach Centers), `SCORE`; **NIST MEP (`11.611`)** Manufacturing Centers; **DOC MBDA** Business Centers | State Commerce / Economic Development expansion & workforce training grants *(incumbent worker training like CA ETP / OH TechCred cross-linked to Cat. 08)* | Local municipal business permit navigators, county SBDC / SCORE / APEX Accelerator counseling offices |
| `10.5` | **Business Tax Incentives** | **IRS Work Opportunity Tax Credit (`WOTC`)**; **IRS R&D Tax Credit (`Form 6765` / payroll offset for startups)**; **IRS Disabled Access Credit (`Form 8826`)**; **CDFI New Markets Tax Credit (`NMTC`)**; **Opportunity Zones** | State R&D tax credits, state job-creation / enterprise-zone tax credits, state angel/seed investor tax credits, state film/clean-manufacturing tax incentives | Municipal property-tax abatements, local enterprise zones & Opportunity Zone tracts |
| `10.6` | **Rural Business Grants** | **USDA Rural Business Development Grants (`RBDG` `10.351`)**, **USDA Rural Energy for America Program (`REAP` `10.868` — grants & loan guarantees)**, **USDA Value-Added Producer Grants (`VAPG` `10.352`)**, **USDA RISE (`10.755`)** | State rural economic development & agricultural value-added business grants | Rural county economic development boards & USDA RD local offices |

### Three-Entity Data Integrity Mapping (Category 10)
1. **`Programme`:** Ongoing schemes (e.g., *SBA 7(a)/504/Microloan [Loan]*, *SBA Disaster Loans [Loan]*, *State SSBCI Capital Programs*, *State STEP Export Grants*, *IRS WOTC*, *IRS R&D Credit*, *NIST MEP*).
2. **`Opportunity`:** Time-bound solicitations & grant rounds (e.g., *SBIR/STTR Agency Solicitations*, *USDA REAP / VAPG / RBDG Cycles*, *State/Municipal Small Business & Facade Grant Rounds*, *Grants.gov EDA/MBDA/SBA NOFOs*).
3. **`Service Provider`:** Free technical-assistance & lending intermediaries (e.g., *SBDC*, *WBC*, *VBOC*, *SCORE Chapter*, *NIST MEP Center*, *SBA Microloan Intermediary / CDFI*).

### Cross-Category Deduplication Rules
- **Loans vs. Grants Enforcement (Internal Integrity):** Every Category 10 record MUST carry `fundingInstrument: 'grant' | 'loan' | 'loan_guarantee' | 'equity_investment' | 'tax_credit' | 'free_advisory'` so **loans are never shown when the user filters for grants**.
- **USDA Farm / Conservation Grants (Cat. 10 vs. Cat. 13):** Pure farm production/conservation grants (`FSA`, `NRCS`, `Crop Disaster`) live in **Category 13**; non-farm rural small business grants (`RBDG`) live in **Category 10 (`10.6`)**, while dual-eligible `REAP` & `VAPG` are canonicalized with cross-links across Cat. 10 & Cat. 13.
- **Employer Workforce Training Grants (Cat. 10 vs. Cat. 08):** Employee upskilling grants (`OH TechCred`, `CA ETP`) live in **Category 08** with cross-links here.
- **Veteran-Owned Business Support (`VBOC`, `Vets First`) (Cat. 10 vs. Cat. 16):** Cross-linked cleanly between Cat. 10 (`10.4`) and Cat. 16.

---

## 2. Exact Free (\$0) Data Sources (Verified Live)

All sources below cost **\$0** for data acquisition. Live verification results from `2026-11-27` are documented below.

### A. Verified Public Federal APIs, Feeds & Portals

| Source Name | Live-Verified Endpoint / URL | Auth & Cost | Data Provided for Cat. 10 | Live Check & `robots.txt` / WAF Notes |
|---|---|---|---|---|
| **Grants.gov Public API & XML Extract** | `POST https://api.grants.gov/v1/api/search2` (`eligibilities: "25"` Small Businesses) & `fetchOpportunity` | None (`$0`) | Federal small-business grants, **SBIR/STTR** solicitations, `STEP`, `REAP`, `VAPG`, `RBDG`, `EDA`, `MBDA` funding calls | **HTTP 200 live-verified**. |
| **SAM.gov Assistance Listings API & File Extracts** | `https://api.sam.gov/assistance-listings/v1/search` & File Extracts (`https://sam.gov`) | Free SAM.gov Public API Key (`$0`) | Authoritative metadata for `59.061`, `59.046`, `59.008`, `11.300`, `11.611`, `21.031`, `10.868`, `10.351`, `10.352` | **No scraping SAM.gov** (API/Extracts only). |
| **SBIR.gov Portal & API Docs** | Docs: `https://www.sbir.gov/api` (`200`); REST endpoints documented at `https://api.www.sbir.gov/public/api/solicitations` & `/awards` | None (`$0`) | Federal SBIR/STTR solicitations & award history | `sbir.gov/api` & `sbir.gov/robots.txt` **HTTP 200 live-verified**. **WAF Note:** `api.www.sbir.gov/public/api/*` returned **`403 Forbidden`** in bare test—use `Grants.gov search2` as primary live solicitation feed and monitor `sbir.gov/api` maintenance/access status. |
| **SBA Portals & Developer Hub** | `https://www.sba.gov/local-assistance` (`200`), `https://www.sba.gov/funding-programs/loans` (`200`), `https://developer.sba.gov/` (`200`) | None (`$0`) | SBA loan programs (`7(a)`, `504`, Microloan, Disaster) & SBDC/WBC/SCORE/VBOC directories | **All 3 HTTP 200 live-verified**. `sba.gov/robots.txt` (`200`, `sitemap_index.xml`, `Disallow: /*?s=`). *(Note: legacy `/api/content/search/*.json` paths closed connection—use `sba.gov` sitemaps & official partner links.)* |
| **US Treasury SSBCI (`21.031`)** | `https://home.treasury.gov/policy-issues/small-business-programs/state-small-business-credit-initiative-ssbci` (`200`) | None (`$0`) | All 50-state + DC/Tribal SSBCI capital & technical assistance program summaries | **HTTP 200 live-verified**. *(Note: `/list-of-ssbci-capital-programs-and-contacts` subpath returned `404`—navigate from the main SSBCI hub.)* |
| **CDFI Fund (`cdfifund.gov`)** | `https://www.cdfifund.gov/` (`200`) & CDFI ArcGIS Hub (`NMTC` census tracts) | None (`$0`) | Certified CDFIs, NMTC allocatees, and low-income census-tract eligibility | **HTTP 200 live-verified**. `robots.txt` (`200`, `Disallow: /search/`, `Disallow: /index.json`, `sitemap.xml`). *(Note: `/research-data/data-releases` returned `404`.)* |
| **IRS Business Tax Credits** | `https://www.irs.gov/businesses/small-businesses-self-employed/work-opportunity-tax-credit` (`200`) & `https://www.irs.gov/forms-pubs/about-form-6765` (`200`, R&D Credit) | None (`$0`) | Official WOTC target-group rules & Form 6765 R&D Credit guidelines | **Both HTTP 200 live-verified**. *(Caught `404` on `/research-credit`.)* |
| **OpenFEMA + SBA Disaster Declarations** | OpenFEMA `DisasterDeclarationsSummaries` (`200`) + SBA Disaster Loan cross-references | None (`$0`) | Triggers business physical/EIDL disaster loan eligibility windows by county | **HTTP 200 live-verified**. |

### B. State, County & City Free Sources (50-State + Local)
1. **50-State Economic Development & SSBCI Portals:** Curated from `home.treasury.gov/.../state-small-business-credit-initiative-ssbci` + official state Commerce/Economic Development `.gov` portals + `usa.gov/state-local-governments`. *(Note: `mbda.gov` returned `403`, `www.eda.gov` failed local DNS resolution, `commerce.gov` returned `403`—ingest EDA/MBDA via `Grants.gov` & `SAM.gov`.)*
2. **Municipal Business Grants & Facade/RLF Datasets:** Socrata Discovery API (`GET https://api.us.socrata.com/api/catalog/v1?q=small+business+grant`, `200`) + Data.gov v4 (`api.gsa.gov/technology/datagov/v4/search`).

---

## 3. What Data to Display (Standard + Category 10 Fields)

### Standard Fields + Category 10 `categorySpecificData` Contract

```ts
export interface BusinessGrantsFundingSpecificData {
  subsection:
    | 'small_business_startup_grants'
    | 'sbir_sttr_innovation'
    | 'sba_loan_programmes'
    | 'expansion_technical_assistance'
    | 'business_tax_incentives'
    | 'rural_business_grants';
  fundingInstrument:          // Mandatory clear badge distinguishing grants from loans
    | 'grant'
    | 'loan'
    | 'loan_guarantee'
    | 'equity_or_venture_ssbci'
    | 'tax_credit_or_abatement'
    | 'free_advisory_counseling';
  assistanceListingNumber?: string; // e.g. "59.061", "59.046", "10.868", "10.351", "21.031"
  eligibleBusinessTypes: Array<
    | 'startup_pre_revenue'
    | 'microbusiness_under_10_employees'
    | 'small_business_sba_size'
    | 'rural_small_business'
    | 'rd_deep_tech_sbir'
    | 'manufacturer'
    | 'exporter'
    | 'disaster_affected_business'
  >;
  capitalTerms?: {
    minAmountUsd?: number;
    maxAmountUsd?: number;
    requiresMatchOrCostShare?: boolean; // e.g. REAP grants often require matching funds; VAPG 1:1 match
    matchPercent?: number;
    repaymentRequired: boolean;         // ALWAYS true for loans, false for grants
    interestRateOrGuaranteeNote?: string;
  };
  compliancePrerequisites?: {
    requiresSamUei?: boolean;           // Mandatory for federal grants & SBIR/STTR!
    requiresGrantsGovAccount?: boolean;
    sbirPhase?: 'phase_i' | 'phase_ii' | 'phase_ii_breakthrough' | 'sttr_academic_partner';
    ruralEligibilityCheckRequired?: boolean; // USDA REAP/RBDG
  };
  crossCategoryRef?: {
    category: string;                   // e.g. "08" (Employer Training), "11" (Nonprofits), "13" (Ag/Farms), "16" (VBOC Veterans)
    note: string;
  };
}
```

### Standard Required Documents Checklist Patterns (Category 10)
- **Federal Grants & SBIR/STTR (`Grants.gov`, `REAP`, `VAPG`, `STEP`):** Active **`SAM.gov` Unique Entity Identifier (`UEI`)** & CAGE/registration (free—never pay third-party SAM registration fees!), `EIN`, `Grants.gov` Workspace account, project narrative/commercialization plan, budget (`SF-424`), matching-funds commitment letter (if match required, e.g., VAPG/REAP), foreign-ownership disclosure (mandatory under 2026 SBIR/STTR reauthorization).
- **SBA Loans & SSBCI (`7(a)`, `504`, `Microloan`, `Disaster`):** Business plan & financial projections, 2–3 years business & personal tax returns, YTD P&L & balance sheet, personal financial statement (`SBA Form 413`), business license/articles of organization, collateral schedule.
- **Business Tax Credits (`WOTC`, `R&D Form 6765`):** `IRS Form 8850` pre-screening submitted within 28 days of hire (critical deadline for WOTC!), `Form 6765` QRE documentation (for R&D credit).

---

## 4. Where & How to Display It

### A. Category 10 Hub & Listing Cards
- **Location:** `/categories/business-grants-and-funding` and Category 10 results in `/explore`.
- **Card Anatomy (Zero Loan/Grant Ambiguity):**
  1. **Top Badge Row:** `EntityType` + `SourceClassification` + **Prominent Instrument Badge** (`GRANT — No Repayment` in green vs. `LOAN — Repayment Required` in amber vs. `TAX CREDIT` vs. `FREE ADVISORY`) + `Status`.
  2. **Header:** Programme / Solicitation Title + Agency (`SBA`, `DoD/NIH/NSF SBIR`, `USDA RD`, `Treasury SSBCI`, `State Commerce`, `City EDC`) + Geography Level.
  3. **Business Snapshot Strip:** Amount Range (`Up to $50k Microloan`, `Phase I/II/Breakthrough SBIR`), Match Requirement tag (`No Match` vs. `Match Required`), and **`SAM.gov UEI Required`** pill.
  4. **Footer:** `Last Verified: YYYY-MM-DD` + Actions (`Save`, `Compare`, `Track`, `Official Portal ↗`).

### B. Category 10 Filter Controls
1. **Funding Instrument Toggle (Top-Level Mandatory Filter):** `All`, `Grants Only (Non-Repayable)`, `SBA & SSBCI Loans Only`, `Tax Credits`, `Free Advisory (SBDC / SCORE / MEP)`.
2. **Location Cascade:** Country (`US`) → State (`All 50 + DC`) → County / City / Rural Eligibility toggle.
3. **Subsection & Business Stage Chips:** `Startup / Pre-Revenue`, `Small Business Grants`, `SBIR / STTR`, `Loans & Capital`, `Tax Incentives`, `Rural Business`, `Export / Manufacturing`.
4. **Prerequisite Filter:** `No Matching Funds Required`, `No SAM.gov UEI Required (Local/State/Loans)`, `Hide Closed`.

### C. Opportunity / Programme Detail Page (`/opportunities/[slug]`)
1. **Hero & Instrument Clarity Banner:** Explicitly states `Grant` vs. `Loan` vs. `Tax Credit`, highlights whether **`SAM.gov` UEI** or **matching funds** are required (plus warning that `SAM.gov` registration is **100% free**), `Last Verified` date, and **"Apply on Official Portal ↗"** CTA. *(Strictly NO "Request Grant Writer / Consultant" button.)*
2. **Terms & Match Matrix:** Shows funding ceiling, repayment status, cost-share/match %, and 2026 SBIR/STTR compliance notes where applicable.
3. **Free Local Technical Assistance Panel:** Surfaces nearby `SBDC`, `WBC`, `VBOC`, `SCORE`, and `NIST MEP` centers from SBA/NIST for free business-plan & financial-readiness help (distinct from prohibited paid consultancy).
4. **Interactive Required-Documents Checklist & Cross-Links:** Interactive checkable docs + cross-links to **Cat. 08** (employer training grants), **Cat. 11** (nonprofit grants), **Cat. 13** (agriculture/farms), and **Cat. 16** (veteran business support).
