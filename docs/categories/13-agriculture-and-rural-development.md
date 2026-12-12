# Category 13: Agriculture & Rural Development

> **Phase 1 Specification** | Slug: `agriculture-and-rural-development` | Launch Market: **USA (Federal, State, County/Local USDA Service Centers)**  
> **Verification Date:** `2026-11-27` (all endpoints, Grants.gov `AG` `hitCount=68`, `robots.txt` policies, and gateway timeout/TLS observations below were verified live).  
> **Non-Negotiable Boundaries:** Discovery, verified **Grants vs. Loans vs. Cost-Share vs. Disaster Payments** classification, document checklists, county USDA Service Center locators, and direct links to official portals only. Zero paid grant/data providers, zero consultancy, zero application submission on producers' behalf.

---

## 1. Subsections & 3-Level Coverage (Federal, State, County/City & Rural)

Category 13 covers farm grants, agricultural subsidies, FSA farm loans, NRCS conservation & equipment cost-share funding, rural business & rural housing cross-links, rural development infrastructure, and crop/disaster relief across **6 subsections** and all **3 US government levels**.

| Code | Subsection | Level 1 — Federal Coverage | Level 2 — State Coverage (All 50 States + DC) | Level 3 — County & Local Service Center Coverage |
|---|---|---|---|---|
| `13.1` | **Farm Grants & Equipment Assistance** | **USDA AMS** Farmers Market & Local Food Promotion (`FMLFPP` `10.175`), **Organic Certification Cost Share (`OCCSP` `10.171`)**, **Specialty Crop Block Grants (`SCBGP` `10.170`)**; **USDA NIFA** Beginning Farmer & Rancher (`BFRDP` `10.311`), **`2501`** Underserved & Veteran Farmers (`10.443`), **AgrAbility (`10.500`)**; **SARE (`10.215`)** Farmer/Rancher Grants; **USDA VAPG (`10.352`)** & **REAP (`10.868`)** *(solar/equipment/energy)* | State Departments of Agriculture (**50-state `NASDA` directory**): State **SCBGP** subgrants, state beginning-farmer & meat-processing/farm-equipment grants, state **SARE** regional grants (NE/NC/S/W) | County **Soil & Water Conservation Districts (`SWCDs`)** & Extension offices offering local equipment-rental programs (no-till drills, sprayers) & county farm cost-shares |
| `13.2` | **Agricultural Subsidies & Commodity Support** | **USDA FSA** Price Loss Coverage (**`PLC`**) & Agriculture Risk Coverage (**`ARC` `10.113`**), **Dairy Margin Coverage (`DMC`)**, **Marketing Assistance Loans (`MALs`)**, **USDA RMA** Federal Crop Insurance premium subsidies (`Whole-Farm Revenue Protection`, `Micro Farm`) | State crop-insurance premium subsidies (e.g., cover-crop insurance discounts in IA, IL, IN) | Local **County FSA Committees** administering base-acreage & subsidy enrollments |
| `13.3` | **Farm Loans (`FSA`) *(Explicitly Labeled as Loans — Not Grants)*** | **USDA FSA Direct & Guaranteed Farm Loans:** Farm Ownership (`10.407` + Beginning Farmer Down Payment Loans), Farm Operating (`10.406`), **FSA Microloans** (up to `\$50,000`), **FSA Youth Loans** (ages 10–20 up to `\$5,000`), **FSA Emergency Farm Loans (`10.404`)** | State **Aggie Bond** / Beginning Farmer tax-exempt loan programs & state agricultural development finance authorities | County **USDA FSA Farm Loan Officers** at local USDA Service Centers |
| `13.4` | **Conservation Funding (`NRCS` & `CRP`)** | **USDA NRCS:** **EQIP** (`10.912` — funds **high tunnels/hoop houses, irrigation, fencing, solar livestock watering, cover crops**), **CSP** (`10.924`), **ACEP** (`10.931` easements), **RCPP** (`10.932`); **USDA FSA Conservation Reserve Program (`CRP` `10.069`)** | State conservation cost-share funds, state wetland/forest/soil-health incentives | Local **NRCS Service Centers** & county **Conservation Districts** ranking local EQIP/CSP batch applications |
| `13.5` | **Crop & Disaster Relief** | **USDA FSA Disaster Programs:** **ELAP** (`10.091` Livestock/Honeybees/Fish), **LFP** (`10.089` Forage), **LIP** (`10.088` Livestock Indemnity), **TAP** (`10.111` Trees/Vines), **NAP** (`10.451` Noninsured Crop), **ECP** (`10.054` Emergency Conservation), **EFRP** (`10.464` Forest Restoration) | State agricultural disaster-relief & drought-emergency programs, State Secretarial Disaster Designation tracking | **County-Level USDA Secretarial & Presidential Disaster Designations** unlocking Emergency Farm Loans (`10.404`), `LFP`, & `ECP` |
| `13.6` | **Rural Business, Rural Housing & Rural Development** | **USDA RD:** **ReConnect** Rural Broadband (`10.752`), **Community Facilities (`10.766`)** *(Cat. 11)*, **RBDG (`10.351`) / REAP (`10.868`) / VAPG (`10.352`)** *(Cat. 10.6)*, **Section 502/504/515 Rural Housing** *(Cat. 02)* | State Rural Development Councils & state rural broadband/infrastructure grants | Local **USDA RD Area Offices** & county rural utility/co-op funds |

### Three-Entity Data Integrity Mapping (Category 13)
1. **`Programme`:** Ongoing schemes (e.g., *NRCS EQIP*, *CSP*, *CRP*, *FSA Direct/Microloan Farm Loans [Loan]*, *ARC/PLC*, *NAP*, *LFP/LIP/ELAP*, *OCCSP*).
2. **`Opportunity`:** Time-bound cycles & county disaster triggers (e.g., *State NRCS EQIP/CSP Batching Deadlines*, *County USDA Secretarial Disaster Designations* unlocking `Emergency Farm Loans` & `LFP`, *SARE Farmer/Rancher Grant Cycles*, *State SCBGP RFPs*, *Grants.gov `AG` NOFOs*).
3. **`Service Provider`:** County & state offices (e.g., *County USDA Service Centers [FSA + NRCS + RD]*, *County Soil & Water Conservation Districts*, *State Departments of Agriculture*, *Regional SARE Offices*).

### Cross-Category Deduplication Rules
- **Rural Housing (`502`/`504`/`515`) (Cat. 13 vs. Cat. 02):** Owned by **Category 02 (`02.1` / `02.5`)** and surfaced in Cat. 13 (`13.6`) via cross-links without duplicating records.
- **Rural Business (`RBDG` `10.351`) & `REAP` / `VAPG` (Cat. 13 vs. Cat. 10):** `RBDG` lives in **Category 10 (`10.6`)**; `REAP` (`10.868`) & `VAPG` (`10.352`) use one canonical record linked across **Cat. 10.6** and **Cat. 13.1**.
- **Rural Community Facilities (`10.766`) (Cat. 13 vs. Cat. 11):** Owned by **Category 11 (`11.2`)** with cross-links in Cat. 13 (`13.6`).

---

## 2. Exact Free (\$0) Data Sources (Verified Live)

All sources below cost **\$0** for data acquisition. Live checks from `2026-11-27` are documented below.

### A. Verified Public Federal APIs, Feeds & Archives

| Source Name | Live-Verified Endpoint / URL | Auth & Cost | Data Provided for Cat. 13 | Live Check & `robots.txt` / Resilience Notes |
|---|---|---|---|---|
| **USDA FSA Disaster Programs & Secretarial Designations** | Official Portal: `https://www.fsa.usda.gov/programs-and-services/disaster-assistance-program/index` (`200`), FOIA Excel Reading Room (`fsa.usda.gov`), + **Open Consolidated Mirror:** `https://sustainable-fsa.github.io/fsa-disasters/` (`200`, CSV/Parquet 2012–present) | None (`$0`) | County-level USDA Secretarial & Presidential agricultural disaster designations unlocking `LFP`, `ECP`, & Emergency Loans | **Both `fsa.usda.gov` disaster portal & `sustainable-fsa.github.io/fsa-disasters/` HTTP 200 live-verified**. |
| **USDA AMS Grants (`SCBGP` & `FMLFPP`)** | `https://www.ams.usda.gov/services/grants/scbgp` (`200`), `/fmpp`, `/lfpp` | None (`$0`) | Specialty Crop Block Grant state contacts & Farmers Market/Local Food Promotion programs | **HTTP 200 live-verified**. |
| **USDA SARE (`sare.org` & `projects.sare.org`)** | `https://www.sare.org/` (`200`) & `https://projects.sare.org/` (`200`) | None (`$0`) | Regional Farmer/Rancher, Research, & Sustainable Ag grant calls and funded project database | **Both HTTP 200 live-verified**. `sare.org/robots.txt` (`200`, `Disallow:` empty, `sitemap_index.xml`). |
| **USDA NASS Quick Stats API** | `https://quickstats.nass.usda.gov/api` (`200`; `GET /api/api_GET/`) | Free email-registered API key (`$0`) | County/state crop, livestock, & Census of Agriculture context (max 50,000 rows/query) | **HTTP 200 live-verified**. |
| **Grants.gov Public API (`AG` Category)** | `POST https://api.grants.gov/v1/api/search2` with `{"fundingCategories":"AG","oppStatuses":"posted|forecasted"}` & `fetchOpportunity` | None (`$0`) | **68 active/forecasted Agriculture NOFOs** (including USDA NIFA, AMS, RD, NRCS) | **HTTP 200 live-verified** (`hitCount: 68` on `2026-11-27`). *(Note: use `"fundingCategories":"AG"` or specific sub-agency codes like `"USDA-NIFA"`, not `"USDA"`.)* |
| **SAM.gov, Data.gov v4, OpenFEMA** | SAM.gov ALN API/Extracts (`10.912`, `10.924`, `10.069`, `10.406`, `10.407`, `10.170`, `10.175`, `10.311`, `10.089`, `10.091`, `10.451`, `10.868`, `10.352`); Data.gov `USDA Service Center Locator` CSV | None / Free key (`$0`) | Authoritative USDA programme metadata & county USDA Service Center address tables | Live-verified in Cat. 01; **no scraping SAM.gov**. |

### B. Gateway Timeout / WAF Resilience Notes (Live Caught)
- **`offices.sc.egov.usda.gov/locator/app`** returned **`504 Gateway Timeout`**, **`nrcs.usda.gov/.../eqip...`** timed out, **`farmers.gov/...`** closed connection, and **`gis.apfo.usda.gov`** closed TLS in bare script tests.
- **Ingestion Strategy:** Do **not** depend on fragile live scraping of `offices.sc.egov.usda.gov` or `nrcs.usda.gov`. Instead, ingest the static/updated **USDA Service Center Locator CSV** via **Data.gov v4**, ingest disaster counties via **`sustainable-fsa.github.io/fsa-disasters/`** + FSA Excel downloads + **OpenFEMA**, ingest grant calls via **Grants.gov (`AG`)** + **SARE**, and link directly to `offices.sc.egov.usda.gov/locator/app` & `farmers.gov`.

### C. State & County Free Sources (50-State + Local)
1. **50-State Departments of Agriculture:** Seeded via **NASDA** (`https://www.nasda.org/robots.txt` -> `200`, `Disallow:` empty, `sitemap_index.xml`) for state `SCBGP` subgrants, state beginning-farmer grants, and state ag-equipment cost-shares.
2. **County Soil & Water Conservation Districts (`SWCDs`) & State Open Data:** Discovered via Data.gov v4 & Socrata Discovery (`api.us.socrata.com/api/catalog/v1`).

---

## 3. What Data to Display (Standard + Category 13 Fields)

### Standard Fields + Category 13 `categorySpecificData` Contract

```ts
export interface AgricultureRuralSpecificData {
  subsection:
    | 'farm_grants_equipment'
    | 'agricultural_subsidies'
    | 'fsa_farm_loans'
    | 'nrcs_conservation_crp'
    | 'crop_disaster_relief'
    | 'rural_business_housing_development';
  fundingInstrument:          // Mandatory distinction: Grants vs. Cost-Share vs. Loans vs. Disaster Indemnity
    | 'grant'
    | 'cost_share_reimbursement'
    | 'loan'
    | 'disaster_indemnity_payment'
    | 'price_or_revenue_subsidy'
    | 'easement_payment'
    | 'crop_insurance_subsidy';
  assistanceListingNumber?: string; // e.g. "10.912" (EQIP), "10.924" (CSP), "10.406", "10.407", "10.089"
  eligibleProducerTypes?: Array<
    | 'beginning_farmer_under_10_yrs'
    | 'veteran_farmer'
    | 'historically_underserved_producer'
    | 'small_or_urban_farm'
    | 'specialty_crop_or_organic'
    | 'livestock_dairy_producer'
    | 'forest_landowner'
    | 'rural_cooperative_or_youth'
  >;
  farmProgramRequirements?: {
    requiresFsaFarmNumber?: boolean; // Critical! Most FSA/NRCS programs require obtaining a free Farm/Tract Number at county FSA office
    requiresConservationPlan?: boolean;
    requiresAgiCapCompliance?: boolean; // USDA $900k AGI limit (Form CCC-941)
    requiresHelWcCompliance?: boolean;  // Highly Erodible Land & Wetland Conservation (AD-1026)
    repaymentRequired: boolean;         // ALWAYS true for FSA Direct/Operating/Microloans
    matchOrCostSharePercent?: string;   // e.g. "50%–75% cost-share (up to 90% for beginning/underserved in EQIP)"
  };
  countyDisasterContext?: {
    designationType?: 'secretarial_disaster' | 'presidential_major_disaster' | 'drought_monitor_trigger';
    designatedCounties?: string[];
    contiguousCountiesEligible?: boolean; // Critical FSA rule: contiguous counties often qualify for Emergency Loans!
  };
  crossCategoryRef?: {
    category: string;                   // e.g. "02" (Rural Housing), "10" (Rural Business RBDG/REAP/VAPG), "11" (Community Facilities)
    note: string;
  };
}
```

### Standard Required Documents Checklist Patterns (Category 13)
- **USDA NRCS (`EQIP`, `CSP`, `ACEP`) & FSA Conservation (`CRP`):** **FSA Farm & Tract Number** (obtained free from local county USDA Service Center), farm deed or written multi-year lease, **`AD-1026`** (Highly Erodible Land/Wetland compliance), **`CCC-941`** (AGI Certification), **`CCC-902`** (Farm Operating Plan), direct deposit form (`SF-3881`).
- **USDA FSA Farm Loans (`Direct`, `Microloan`, `Emergency`):** 3 years farm production & financial records (or business plan/mentor plan for Beginning/Microloans), 3 years tax returns, balance sheet & cash-flow budget, FSA credit/denial verification (for direct loans), county disaster designation verification (for Emergency Loans `10.404`).
- **USDA Competitive Farm Grants (`VAPG`, `REAP`, `SARE`, `SCBGP`):** `SAM.gov` UEI (for org/business grants like VAPG/REAP; note individual SARE Farmer grants often exempt from SAM UEI—check solicitation), project narrative, matching funds commitment, feasibility study (for larger VAPG working-capital/processing grants).

---

## 4. Where & How to Display It

### A. Category 13 Hub & Listing Cards
- **Location:** `/categories/agriculture-and-rural-development` and Category 13 results in `/explore`.
- **Card Anatomy:**
  1. **Top Badge Row:** `EntityType` + `SourceClassification` + **Instrument Badge** (`Cost-Share`, `Farm Grant`, `FSA Loan — Repayment Required`, `Disaster Payment`, `Subsidy`) + `Status` (`Ongoing`, `Batch Deadline Open`, `Disaster Trigger Active`).
  2. **Header:** Programme / Grant Name + Agency (`USDA NRCS`, `USDA FSA`, `USDA AMS`, `SARE`, `State Dept. of Ag`) + Geography (`National`, `State`, `County-Designated`).
  3. **Farm Snapshot Strip:** Cost-Share / Loan Limit (e.g., *"Up to 75%–90% cost-share (EQIP)"*, *"Up to \$50k FSA Microloan"*), Priority Farmer tags (`Beginning Farmer`, `Veteran`, `Organic/Specialty Crop`), and **`FSA Farm Number Required`** pill.
  4. **Footer:** `Last Verified: YYYY-MM-DD` + Actions (`Save`, `Compare`, `Track`, `Official Portal ↗`).

### B. Category 13 Filter Controls
1. **Location Cascade:** Country (`US`) → State (`All 50 + DC`) → **County** (essential because FSA disaster designations and NRCS EQIP ranking pools are county-scoped!).
2. **Subsection Chips:** `Farm Grants & Equipment`, `Subsidies & Crop Support`, `FSA Farm Loans`, `Conservation (NRCS / CRP)`, `Crop & Disaster Relief`, `Rural Development`.
3. **Producer Profile Filter:** `Beginning Farmer (<10 yrs)`, `Small / Urban Farm`, `Livestock & Dairy`, `Specialty Crop / Organic`, `Veteran Farmer`, `Non-Farming Rural Landowner`.
4. **Instrument Filter:** `Grants & Cost-Share Only (No Loans)`, `FSA Loans Only`, `Active County Disaster Relief Only`, `Hide Closed`.

### C. Opportunity / Programme Detail Page (`/opportunities/[slug]`)
1. **Hero & County-First Step Banner:** Highlights whether the producer must first **establish a free FSA Farm & Tract Number** at their county USDA Service Center (prevents wasted applications!), `Last Verified` date, and **"Apply / Visit Official Portal ↗"** CTA.
2. **Disaster County & Contiguous County Checker:** On FSA disaster pages (`ELAP`, `LFP`, `Emergency Loans`), shows designated and eligible contiguous counties from `sustainable-fsa` / OpenFEMA.
3. **Local USDA Service Center & State Ag Panel:** Displays nearest county USDA Service Center (`FSA` / `NRCS` / `RD`) + state Department of Agriculture (`NASDA`) + regional `SARE` office.
4. **Interactive Required-Documents Checklist & Cross-Links:** Interactive checkable USDA forms (`AD-1026`, `CCC-941`, `CCC-902`) + cross-links to **Cat. 02** (Rural Housing `502/504`), **Cat. 10.6** (Rural Business `RBDG`/`REAP`/`VAPG`), and **Cat. 11** (`Community Facilities`).
