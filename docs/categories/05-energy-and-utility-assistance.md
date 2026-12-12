# Category 05: Energy & Utility Assistance

> **Phase 1 Specification** | Slug: `energy-and-utility-assistance` | Launch Market: **USA (Federal, State, County/City & Utility Territory)**  
> **Verification Date:** `2026-11-27` (all APIs, `robots.txt` policies, DNS/HTTP statuses, and 2026 legislative expirations below were verified live).  
> **Non-Negotiable Boundaries:** Discovery, verified income/AMI/FPL eligibility, document checklists, local utility/CAA locators, and direct links to official portals only. Zero consultancy/lead-routing, zero application submission on users' behalf, zero paid data providers.  
> **Critical 2026 Accuracy Rule:** Never publish expired federal incentives as open—specifically **IRS Sections 25C & 25D** (expired Dec 31, 2025) and federal **LIHWAP** (ended Mar 31, 2024).

---

## 1. Subsections & 3-Level Coverage (Federal, State, County/City)

Category 05 covers solar/clean-heat incentives, ongoing heating & cooling bill assistance, Weatherization (WAP), Home Energy Rebates (HOMES/HEAR), utility/telecom bill discounts, and appliance rebates across **5 subsections** and all **3 US government levels** (plus regulated/municipal utility territories).

| Code | Subsection | Level 1 — Federal Coverage | Level 2 — State Coverage (All 50 States + DC) | Level 3 — County, City & Utility Coverage |
|---|---|---|---|---|
| `05.1` | **Solar Incentives & Tax Credits** | **USDA REAP** (Rural Energy for America — cross-linked to Cat. 10/13 for rural businesses/farms); **DOE Solar for All** (state/tribal low-income residential solar grants); *(Note: **IRS Section 25D** 30% Residential Clean Energy Credit expired **Dec 31, 2025** — mark `closed` for 2026 installs; prior-year Form 5695 carryforward note only)* | State residential solar tax credits, **SRECs / Solar Renewable Energy Certificates**, state net-metering & community solar programs, state green-bank low-income solar financing | Municipal & co-op electric utility solar/battery rebates, county property-tax exemptions for solar, municipal community solar subscriptions |
| `05.2` | **Electricity, Gas, Water & Telecom Bill Assistance** | **HHS LIHEAP** (`93.568` — regular seasonal heating & cooling bill assistance; *crisis shutoff intervention cross-linked with Cat. 01.5*); **FCC Lifeline** (`$9.25/mo` phone/internet discount via USAC); *(Note: Federal **LIHWAP** water assistance ended **Mar 31, 2024** & **ACP** ended in 2024 — mark `closed`)* | State LIHEAP portals (all 50 states + DC), state utility shutoff-protection & percentage-of-income payment plans (**PIPP**, e.g., OH, IL, NJ, PA, CA CARE/FERA), state telecom Lifeline supplements | County **Community Action Agencies (CAAs)** handling LIHEAP intake, municipal electric/gas/water utility hardship & arrearage forgiveness funds (`211` supplementary funds labeled `Nonprofit / Community`) |
| `05.3` | **Home Insulation & Weatherization (WAP)** | **DOE Weatherization Assistance Program (`WAP` `81.042`)** (free home insulation, air sealing, furnace repair/replacement up to `200% FPL` or categorical LIHEAP/SSI/SNAP eligibility); LIHEAP Weatherization set-aside | State Energy / Housing Offices administering WAP formula allocations across all 50 states + DC (`energy.gov/scep/wap/...`) | Local county/regional **WAP Subgrantees & Community Action Agencies** conducting free home energy audits & installations *(waitlist status tracked per local provider)* |
| `05.4` | **Energy Efficiency & Heat Pump / Appliance Rebates** | **DOE Home Energy Rebates (`HOMES` IRA Sec. 50121 & `HEAR` IRA Sec. 50122)**; **ENERGY STAR** Certified Products & Rebate Finder; *(Note: **IRS Section 25C** Energy Efficient Home Improvement Credit expired **Dec 31, 2025** — mark `closed` for 2026 installs)* | State Energy Office **HOMES** (up to `$8,000` modeled/measured whole-home) & **HEAR** (up to `$14,000` LMI point-of-sale heat pumps/electrical panels/insulation for `<80%` and `80–150% AMI`) programs, state efficiency trusts (e.g., Efficiency Maine, NYSERDA, Focus on Energy, Mass Save) | Municipal utility & rural electric co-op heat pump, smart thermostat, weatherization, and ENERGY STAR appliance rebates |
| `05.5` | **Heating & Cooling Programmes** | **LIHEAP Cooling & Heating Assistance** (`93.568`), **DOE WAP** HVAC safety/efficiency upgrades | State summer cooling / AC unit programs & winter fuel-oil/propane delivery programs | City/county cooling-center & fan/AC distribution programs, local utility emergency furnace repair funds |

### Three-Entity Data Integrity Mapping (Category 05)
1. **`Programme`:** Ongoing schemes (e.g., *LIHEAP Heating/Cooling*, *DOE WAP*, *FCC Lifeline*, *State CARE/FERA/PIPP utility discounts*, *State HOMES & HEAR*, *State Solar Tax Credits*, *Closed Historical: IRS 25C/25D, LIHWAP*).
2. **`Opportunity`:** Time-bound rebate or funding windows (e.g., *State LIHEAP Seasonal Heating/Cooling Application Window*, *State HEAR/HOMES Launch Phase*, *Utility Limited-Time Heat Pump Rebate*, *Grants.gov DOE SEP/Solar NOFOs*).
3. **`Service Provider`:** Local administering entities & utilities (e.g., *County CAA WAP/LIHEAP Office*, *Electric/Gas/Water Utility Provider* identified via NLR Utility Rates API, *Approved HEAR Contractor Network*). Tracks independent `waitlistStatus` (WAP agencies frequently have local waitlists while federal WAP is `ongoing`).

### Cross-Category Deduplication Rules
- **LIHEAP Crisis / Shutoff Relief (Cat. 05 vs. Cat. 01):** Emergency utility shutoff aid lives in **Cat. 01 (`01.5`)** and is cross-linked—not duplicated—in Cat. 05; regular seasonal LIHEAP, utility discounts, WAP, solar, and appliance rebates live in **Cat. 05**.
- **EV & Home Charger Incentives (Cat. 05 vs. Cat. 06):** Vehicle, home EV charger (`EVSE`), and clean-transportation rebates live in **Category 06**, even when sourced from the same DSIRE API.
- **USDA Rural Housing 504 Health/Safety Repairs (Cat. 05 vs. Cat. 02):** Structural home repairs live in **Cat. 02**; energy-efficiency/insulation retrofits live in **Cat. 05**.
- **Agricultural / Small Business Energy Grants (`REAP`) (Cat. 05 vs. Cat. 10 & 13):** Commercial/farm energy grants live in **Cat. 10 / 13** and are cross-linked if relevant.

---

## 2. Exact Free (\$0) Data Sources (Verified Live)

All sources below cost **\$0** for data acquisition. Live DNS, HTTP, WAF, and `robots.txt` checks from `2026-11-27` are documented below.

### A. Verified Public Federal & National APIs (Primary Ingestion)

| Source Name | Live-Verified Endpoint / URL | Auth & Cost | Data Provided for Cat. 05 | Live Check & Policy Notes |
|---|---|---|---|---|
| **NLR (formerly NREL) Developer Utility Rates API v3** | `GET https://developer.nlr.gov/api/utility_rates/v3.json?api_key={key}&lat={lat}&lon={lon}` | Free `api.data.gov` key (`DEMO_KEY` works for testing; `1,000 req/hr`) | Resolves user coordinates/ZIP to exact local **Electric Utility Company ID & Name** (e.g., `company_id`, `utility_name`) so we match municipal/co-op utility rebates accurately | **HTTP 200 live-verified**. **DNS Catch:** Legacy `developer.nrel.gov` failed DNS resolution; use **`developer.nlr.gov`**. |
| **DSIRE (`dsireusa.org`) API & Portal** | Modern REST API: `https://api.dsireusa.org/v1` (`x-api-key` header); Portal: `https://www.dsireusa.org/` & `https://programs.dsireusa.org/system/program` | API requires registered DSIRE key (`x-api-key`); Portal open (`$0`) | Comprehensive US database of federal, state, local, and utility solar, net metering, heat pump, insulation, and efficiency rebates/tax credits | Portal & `programs.dsireusa.org/system/program` **HTTP 200 live-verified**. `dsireusa.org/robots.txt` (`200`) permits crawling with **`Crawl-delay: 10`** + `sitemap_index.xml`. (`api.dsireusa.org/v1` & legacy `/api/v1/getprogramsbydate/` returned `403` without an API key.) |
| **ENERGY STAR Open Data (SODA) & Rebate Finder** | Catalog: `https://data.energystar.gov/data.json`; SODA API: `https://data.energystar.gov/api/views.json`; Rebate Finder: `https://www.energystar.gov/rebate-finder` | None (`$0`) | Qualified efficiency specifications (heat pumps, water heaters, HVAC, appliances) and ZIP-based ENERGY STAR utility rebate lookups | **All 3 endpoints HTTP 200 live-verified**. |
| **US DOE (`energy.gov`) SCEP Portals** | Home Energy Rebates (HOMES/HEAR): `https://www.energy.gov/scep/home-energy-rebate-programs`; WAP: `https://www.energy.gov/scep/wap/weatherization-assistance-program` | None (`$0`) | Official DOE HOMES/HEAR state approval/launch statuses & DOE WAP state coordinator directories | **Both URLs HTTP 200 live-verified** (`energy.gov/robots.txt` `200`). *(Note: `/save/home-energy-rebates` & `/scep/home-energy-rebates` returned `404`—use `/scep/home-energy-rebate-programs`.)* |
| **HHS LIHEAP Performance Management Warehouse** | `https://liheappm.acf.gov/` (`200`) & `https://www.acf.hhs.gov/ocs/map-state-and-territory-contact-listing` | None (`$0`) | State/tribal LIHEAP allocations, state cooling/heating/weatherization components, and state contacts | `liheappm.acf.gov` **HTTP 200 live-verified**. *(Note: `acf.hhs.gov` returned `202` bot-challenge & `liheapch.ncat.org` failed TLS in testing—do not scrape `acf.hhs.gov`.)* |
| **USAC Lifeline (`lifelinesupport.org`)** | `https://www.lifelinesupport.org/` | None (`$0`) | Ongoing federal Lifeline phone/internet bill discount rules & state Lifeline links | **HTTP 200 live-verified** (`robots.txt` `404`). *(Note: `fcc.gov/lifeline-consumers` returned `403` to bare script UA.)* |
| **EIA Open Data API v2** | `GET https://api.eia.gov/v2/` (`https://www.eia.gov/opendata/`) | Free EIA API key (`$0`) | Official state residential electricity & natural gas price context | Free official energy context API. |
| **SAM.gov, Grants.gov, Data.gov v4, Federal Register v1** | SAM.gov ALN API/Extracts (`81.042` WAP, `81.041` SEP, `93.568` LIHEAP); Grants.gov `search2` & `fetchOpportunity`; Data.gov `v4/search` | None / Free key (`$0`) | Federal energy programme metadata, active NOFOs, and annual FPL/income updates | Live-verified in Cat. 01; **no scraping SAM.gov**. |

### B. State, County & Utility Territory Sources (50-State + Local)
1. **State Energy Offices & HOMES/HEAR Trackers:** `energy.gov/scep/home-energy-rebate-programs` + **NASEO** (`naseo.org/robots.txt` `200`, respects disallowed CMS paths) + official state energy office `.gov` portals.
2. **State WAP & CAA Local Intake Network:** `energy.gov/scep/wap/weatherization-assistance-program` (`200`) + **NASCSP** (`nascsp.org/robots.txt` `200`, `wp-sitemap.xml`).
3. **State Public Utility Commissions (PUCs) & Municipal/Co-op Utilities:** Mapped via **DSIRE** (utility-level territory incentives) + **NLR Utility Rates API v3** (`developer.nlr.gov`) + **Socrata Discovery API** (`api.us.socrata.com/api/catalog/v1`) for city/county utility assistance and green rebate datasets.

### C. Supplementary Non-Governmental Resources (`Nonprofit / Community` Only)
1. **Rewiring America (`https://www.rewiringamerica.org/`):** `robots.txt` (`200`, `User-Agent: * / Allow: /`). Useful as a supplementary calculator/reference link (verify API licensing separately; never treat as official government authority).
2. **211 National Data Platform (`https://apiportal.211.org`):** Supplementary local emergency utility/heating charity funds (`Nonprofit / Community`).

---

## 3. What Data to Display (Standard + Category 05 Fields)

### Standard Fields + Category 05 `categorySpecificData` Contract

```ts
export interface EnergyUtilitySpecificData {
  subsection:
    | 'solar_incentives_tax_credits'
    | 'electricity_gas_water_telecom_bill_assistance'
    | 'weatherization_insulation_wap'
    | 'energy_efficiency_heat_pump_appliance_rebates'
    | 'heating_cooling_programmes';
  incentiveMechanism:
    | 'point_of_sale_rebate'
    | 'post_purchase_rebate'
    | 'bill_payment_assistance'
    | 'monthly_rate_discount'
    | 'free_home_retrofit_service'
    | 'tax_credit'
    | 'srec_or_net_metering'
    | 'low_interest_green_loan';
  assistanceListingNumber?: string; // e.g. "81.042" (WAP), "81.041" (SEP), "93.568" (LIHEAP)
  eligibleTechnologies?: Array<
    | 'heat_pump_hvac'
    | 'heat_pump_water_heater'
    | 'insulation_air_sealing'
    | 'electric_panel_wiring'
    | 'induction_stove_dryer'
    | 'solar_pv'
    | 'battery_storage'
    | 'smart_thermostat'
    | 'windows_doors'
    | 'utility_bill_relief'
  >;
  propertyEligibility?: {
    homeownersEligible: boolean;
    rentersEligible: boolean;       // Critical: HEAR, LIHEAP, WAP (with landlord permission), Lifeline apply to renters
    manufacturedHomesEligible?: boolean;
  };
  incomeLimits?: {
    basis: 'fpl_percentage' | 'ami_percentage' | 'smi_percentage' | 'categorical_snap_ssi_tanf' | 'no_income_limit';
    maxFplPercent?: number;         // e.g. 200% FPL (WAP), 150% FPL / 60% SMI (LIHEAP)
    maxAmiPercent?: number;         // e.g. 80% AMI (100% cost covered up to $14k HEAR), 150% AMI (50% cost HEAR)
  };
  rebateCaps?: {
    maxTotalUsd?: number;           // e.g. $8,000 HOMES, $14,000 HEAR
    perItemCaps?: Array<{ item: string; maxUsd: number; percentCovered?: number }>;
    stackableWithUtilityRebates?: boolean;
  };
  utilityTerritory?: {
    utilityCompanyIds?: string[];   // Mapped from NLR Utility Rates API
    utilityNames?: string[];
  };
  taxCreditSunsetInfo?: {           // Required for transparency on expired 25C/25D
    isExpired: boolean;
    expiredDate?: string;           // "2025-12-31"
    priorInstallClaimNote?: string;
  };
  crossCategoryRef?: {
    category: string;               // e.g. "01" (LIHEAP Crisis), "06" (EV/Charger), "10"/"13" (REAP)
    note: string;
  };
}
```

### Standard Required Documents Checklist Patterns (Category 05)
- **LIHEAP / Utility Bill Discounts (`CARE`/`PIPP`/`Lifeline`):** Recent electric/gas/heating-fuel/phone bill showing account holder name & account number; government photo ID; proof of household income (last 30 days pay stubs, SSI/SSDI/TANF/SNAP award letter); landlord verification (if utilities included in rent).
- **DOE WAP (Weatherization):** Income/categorical proof (`≤ 200% FPL`, SNAP, SSI, or LIHEAP approval); proof of ownership or **written landlord consent** (for renters); recent utility bills (12 months if required for energy audit).
- **DOE HOMES / HEAR Rebates:** Income verification (`<80% AMI` or `80–150% AMI` for HEAR); participating/approved contractor quote or home energy assessment report (for HOMES); equipment ENERGY STAR / AHRI model certification; point-of-sale coupon or post-install invoice.

---

## 4. Where & How to Display It

### A. Category 05 Hub & Listing Cards
- **Location:** `/categories/energy-and-utility-assistance` and Category 05 results in `/explore`.
- **Card Anatomy:**
  1. **Top Badge Row:** `EntityType` + `SourceClassification` + `Incentive Mechanism` pill (`Point-of-Sale Rebate`, `Free Retrofit`, `Bill Credit`, `Monthly Discount`, `State Tax Credit`) + `Status` (`Open`, `Ongoing`, `Upcoming [State Launch Pending]`, `Closed`).
  2. **Header:** Programme / Rebate Name + Responsible Authority (`DOE`, `HHS/State`, `State Energy Office`, `Utility: [Utility Name]`) + Geography / Utility Territory pill.
  3. **Eligibility & Value Strip:** Max rebate/discount summary (e.g., *"Up to \$14,000 point-of-sale"* / *"Up to 100% weatherization covered"*), **Homeowner vs. Renter** badge (`Renters Eligible` / `Homeowners Only`), and Income Tag (`≤ 80% AMI`, `≤ 150% AMI`, `≤ 200% FPL`, `All Incomes`).
  4. **Footer:** `Last Verified: YYYY-MM-DD` + Actions (`Save`, `Compare`, `Track`, `Official Portal ↗`).

### B. Category 05 Filter Controls
1. **Location & Utility Matcher:** Country (`US`) → State (`All 50 + DC`) → County / City / **ZIP Code** (auto-resolves local electric utility via **NLR Utility Rates API v3** so users immediately see their utility's rebates alongside federal/state programs).
2. **Subsection Chips:** `Solar & Clean Power`, `Bill Assistance (LIHEAP/Lifeline)`, `Weatherization & Insulation (WAP)`, `Heat Pump & Appliance Rebates (HOMES/HEAR)`, `Heating & Cooling`.
3. **Housing Role Filter:** `Homeowner` vs. `Renter` (filters out homeowner-only programs for renters).
4. **Equipment / Need Filter:** `Heat Pump HVAC`, `Heat Pump Water Heater`, `Insulation & Air Sealing`, `Electrical Panel`, `Solar / Battery`, `Utility Bill Relief`, `Phone/Internet Discount`.
5. **Status & Income Filter:** `Hide Closed / Expired` (on by default—hides expired `25C`, `25D`, `LIHWAP`, `ACP`), plus `Low/Moderate Income (AMI/FPL)` vs. `No Income Limit`.

### C. Opportunity / Programme Detail Page (`/opportunities/[slug]`)
1. **Hero & Active-Status Notice:** Clear `Open` / `Ongoing` / `Upcoming (Pending State Launch)` / `Closed` badge (`25C`/`25D`/`LIHWAP` clearly marked closed with historical note if navigated to directly), `Last Verified` timestamp, and **"Apply / Check Utility Portal ↗"** CTA.
2. **Rebate Caps & Stacking Breakdown:** Itemized caps (e.g., HEAR per-appliance limits), income tier comparison (`<80% AMI` vs. `80–150% AMI`), and whether it stacks with local utility rebates.
3. **Local Provider / Utility Lookup Panel:** Displays matching local **WAP/LIHEAP Community Action Agency** (with waitlist status) and local utility rebate links.
4. **Interactive Required-Documents Checklist & Cross-Links:** Interactive checkable docs (including *Landlord Permission Form* if renter) + cross-links to **Cat. 01.5** (shutoff crisis aid) and **Cat. 06** (EV & home charger incentives).
