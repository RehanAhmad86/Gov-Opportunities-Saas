# Category 01: Financial Assistance

> **Phase 1 Specification** | Slug: `financial-assistance` | Launch Market: **USA (Federal, State, County/City)**  
> **Verification Date:** `2026-11-27` (all API endpoints, status codes, `robots.txt` policies, and reference URLs below were verified live).  
> **Non-Negotiable Boundaries:** Discovery, verified eligibility/document checklists, self-tracking, and direct links to official government portals only. Zero consultancy/lead-routing, zero application submission on users' behalf, zero paid data providers.

---

## 1. Subsections & 3-Level Coverage (Federal, State, County/City)

Category 01 covers direct financial, food, emergency cash/utility relief, and tax-credit assistance across **6 subsections** and all **3 US government levels**, while strictly separating **Programmes**, **Opportunities**, and **Service Providers**.

| Code | Subsection | Level 1 — Federal Coverage | Level 2 — State Coverage (All 50 States + DC) | Level 3 — County, City & Local Coverage |
|---|---|---|---|---|
| `01.1` | **Cash Assistance** | **TANF** (Temporary Assistance for Needy Families, ALN `93.558`); Refugee Cash Assistance (ORR); *(SSI/SSDI cross-linked to Cat. 15/16)* | State-administered TANF programmes (e.g., CA CalWORKs, NY Family Assistance, TX TANF); Statewide **General Assistance / General Relief** (e.g., NY Safety Net Assistance, NJ GA, IL GA) *(~20 states have no statewide GA)* | County-administered TANF & **General Relief / General Assistance** (e.g., CA county GR programs like LA County DPSS / San Diego HHSA); municipal cash pilot programs |
| `01.2` | **Food Assistance** | **SNAP** (ALN `10.551`), **WIC** (ALN `10.557`), **TEFAP** (ALN `10.569`), **Summer EBT** (ALN `10.646`), **D-SNAP** (Disaster SNAP) | State SNAP/WIC/Summer EBT agencies (all 50 states + DC), state-funded food supplements, state TEFAP distribution networks | County human-service SNAP/WIC intake offices, local WIC clinics, municipal emergency food voucher programs, local TEFAP food pantries *(supplementary nonprofit food banks labeled `Nonprofit / Community`)* |
| `01.3` | **Low-Income & Family Support** | **CSBG** (Community Services Block Grant, ALN `93.569` funding local CAAs); HHS Federal Poverty Guidelines (FPL benchmark used across programmes) | State family support stipends, state low-income household assistance & anti-poverty block-grant sub-programmes | Local **Community Action Agencies (CAAs)** administering CSBG direct family support, county family stabilization funds |
| `01.4` | **Emergency Financial Aid** | **FEMA Individuals and Households Program (IHP)** — Disaster Housing (`97.048`/`97.049`) & Other Needs Assistance (`97.050`); **FEMA EFSP** (`97.024`) | State disaster individual assistance grants, state emergency financial crisis funds | County/city short-term eviction/crisis cash funds, municipal disaster relief funds, local EFSP boards, `211`-verified community crisis funds *(labeled `Nonprofit / Community`)* |
| `01.5` | **Utility Emergency Relief** | **LIHEAP Crisis / Emergency Utility Assistance** (ALN `93.568` — shutoff prevention & fuel crisis) *(standard non-crisis energy/solar/WAP rebates live in Cat. 05 with cross-link)* | State LIHEAP emergency crisis portals and state-mandated winter/summer shutoff-protection funds | County CAA LIHEAP intake agencies, municipal utility bill emergency relief grants, city water/power hardship funds |
| `01.6` | **Federal & State Tax Credits** | **IRS EITC** (Earned Income Tax Credit), **IRS Child Tax Credit (CTC)** & **Additional CTC (ACTC)**; IRS VITA/TCE free tax prep service providers | State & DC Earned Income Tax Credits (refundable & nonrefundable); **State Child Tax Credits** (currently 15 states + DC: refundable in CA, CO, ME, MD, MA, MN, NJ, NM, NY, OR, VT, DC; nonrefundable in AZ, GA [eff. 2026], OK, UT) | Local municipal EITCs (e.g., NYC, Montgomery County MD); county/city VITA free tax preparation coalitions |

### Three-Entity Data Integrity Mapping (Category 01)
1. **`Programme`:** Continuously operating schemes (e.g., *SNAP*, *TANF*, *WIC*, *Federal EITC*, *State CTC*). Status is typically `ongoing`.
2. **`Opportunity`:** Time-bound funding/relief windows (e.g., *FEMA DR-declared IHP / D-SNAP window for specific counties*, *annual LIHEAP Crisis application window*, *city emergency relief grant round*). Tracks `openDate`, `closeDate`, and `status` (`open`, `upcoming`, `closed`).
3. **`Service Provider`:** Local administering offices (e.g., *county DSS office*, *local Community Action Agency*, *local WIC clinic*, *VITA site*). Tracks independent operational status (`open`, `waitlist_closed`, `closed`) so a `Programme` can remain `ongoing` while a local provider shows `waitlist_closed`.

### Cross-Category Deduplication Rules
- **LIHEAP (Cat. 01 vs. Cat. 05):** Emergency/shutoff crisis utility relief is indexed under `01.5` and linked—not duplicated—in Category 05; routine energy efficiency, WAP, and solar incentives live in Category 05.
- **SSI / SSDI / VA Cash Pensions (Cat. 01 vs. Cat. 15 & 16):** Core Social Security retirement lives in Category 15 and SSDI/SSI/VA disability benefits live in Category 16; Category 01 references them via cross-links rather than duplicate records.
- **Emergency Rental / Section 8 (Cat. 01 vs. Cat. 02):** Ongoing housing vouchers and public housing live in Category 02; Category 01 covers general cash/emergency financial aid and disaster IHP.

---

## 2. Exact Free (\$0) Data Sources (Verified Live)

All sources below cost **\$0** for data acquisition. No paid APIs, no Candid, no prohibited scraping.

### A. Verified Public Federal APIs & Bulk Feeds (Primary Ingestion)

| Source Name | Live-Verified Endpoint / URL | Auth & Cost | Data Provided for Cat. 01 | Policy / Live Check Notes |
|---|---|---|---|---|
| **HHS ASPE Poverty Guidelines API** | `GET https://aspe.hhs.gov/topics/poverty-economic-mobility/poverty-guidelines/api/{year}/{state}/{household_size}` (`state`: `us`, `ak`, `hi`; size `1`–`8`) | None (`$0`) | Authoritative annual Federal Poverty Guidelines (FPL) used to compute SNAP/WIC/LIHEAP/CSBG income thresholds (e.g., 2026 contiguous US: `$15,960` for 1; `$33,000` for 4) | **HTTP 200 live-verified** (`2026/us/4`, `ak`, `hi`). |
| **Federal Register API v1** | `GET https://www.federalregister.gov/api/v1/documents.json` | None (`$0`) | Early notices for annual HHS Poverty Guidelines (e.g., Doc `2026-00755`), USDA SNAP/WIC COLA income updates, ACF TANF/LIHEAP policy notices | **HTTP 200 live-verified**. Use `conditions[publication_date]` filters past 2,000 results. |
| **OpenFEMA API (v2 & v1)** | `GET https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries` (`$filter=ihProgramDeclared eq true`) & `v1/FemaWebDisasterSummaries` | None (`$0`) | Active disaster declarations with Individual Assistance (`ihProgramDeclared`, `iaProgramDeclared`, `disasterNumber`, `designatedArea` county/tribe) | **HTTP 200 live-verified** (OData `$filter`, `$top`, `$skip`). Drives live `Opportunity` records for FEMA IHP & D-SNAP triggers. |
| **Grants.gov Public API & Bulk XML** | `POST https://api.grants.gov/v1/api/search2`, `POST https://api.grants.gov/v1/api/fetchOpportunity`, Bulk ZIP: `https://prod-grants-gov-chatbot.s3.amazonaws.com/extracts/GrantsDBExtract{YYYYMMDD}v2.zip` | None (`$0`) | Federal grant opportunities for CSBG (`93.569`), VITA/TCE, EFSP, and community emergency financial aid | **HTTP 200 live-verified** on both `search2` and `fetchOpportunity`. |
| **Data.gov Catalog API v4** | `GET https://api.gsa.gov/technology/datagov/v4/search?q={query}&api_key={key}` (Docs: `https://resources.data.gov/`) | Free `api.data.gov` key (`DEMO_KEY` for light testing) | Metadata & download URLs for federal, state, and local SNAP, TANF, WIC, LIHEAP datasets | **HTTP 200 live-verified** on `v4/search`. **Important:** Legacy `catalog.data.gov/api/3/action/*` returned `404` (retired). |
| **USAspending.gov API v2** | `POST https://api.usaspending.gov/api/v2/search/spending_by_category/cfda/` & `/spending_by_award/` | None (`$0`) | Historical obligation amounts and recipient context by Assistance Listing (`10.551`, `93.558`, `93.568`, `97.048`, `97.050`) | **HTTP 200 live-verified**. |
| **SAM.gov Assistance Listings API & Extracts** | API: `https://api.sam.gov/assistance-listings/v1/search` (Docs: `https://open.gsa.gov/api/assistance-listings-api/`) & SAM.gov Data Services File Extracts (`https://sam.gov`) | Free registered SAM.gov Public API Key (`$0`) | Authoritative federal Assistance Listing metadata (ALNs `10.551`, `10.557`, `10.569`, `10.646`, `93.558`, `93.568`, `93.569`, `97.024`, `97.048`, `97.049`, `97.050`) | **Strict Policy:** SAM.gov ToS **prohibits automated web scraping**. Use official API (with free key) or File Extracts only (`404` returned without valid key/params). |

### B. Official Federal Portals & Bulk Spreadsheets (Curated / Reference Ingestion)

| Agency / Portal | Verified Official URLs | Acquisition Method & Scraping/WAF Status |
|---|---|---|
| **USA.gov** | `https://www.usa.gov/welfare-and-financial-assistance`, `/food-assistance`, `/help-with-utility-bills`, `/state-social-services`, `/state-local-governments`, `/benefit-finder`; open-source repo `GSA/px-benefit-finder` | **HTTP 200 live-verified.** `robots.txt` (`200`) sets `Crawl-delay: 10`. Use as official link/directory authority + open-source Benefit Finder schema reference. |
| **USDA Food & Nutrition Admin (FNA/FNS)** | `https://www.fns.usda.gov/snap/recipient/eligibility`, `/snap/state-directory`, `/snap/allotment/COLA`, `/snap/retailer-locator-historical-data`, `/pd/supplemental-nutrition-assistance-program-snap`, `/wic/wic-eligibility-requirements`, `/pd/wic-program`, `/tefap/state-local-agency`, `/sebt/summer-ebt-implementing-agency-resources`, `/contacts` | **WAF Notice:** Automated script requests to `fns.usda.gov` and `usda.gov/data.json` returned **`403 Forbidden`**. **Do not scrape.** Ingest via Data.gov Catalog v4 (`api.gsa.gov/technology/datagov/v4/search`), official bulk CSV/Excel downloads, and verified state directory URLs. |
| **HHS ACF (TANF, LIHEAP, CSBG)** | `https://www.acf.hhs.gov/ofa/help-families`, `https://www.acf.hhs.gov/ofa/data/tanf-data`, `https://www.acf.hhs.gov/ocs/map-state-and-territory-contact-listing`, `https://liheappm.acf.gov/` | **WAF Notice:** `acf.hhs.gov` returned **`202` bot-challenge** (`Len: 0`) to automated scripts; `liheapch.ncat.org` failed TLS channel check. `liheappm.acf.gov` returned **HTTP 200**. **Do not scrape `acf.hhs.gov`**; ingest state profiles via `liheappm.acf.gov`, Data.gov v4, and direct state portals. |
| **IRS** | `https://www.irs.gov/credits-deductions/individuals/earned-income-tax-credit-eitc`, `/earned-income-tax-credit/earned-income-and-earned-income-tax-credit-eitc-tables`, `/states-and-local-governments-with-earned-income-tax-credit`, `/child-tax-credit`, `/individuals/free-tax-return-preparation-for-qualifying-taxpayers` | **HTTP 200 live-verified** (`robots.txt` `200`). Note: IRS **does not** publish a public REST API or bulk CSV for the VITA/TCE locator; link directly to the official IRS VITA Locator Tool or aggregate permitted state revenue VITA directories. |

### C. State, County & City Free Data Sources (50-State + Local)

1. **Socrata Discovery API (State/County/City Open Data):** `GET https://api.us.socrata.com/api/catalog/v1` (**HTTP 200 live-verified**, zero auth) — discovers municipal/state datasets and maps directly to SODA JSON endpoints (e.g., NYC HRA Cash Assistance `https://data.cityofnewyork.us/resource/9jbx-hna8.json`, **HTTP 200 live-verified**).
2. **State CKAN/DKAN Open Data APIs:** e.g., California Open Data `https://data.ca.gov/api/3/action/package_search?q=CalFresh` (**HTTP 200 live-verified**, zero auth) for CalFresh/CalWORKs metadata and CSV/XLSX resources.
3. **50-State Official Agency Directories:** Seeded from `https://www.usa.gov/state-social-services` (SNAP/TANF/GA state portals), `https://www.irs.gov/credits-deductions/individuals/earned-income-tax-credit/states-and-local-governments-with-earned-income-tax-credit` (state/local EITCs), and state Department of Revenue portals for State Child Tax Credits.
4. **County/City General Assistance & Emergency Funds:** Discovered via `https://www.usa.gov/state-local-governments` and state human-service county directories (e.g., `benefitscal.com` / county DPSS/HHSA portals in county-administered states like CA; statewide portals like `otda.ny.gov`, `nj.gov/humanservices/`, `dhs.state.il.us`).

### D. Supplementary Non-Governmental Directories (Strict Separation)
- **211 National Data Platform (`https://apiportal.211.org`):** HSDS-compatible directory of local food, utility, and emergency financial aid providers. Offers a free trial/sandbox tier for testing, while broad production/republishing requires data-sharing agreements and governance approval (potentially subject to future network terms). Never scrape `211.org` (`robots.txt` returned `404`); only ingest via approved HSDS feeds/partnerships and **always display with `sourceClassification: 'nonprofit_community'`** clearly separated from official government programmes.

---

## 3. What Data to Display (Standard + Category 01 Fields)

### Standard Fields (Required on Every Record)
All 15 standard fields from `README.md` Section 6 & 10 apply: `title`/`summary`/`description`, `entityType` (`programme` | `opportunity` | `service_provider`), `sourceClassification` (`government` | `nonprofit_community` | `private_foundation`), `department`, `geography` (`country`, `state`, `county`, `city`, `level`), `audienceTypes`, `assistanceType` (`cash` | `voucher` | `tax_credit` | `grant` | `free_service`), `benefitAmount`, `eligibility`, `requiredDocuments`, `dates`, `status` (`open` | `upcoming` | `closed` | `ongoing` | `waitlist_closed`), `officialApplicationUrl`, `officialSourceUrl` + `lastVerifiedAt`, and user actions.

### Category 01 `categorySpecificData` Contract
Every Category 01 record populates a typed `categorySpecificData` object so calculators, checklists, and filters work uniformly across federal, state, and local programmes:

```ts
export interface FinancialAssistanceSpecificData {
  subsection:
    | 'cash_assistance'
    | 'food_assistance'
    | 'low_income_family_support'
    | 'emergency_financial_aid'
    | 'utility_emergency_relief'
    | 'tax_credits';
  disbursementMethod:
    | 'cash'
    | 'ebt_card'
    | 'tax_credit_refundable'
    | 'tax_credit_nonrefundable'
    | 'voucher'
    | 'direct_vendor_payment'
    | 'food_distribution';
  benefitCadence:
    | 'one_time'
    | 'monthly'
    | 'annual_tax_year'
    | 'seasonal_crisis'
    | 'disaster_period';
  assistanceListingNumber?: string; // e.g. "10.551", "93.558", "93.568", "97.050"
  incomeRuleBasis:
    | 'fpl_percentage'
    | 'agi_and_earned_income'
    | 'state_need_standard'
    | 'categorical_or_disaster'
    | 'varies_by_county';
  fplThresholdPercent?: number; // e.g. 130 (SNAP gross), 185 (WIC), 150 (LIHEAP)
  fplReferenceYear?: number;    // Synced from ASPE API (e.g. 2026)
  incomeLimitsByHouseholdSize?: Array<{
    householdSize: number;      // 1..8+
    maxMonthlyGrossUsd?: number;
    maxMonthlyNetUsd?: number;
    maxAnnualUsd?: number;
  }>;
  assetTest?: {
    hasAssetTest: boolean;
    maxAssetsUsd?: number;
    notes?: string;
  };
  taxCreditDetails?: {
    taxYear: number;
    isRefundable: boolean;
    maxCreditByChildren?: Array<{ qualifyingChildren: number; maxCreditUsd: number }>;
    investmentIncomeLimitUsd?: number;
    stateMatchPercentOfFederal?: number;
  };
  disasterTrigger?: {
    femaDisasterNumber: string; // Synced from OpenFEMA API
    incidentType: string;
    designatedAreas: string[];
    iaDeclared: boolean;
  };
  crossCategoryRef?: {
    category: string;           // e.g. "05" for standard LIHEAP, "16" for SSI
    note: string;
  };
}
```

### Standard Required Documents Checklist Patterns (Category 01)
- **Cash / Food / Emergency Utility (`TANF`, `SNAP`, `WIC`, `LIHEAP`, `GA`):** Government photo ID; proof of address/residency; Social Security numbers (where required) or household member verification; last 30–60 days of pay stubs / income / benefits award letters; bank/asset statements (if asset-tested); utility shutoff notice or lease/rent receipt (for crisis aid).
- **Tax Credits (`EITC`, `CTC`, `State EITC/CTC`):** SSNs/ITINs (where permitted by state); `W-2` / `1099` forms; prior-year tax return; dependent residency/relationship records.
- **Disaster Financial Aid (`FEMA IHP`, `D-SNAP`):** Identity verification; proof of disaster-area residence/occupancy; insurance determination letter (if insured); bank routing info for direct deposit.

---

## 4. Where & How to Display It

### A. Category 01 Hub & Listing Cards
- **Location:** `/categories/financial-assistance` and Category 01 cards inside `/explore`.
- **Card Anatomy (Strict Hierarchy):**
  1. **Top Badge Row:** `EntityType` (`Programme` / `Opportunity` / `Service Provider`) + `SourceClassification` (`Official Government` vs. `Nonprofit / Community`) + `Status` (`Open`, `Ongoing`, `Upcoming`, `Waitlist Closed` — `closed` items hidden from active discovery by default).
  2. **Header:** Programme/Opportunity Title + Responsible Department & Geography Level badge (`Federal` / `State: CA` / `County: Los Angeles`).
  3. **Financial Snapshot Strip:** Benefit summary (e.g., *"Up to \$8,046–\$8,231/yr credit"* or *"Monthly EBT by household size"*) + `disbursementMethod` pill (`EBT Card`, `Refundable Tax Credit`, `Direct Utility Payment`, `Cash`) + `benefitCadence`.
  4. **Quick Eligibility Pill:** e.g., `≤ 130% FPL (Gross)` or `Earned Income Limits Apply` or `FEMA DR-Declared Counties Only`.
  5. **Card Footer:** `Last Verified: YYYY-MM-DD` + Quick Actions (`Save`, `Compare`, `Track`, `Official Portal ↗`).

### B. Category 01 Filter Controls
1. **Location Cascade:** Country (`US`) → State (`All 50 + DC`) → County / City (plus toggle for Government Level: `Federal`, `State`, `County/City`).
2. **Subsection Chips:** `All`, `Cash Assistance`, `Food Assistance`, `Low-Income & Family`, `Emergency Financial Aid`, `Utility Emergency Relief`, `Tax Credits`.
3. **Household & Income Quick-Check Filter:** Optional `Household Size (1–8+)` + `Monthly or Annual Household Income` inputs compared live against ASPE FPL guidelines (`fplThresholdPercent`) to highlight likely matches without making eligibility guarantees.
4. **Disbursement & Assistance Type:** `Cash`, `EBT / Food`, `Refundable Tax Credit`, `Nonrefundable Tax Credit`, `Vendor Utility Payment`, `Voucher`.
5. **Audience & Source Filters:** Target user profile + Source (`Official Government Only` toggle vs. include `Nonprofit / Community`).

### C. Opportunity / Programme Detail Page (`/opportunities/[slug]`)
1. **Hero & Provenance Banner:** Title, Entity Type & Source Classification badges, Status badge, Responsible Department, ALN (if federal), `Last Verified` date, and primary **"Apply on Official Government Portal ↗"** CTA.
2. **Clear Disclaimer Notice:** Explicitly states the platform is an independent discovery & organization tool—final eligibility and applications are handled exclusively on the official government portal.
3. **Benefit & Disbursement Breakdown:** Amount range, disbursement method, cadence, and state/local variation note (e.g., county-administered GA vs. statewide).
4. **Interactive Household-Size Income & Tax Table:** Renders `incomeLimitsByHouseholdSize` (with live FPL context) or `taxCreditDetails` bracket table by qualifying children.
5. **Interactive Required-Documents Checklist:** Checkable per-user list + exportable summary (CSV/PDF in Phase 3 workspace).
6. **Step-by-Step Application Procedure:** Numbered official steps + local `Service Provider` lookup section (showing any `Local Waitlist Closed` notices independently of the federal `Ongoing` programme).
7. **Official Source & Cross-Links:** Direct links to official statutes/agency pages + cross-links (e.g., Cat. 05 Energy Rebates, Cat. 15/16 SSI/Disability) to avoid duplicate listings.
