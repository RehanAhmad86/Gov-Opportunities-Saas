# Category 02: Housing Assistance

> **Phase 1 Specification** | Slug: `housing-assistance` | Launch Market: **USA (Federal, State, County/City)**  
> **Verification Date:** `2026-11-27` (all endpoints, field schemas, status observations, and URLs below were verified live).  
> **Non-Negotiable Boundaries:** Discovery, verified eligibility/AMI limits, document checklists, local waitlist/provider status tracking, and direct links to official portals only. Zero consultancy/lead-routing, zero application submission on users' behalf, zero paid data providers.

---

## 1. Subsections & 3-Level Coverage (Federal, State, County/City)

Category 02 covers rental subsidies, vouchers, public and affordable housing, homebuyer assistance, mortgage/foreclosure prevention, and homelessness/shelter support across **7 subsections** and all **3 US government levels**.

| Code | Subsection | Level 1 — Federal Coverage | Level 2 — State Coverage (All 50 States + DC) | Level 3 — County, City & Local Coverage |
|---|---|---|---|---|
| `02.1` | **Rental Assistance** | **HUD Project-Based Rental Assistance (PBRA)** & Assisted Multifamily; **USDA Section 521 Rural Rental Assistance** (Sections 514/515); **HOME** (`14.239`) Tenant-Based Rental Assistance; **HOPWA** (`14.241`); *(Treasury ERA1/ERA2 periods of performance concluded — tracked as `closed`)* | State Housing Finance Agency (HFA) rental subsidies, state-funded short-term rental assistance & homelessness prevention funds | County/city TBRA programs (funded via HOME/CDBG), municipal emergency eviction/rental stabilization funds, USDA RD property management offices (`RA_UNITS`) |
| `02.2` | **Housing Choice Vouchers (Section 8)** | **HUD Section 8 Housing Choice Voucher (HCV)** (`14.871`), **HUD-VASH** (`HUD + VA`, cross-linked to Cat. 16), **FUP** (Family Unification Program) | State housing authorities acting as statewide voucher administrators in rural/non-PHA jurisdictions | **Local Public Housing Authorities (PHAs)** (~3,000+ nationwide) managing local HCV waitlists, preferences, and lotteries *(critical: federal `Programme` is `ongoing` while individual PHA waitlists may be `open`, `upcoming`, or `waitlist_closed`)* |
| `02.3` | **Public Housing** | **HUD Public Housing** (`14.850`), **Section 202** Supportive Housing for the Elderly, **Section 811** Supportive Housing for Persons with Disabilities | State-chartered public housing & state supportive housing authorities (e.g., NYCHA/state DHCR, MA EOHLC state-aided public housing) | Local **PHA public housing developments/buildings**, site-based waitlists, senior/disabled designated public housing |
| `02.4` | **Affordable Housing** | **LIHTC** (Low-Income Housing Tax Credit properties — federal IRS/HUD framework), **USDA Section 515** Rural Rental Housing & **514** Farm Labor Housing | State HFA **Qualified Allocation Plans (QAPs)** & state affordable housing search portals (all 50 states + DC) | County/city inclusionary zoning units, municipal affordable housing trust fund developments, local LIHTC properties (`LI_UNITS`) |
| `02.5` | **First-Time Homebuyer Programmes (Grants & Loans)** | **FHA** low-down-payment insured loans, **HUD Good Neighbor Next Door (GNND)** (50% discount for teachers/law enforcement/firefighters/EMTs in revitalization areas), **USDA Section 502** Direct/Guaranteed Home Loans (`10.410`), **USDA Section 504** Rural Home Repair Loans/Grants (`10.417`), **HOME** Homebuyer Assistance | **State HFA** first-time homebuyer down payment assistance (DPA) grants, forgivable second mortgages, below-market mortgage loans, and Mortgage Credit Certificates (MCCs) | County/city HOME/CDBG DPA grants, municipal employer-assisted/teacher/first-responder homebuyer closing-cost grants |
| `02.6` | **Mortgage & Foreclosure Assistance** | **FHA Loss Mitigation Program** (forbearance, loan modifications, partial claims), **HUD-Approved Housing Counseling Agencies**, **CFPB** Mortgage/Foreclosure Help; *(Treasury Homeowner Assistance Fund [HAF] ended Sept 30, 2026 — tracked as `closed`)* | State HFA foreclosure mediation & remaining state-funded homeowner relief/legal-help programs | Local HUD-approved housing counseling agencies (`Housing_Counseling_Agencies_UAUC`), county foreclosure prevention/mediation programs *(free eviction/foreclosure legal representation cross-linked to Cat. 09)* |
| `02.7` | **Homelessness & Shelter Support** | **HUD Continuum of Care (CoC)** (`14.267`), **HUD Emergency Solutions Grants (ESG)** (`14.231`), **HUD Find Shelter** | State interagency homelessness & rapid-rehousing programs | Local **CoC Coordinated Entry** hubs, municipal emergency shelters, rapid rehousing providers, `211`-verified shelters *(non-gov labeled `Nonprofit / Community`)* |

### Three-Entity Data Integrity Mapping (Category 02)
1. **`Programme`:** Ongoing national/state housing frameworks (e.g., *Section 8 HCV*, *Public Housing*, *LIHTC*, *USDA Section 502/504*, *FHA Loss Mitigation*, *State HFA Down Payment Assistance*).
2. **`Opportunity`:** Time-bound housing funding or waitlist openings (e.g., *City X Section 8 Waitlist Open Oct 1–Oct 15*, *Grants.gov CoC/ESG/HOME NOFO*, *Municipal First-Time Homebuyer Grant Round*, *Closed: Federal HAF / ERA1 / ERA2*).
3. **`Service Provider`:** Local administering entities and properties (e.g., *Local PHA* from `Public_Housing_Authorities`, *HUD-approved Housing Counseling Agency*, *LIHTC property*, *USDA Rural Rental property*, *Section 202 Elderly property*, *CoC Coordinated Entry site*). Each tracks independent `waitlistStatus` (`open`, `waitlist_closed`, `by_lottery`, `closed`) and contact details.

### Cross-Category Deduplication Rules
- **HUD-VASH & VA Home Loans (Cat. 02 vs. Cat. 16):** Core VA Home Loan Guaranty and veteran-only housing programs live in Category 16; Category 02 surfaces `HUD-VASH` via cross-link without duplicate records.
- **Disaster Housing (`97.048` / `97.049`) (Cat. 02 vs. Cat. 01):** Active FEMA IHP disaster housing windows are ingested in Category 01 (`01.4`) and cross-referenced in Category 02 (`02.1` / `02.7`).
- **Eviction & Foreclosure Legal Aid (Cat. 02 vs. Cat. 09):** Free legal representation for tenants/homeowners lives in Category 09 (`Legal Assistance`); Category 02 covers financial rental/mortgage/counseling assistance and cross-links legal aid.
- **Weatherization / Home Energy Retrofits (Cat. 02 vs. Cat. 05):** Energy efficiency & WAP belong in Category 05; Category 02 covers structural health/safety home repair (`USDA Section 504`, `HOME`/`CDBG` home rehab).

---

## 2. Exact Free (\$0) Data Sources (Verified Live)

All sources below cost **\$0** for data acquisition.

### A. Verified Public Federal APIs & ArcGIS REST FeatureServers (Primary Ingestion)

| Source Name | Live-Verified Endpoint / URL | Auth & Cost | Data Provided for Cat. 02 | Live Check & Policy Notes |
|---|---|---|---|---|
| **HUD Open Data — Public Housing Authorities (`PHA`)** | `GET https://services.arcgis.com/VTyQ9soqVukalItT/arcgis/rest/services/Public_Housing_Authorities/FeatureServer/0/query?where=1=1&outFields=*&f=json` | None (`$0`) | ~3,000+ PHAs: `PARTICIPANT_CODE`, `FORMAL_PARTICIPANT_NAME`, `HA_PHN_NUM`, `HA_EMAIL_ADDR_TEXT`, `EXEC_DIR_EMAIL`, `HA_PROGRAM_TYPE` (Section 8 / Public Housing / Combined), `TOTAL_UNITS`, `SECTION8_UNITS_CNT`, `PCT_OCCUPIED`, `STD_CITY`, `STD_ST`, `STD_ZIP5`, `COUNTY_LEVEL`, `LAST_UPDT_DTTM` | **HTTP 200 live-verified** (`17KB` schema/sample). Root catalog `.../rest/services?f=json` also `200`. |
| **HUD Open Data — Public Housing Buildings & Multifamily** | `.../Public_Housing_Buildings/FeatureServer/0/query` & `.../Multifamily_Properties_Assisted/FeatureServer/0/query` | None (`$0`) | Physical public housing developments & Section 8 Project-Based Rental Assistance (PBRA) properties nationwide | **HTTP 200 live-verified**. |
| **HUD Open Data — Housing Counseling Agencies** | `https://services.arcgis.com/VTyQ9soqVukalItT/arcgis/rest/services/Housing_Counseling_Agencies_UAUC/FeatureServer/0/query` *(fallback: `https://data.hud.gov/Housing_Counselor/search`)* | None (`$0`) | HUD-approved counseling agencies: `AGC_NAME`, `AGC_ADDRESS`, `AGC_CITY`, `AGC_STATE`, `AGC_ZIP_CODE`, `AGC_PHONE_NBR`, `AGC_EMAIL`, `AGC_WEB_SITE`, `COUNSEL_SRV_DESC`, `LANGUAGE_DESC` | **ArcGIS FeatureServer HTTP 200 live-verified**. *(Note: `data.hud.gov/Housing_Counselor/search` timed out in live check—use ArcGIS layer as primary!)* |
| **HUD Open Data — LIHTC Properties** | `https://services.arcgis.com/VTyQ9soqVukalItT/arcgis/rest/services/LIHTC/FeatureServer/0/query` + bulk ZIP `LIHTCPUB.ZIP` (`https://www.huduser.gov/lihtc/`) | None (`$0`) | Affordable tax-credit properties: `PROJECT`, `PROJ_ADD`, `PROJ_CTY`, `PROJ_ST`, `PROJ_ZIP`, `N_UNITS`, `LI_UNITS`, `RENTASSIST`, `TRGT_ELD`, `TRGT_DIS`, `TRGT_FAM`, `TRGT_HML` | **ArcGIS FeatureServer HTTP 200 live-verified**. *(Note: `huduser.gov/lihtc/` HTML returned `202` bot-challenge—use ArcGIS layer!)* |
| **HUD Open Data — Section 202 Elderly Properties** | `https://services.arcgis.com/VTyQ9soqVukalItT/arcgis/rest/services/HUD_Section_202_Properties/FeatureServer/0/query` | None (`$0`) | Elderly supportive properties: `PROPERTY_NAME_TEXT`, `MGMT_CONTACT_*`, `TOTAL_AVBL_UNITS`, `RENT_PER_MONTH`, `MONTHS_WAITING` | **HTTP 200 live-verified**. |
| **HUD Open Data — USDA Rural Housing Assets** | `https://services.arcgis.com/VTyQ9soqVukalItT/arcgis/rest/services/USDA_Rural_Housing_Assets/FeatureServer/0/query` + `https://www.sc.egov.usda.gov/data/MFH.html` | None (`$0`) | Section 514/515/521 rural rental properties: `PROJECT_NAME`, `PRJ_ADDRESS_*`, `MGMT_AGENT_NAME`, `MGMT_AGENT_PH_NBR`, `MGMT_AGENT_EMAIL`, `MGMT_AGENT_WEBPAGE`, `TOTAL_UNITS`, `RA_UNITS`, `RENTAL_DESIGNATION` | **Both ArcGIS layer & USDA Service Center `MFH.html` HTTP 200 live-verified**. |
| **HUD User FMR & Income Limits API** | `https://www.huduser.gov/hudapi/public/fmr/...` & `.../il/data/{entityid}` (`https://www.huduser.gov/portal/dataset/fmr-api.html`) | Free Bearer Token (`$0`) | Official county/metro Fair Market Rents (FMR) & HUD 30% / 50% / 80% Area Median Income (AMI) limits by household size | Official documented API (`huduser.gov` HTML returns `202` to automated scripts—register token via browser, call `/hudapi/public/*` with Bearer header). |
| **SAM.gov Assistance Listings API & Extracts** | `https://api.sam.gov/assistance-listings/v1/search` (`https://open.gsa.gov/api/assistance-listings-api/`) & File Extracts (`https://sam.gov`) | Free SAM.gov Public API Key (`$0`) | Authoritative federal metadata for `14.871`, `14.850`, `14.239`, `14.231`, `14.267`, `14.241`, `10.410`, `10.417` | **Strict Policy:** No scraping SAM.gov; API/File Extracts only. |
| **Grants.gov Public API & XML Extract** | `POST https://api.grants.gov/v1/api/search2` & `fetchOpportunity` | None (`$0`) | Federal CoC, ESG, HOME, HOPWA, Fair Housing, Housing Counseling NOFOs | **HTTP 200 live-verified**. |
| **Data.gov Catalog API v4** | `GET https://api.gsa.gov/technology/datagov/v4/search?q=housing&api_key={key}` | Free `api.data.gov` key | Discovers state/local affordable housing, PHA, and rental datasets across US portals | **HTTP 200 live-verified**. |

### B. Official Federal Portals (Reference Links & WAF/404 Findings)

| Portal | Verified URLs | Acquisition / WAF Finding |
|---|---|---|
| **USA.gov** | `https://www.usa.gov/housing-help`, `https://www.usa.gov/emergency-housing-assistance` | **HTTP 200 live-verified** (`robots.txt` `Crawl-delay: 10`). |
| **HUD Exchange & HUD.gov** | `https://www.hudexchange.info/` (`200`), `https://www.hud.gov/findshelter`, `https://www.hud.gov/program_offices/housing/sfh/hsg/sfhreo/lossmit`, `https://www.hud.gov/topics/avoiding_foreclosure` | **Important live check findings:** `hud.gov` & `consumerfinance.gov` returned **`403`** to bare script UAs; `hudexchange.info/programs/coc/` and `/esg/` returned **`404`**. **Do not scrape** these HTML pages; rely on the HUD ArcGIS FeatureServers above and link directly to verified canonical portals. |
| **USDA Rural Development** | `https://eligibility.sc.egov.usda.gov/`, `https://www.rd.usda.gov/programs-services/multifamily-housing-programs`, `/single-family-housing-direct-home-loans`, `/single-family-housing-repair-loans-grants` | `rd.usda.gov` returned **`403`** to automated script requests; ingest property/asset data via `sc.egov.usda.gov/data/MFH.html` (`200`) and HUD ArcGIS `USDA_Rural_Housing_Assets` (`200`). |
| **US Treasury (HAF / ERA Sunset)** | `https://home.treasury.gov/` | Both **HAF** (ended Sept 30, 2026) and **ERA1/ERA2** have concluded; keep historical records marked `closed` and redirect users to active HUD/CFPB/state/local options. |

### C. State, County & City Free Data Sources (50-State + Local)
1. **50-State HFA & Affordable Housing Portals:** Official state Housing Finance Agencies (indexed via `usa.gov/state-local-governments` and `ncsha.org` directory — note `ncsha.org` returned `403` to automated scripts, so maintain a curated verified state HFA registry pointing directly to official `.gov`/state-chartered HFA portals for DPA grants/loans, state rental assistance, and state LIHTC locators).
2. **Socrata Discovery API (`GET https://api.us.socrata.com/api/catalog/v1` — HTTP 200):** Discovers municipal & state affordable housing registries, Section 8/PHA open-data tables, and local emergency rental datasets (e.g., NYC Housing Connect / HPD affordable housing datasets, Chicago Affordable Rental Housing developments, Austin/Seattle/LA housing datasets).
3. **County & City PHA Portals:** Each PHA record ingested from `Public_Housing_Authorities` provides official agency contact/email/jurisdiction so we track whether local Section 8 / Public Housing waitlists are `open`, `upcoming`, `waitlist_closed`, or `by_lottery`.
4. **Supplementary Non-Governmental (`Nonprofit / Community`):** `211` / local CoC shelter & emergency rent directories (clearly separated from official government programs).

---

## 3. What Data to Display (Standard + Category 02 Fields)

### Standard Fields + Category 02 `categorySpecificData` Contract

```ts
export interface HousingAssistanceSpecificData {
  subsection:
    | 'rental_assistance'
    | 'housing_choice_vouchers'
    | 'public_housing'
    | 'affordable_housing'
    | 'first_time_homebuyer'
    | 'mortgage_foreclosure_assistance'
    | 'homelessness_shelter_support';
  housingAssistanceMode:
    | 'tenant_based_voucher'
    | 'project_based_subsidized_unit'
    | 'public_housing_unit'
    | 'emergency_rental_grant'
    | 'down_payment_grant_or_forgivable_loan'
    | 'direct_or_insured_mortgage_loan'
    | 'home_repair_grant_or_loan'
    | 'foreclosure_counseling_or_loss_mitigation'
    | 'shelter_or_rapid_rehousing';
  assistanceListingNumber?: string; // e.g. "14.871", "14.850", "14.239", "10.410", "10.417"
  amiThresholdsPercent?: number[];  // e.g. [30, 50, 80] (% of Area Median Income via HUD User API)
  incomeLimitsByHouseholdSize?: Array<{
    householdSize: number;          // 1..8
    extremelyLow30AmiUsd?: number;
    veryLow50AmiUsd?: number;
    low80AmiUsd?: number;
  }>;
  fairMarketRentRef?: {             // From HUD User FMR API (by county/metro)
    efficiencyUsd?: number;
    oneBedUsd?: number;
    twoBedUsd?: number;
    threeBedUsd?: number;
    fourBedUsd?: number;
    fmrYear?: number;
  };
  waitlistStatus?: 'open' | 'upcoming' | 'waitlist_closed' | 'by_lottery' | 'not_applicable';
  waitlistNotes?: string;           // e.g., "Federal HCV Programme is Ongoing; PHA Waitlist Closed"
  providerMetrics?: {
    phaCode?: string;               // e.g., PARTICIPANT_CODE
    totalUnits?: number;
    section8UnitsCount?: number;
    assistedUnitsCount?: number;    // LI_UNITS or RA_UNITS
    estimatedMonthsWaiting?: number;
    targetPopulations?: Array<'elderly' | 'disability' | 'family' | 'homeless' | 'veteran' | 'rural'>;
  };
  loanOrGrantTerms?: {              // Required to distinguish loans vs. grants clearly
    isLoan: boolean;
    isForgivable?: boolean;
    forgivenessPeriodMonths?: number; // e.g. 36 months for HUD GNND
    firstTimeHomebuyerOnly?: boolean;
    ruralAreaEligibilityRequired?: boolean; // USDA 502 / 504 / 515
  };
  counselingServices?: string[];    // From COUNSEL_SRV_DESC (e.g., Pre-purchase, Foreclosure, Rental)
  languagesSupported?: string[];    // From LANGUAGE_DESC
}
```

### Standard Required Documents Checklist Patterns (Category 02)
- **Section 8 HCV / Public Housing / LIHTC / Rural Rental:** Photo ID for all adults; birth certificates/SSNs (or eligible immigration documentation); 30–60 days of pay stubs / benefit award letters (SSI/SSDI/TANF/child support); bank statements; current lease/landlord contact & 3–5 years rental history; disability or veteran verification (if applying for Section 811 / HUD-VASH / priority preferences).
- **First-Time Homebuyer DPA / USDA 502 / 504:** 2 years tax returns & `W-2`s; recent pay stubs & bank statements; credit history review; HUD-approved homebuyer education certificate (commonly required for state HFA DPA); property eligibility check (`eligibility.sc.egov.usda.gov` for USDA rural areas); proof of ownership & repair quotes (for USDA 504).
- **Foreclosure Prevention / Emergency Rental:** Delinquency/foreclosure or 3-day/eviction notice; hardship letter; current mortgage statement or lease + landlord W-9; household income verification.

---

## 4. Where & How to Display It

### A. Category 02 Hub & Listing Cards
- **Location:** `/categories/housing-assistance` and Category 02 results in `/explore`.
- **Card Anatomy (Strict Clarity on Waitlists & Loans vs. Grants):**
  1. **Top Badge Row:** `EntityType` (`Programme` / `Opportunity` / `Service Provider`) + `SourceClassification` (`Official Government` vs. `Nonprofit / Community`) + **Dual Status Badge** where applicable:
     - Programme status (`Ongoing` / `Closed`)
     - Local Waitlist badge (`Waitlist Open`, `Waitlist Closed`, `Lottery`, `Call Provider`) — **never mislead users into thinking a closed local PHA waitlist is open**.
  2. **Header:** Programme / PHA / Property / HFA Program Name + Geography (`Federal` / `State` / `County & City` + ZIP/distance when filtering locally).
  3. **Financial & Unit Strip:** Grant vs. Loan badge (*Grant*, *Forgivable Loan*, *Low-Interest Loan*, *Voucher*, *Subsidized Unit*), AMI eligibility tag (`≤ 50% AMI`, `≤ 80% AMI`), and unit/voucher count (e.g., `Section 8 Units` / `LIHTC Units` / `USDA Rental Assistance Units`).
  4. **Footer:** `Last Verified: YYYY-MM-DD` + Actions (`Save`, `Compare`, `Track`, `Official Portal ↗`).

### B. Category 02 Filter Controls
1. **Location Cascade:** Country (`US`) → State (`All 50 + DC`) → County / City / ZIP radius (essential for PHA jurisdictions, LIHTC/Section 202/USDA properties, and Housing Counseling Agencies).
2. **Subsection Chips:** `Rental Assistance`, `Section 8 Vouchers`, `Public Housing`, `Affordable Housing`, `First-Time Homebuyer`, `Mortgage & Foreclosure`, `Homelessness & Shelter`.
3. **Waitlist & Status Filter:** Toggle `Hide Closed / Expired Programmes` (on by default) + separate filter for `Open Waitlists Only` vs. `Include Waitlist Closed Providers`.
4. **Assistance & AMI Filter:** `Grants Only` vs. `Loans & Forgivable Loans`, `Household Size + Annual Income` quick-check against HUD `30% / 50% / 80% AMI` limits, and Target Population (`Seniors 62+`, `Disability`, `Families`, `Veterans`, `Rural Areas`, `Homeless / At Risk`).

### C. Opportunity / Programme / PHA Detail Page (`/opportunities/[slug]`)
1. **Hero & Status Banner:** Dual display of Federal/State Programme status alongside local `Service Provider` waitlist/availability status, `Last Verified` timestamp, and **"Visit Official Portal / Apply ↗"** CTA.
2. **HUD AMI & FMR Context Card:** Shows local county/metro `30% / 50% / 80% AMI` income table by household size and Fair Market Rent (from HUD User API) so applicants understand local thresholds.
3. **Local Providers & Waitlist Table:** On federal/state housing `Programme` pages (e.g., *Section 8 HCV*, *LIHTC*, *HUD Housing Counseling*), embeds a searchable local `Service Provider` table showing nearby PHAs (`Public_Housing_Authorities`), Counseling Agencies (`Housing_Counseling_Agencies_UAUC`), or properties (`LIHTC`, `USDA_Rural_Housing_Assets`, `HUD_Section_202_Properties`) with phone, email, official site, and waitlist status.
4. **Interactive Required-Documents Checklist & Step-by-Step Procedure:** Per-record checklist + export + self-tracking notes (e.g., tracking waitlist confirmation numbers and annual recertification/check-in reminders).
