# Category 03: Healthcare & Medical Support

> **Phase 1 Specification** | Slug: `healthcare-and-medical-support` | Launch Market: **USA (Federal, State, County/City)**  
> **Verification Date:** `2026-11-27` (all API endpoints, `robots.txt` rules, dataset UUIDs, and WAF behaviors below were verified live).  
> **Non-Negotiable Boundaries:** Discovery, verified eligibility/FPL thresholds, document checklists, local clinic/provider locators, and direct links to official portals only. Zero medical advice, zero application submission on users' behalf, zero consultancy/lead-routing, zero paid data providers.

---

## 1. Subsections & 3-Level Coverage (Federal, State, County/City)

Category 03 covers public health coverage, ACA Marketplace subsidies, free/sliding-scale clinics, charity care, prescription aid, dental care, mental health/substance-use treatment, and preventive screenings across **8 subsections** and all **3 US government levels**.

| Code | Subsection | Level 1 — Federal Coverage | Level 2 — State Coverage (All 50 States + DC) | Level 3 — County, City & Local Coverage |
|---|---|---|---|---|
| `03.1` | **Public Health Coverage (Medicaid, CHIP, Medicare)** | **Medicaid** (`93.778`), **CHIP** (`93.767`), **Medicare** (Parts A/B/C/D), **Medicare Savings Programs** (QMB, SLMB, QI), **SHIP** (State Health Insurance Assistance Program via ACL) | State Medicaid & CHIP programmes (all 50 states + DC, distinct income `% FPL`, expansion status, Continuous/Presumptive/Express Lane Eligibility); State SHIP counseling offices | County/city Department of Social Services / Human Services Medicaid intake offices; local Area Agency on Aging / SHIP Medicare counseling sites |
| `03.2` | **ACA Health Insurance Marketplace Assistance** | **HealthCare.gov** Federal Marketplace, Advance Premium Tax Credits (**APTC**), Cost-Sharing Reductions (**CSR**) | **State-Based Marketplaces (SBMs)** (states operating their own ACA exchange, e.g., Covered California, NY State of Health, Pennie, GetCoveredNJ) & state reinsurance/subsidy add-ons | Local CMS-certified **Navigators** and Certified Application Counselors (CACs) at county health hubs & FQHCs |
| `03.3` | **Free / Low-Cost Health Centres (HRSA)** | **HRSA Federally Qualified Health Centers (FQHCs)** & Look-Alikes (`93.224` / `93.527`), **Rural Health Clinics (RHCs)**, **NHSC** sliding-fee sites, **Indian Health Service (IHS)** facilities | State Primary Care Associations, state rural health clinic networks, state health-equity clinic grants | Local **FQHC Service Delivery Sites** (~15,000+ nationwide), migrant/homeless/school-based health centers, **NAFC** Free & Charitable Clinics *(labeled `Nonprofit / Community`)* |
| `03.4` | **Medical Assistance & Charity Care** | **HRSA Hill-Burton** Free & Reduced-Cost Care Obligated Facilities, **Ryan White HIV/AIDS Program** (`93.917`), Maternal & Child Health / Title V | State Medicaid medically needy / spend-down programs, state hospital charity-care laws & uncompensated care pools | County indigent medical care programs, municipal public hospital financial-assistance/charity-care desks, local Ryan White Part A/C providers |
| `03.5` | **Prescription Assistance** | **Medicare Part D Extra Help (LIS)** (via SSA/Medicare), **Ryan White ADAP** (AIDS Drug Assistance Program), **HRSA 340B Drug Pricing** covered entities | **State Pharmaceutical Assistance Programs (SPAPs)** & state insulin/Rx affordability boards & copay-cap laws | FQHC/340B in-house sliding-scale pharmacies, county indigent Rx vouchers; supplementary **NeedyMeds** & **RxAssist** Patient Assistance Programs *(labeled `Nonprofit / Community`)* |
| `03.6` | **Dental Care** | **Medicaid/CHIP Pediatric Dental** (EPSDT mandate via `InsureKidsNow`), **HRSA NHSC Dental** & FQHC oral health sites | State Medicaid **Adult Dental** coverage (emergency-only vs. limited vs. comprehensive by state) | Local FQHC/NHSC sliding-fee dental clinics, county health department dental vans, university/CODA dental school clinics, **Dental Lifeline Network** (65+/disabled/medically fragile — `Nonprofit / Community`) |
| `03.7` | **Mental Health Services & Substance Use Support** | **SAMHSA** Community Mental Health Block Grant (`93.958`), Substance Use Block Grant (`93.959`), **CCBHCs**, **988 Suicide & Crisis Lifeline**, **HRSA NHSC Mental Health** sites | State Departments of Mental Health / Behavioral Health, state CCBHC demonstrations, state opioid/recovery crisis funds | County **Community Mental Health Centers (CMHCs)**, local sliding-fee/Medicaid behavioral health & OTP/OBOT clinics (`FindTreatment.gov`), municipal mobile crisis teams |
| `03.8` | **Preventive Healthcare** | **CDC NBCCEDP** (Breast & Cervical Cancer Early Detection `93.898`), **CDC Vaccines for Children (VFC)**, **CDC WISEWOMAN**, **HHS Title X** Family Planning (`93.217`), ACA zero-cost preventive care | State cancer screening, immunization, and maternal/reproductive preventive health programs | County/city public health department immunization & STI/screening clinics, local Title X clinics |

### Three-Entity Data Integrity Mapping (Category 03)
1. **`Programme`:** Ongoing schemes (e.g., *State Medicaid*, *CHIP*, *Medicare Part D Extra Help*, *Medicare Savings Programs*, *ACA Marketplace APTC/CSR*, *SPAPs*, *CDC NBCCEDP*, *CDC VFC*, *Ryan White ADAP*).
2. **`Opportunity`:** Time-bound healthcare windows & grants (e.g., *ACA Annual Open Enrollment Window*, *Medicaid/CHIP Special Enrollment / Redetermination Windows*, *Grants.gov HRSA/SAMHSA/CDC public health funding calls*).
3. **`Service Provider`:** Local care & enrollment sites (e.g., *HRSA FQHC Clinic*, *Hill-Burton Obligated Facility*, *NHSC Dental / Mental Health Site*, *Ryan White Clinic*, *SAMHSA FindTreatment Clinic*, *Title X Clinic*, *SHIP Counseling Office*, *NAFC Free Clinic*). Tracks independent acceptance/sliding-fee/waitlist flags (`acceptsMedicaid`, `slidingFeeScale`, `freeCareAvailable`, `acceptingNewPatients`).

### Cross-Category Deduplication Rules
- **VA Healthcare & TRICARE (Cat. 03 vs. Cat. 16):** Veteran/military healthcare programs (`VHA`, `CHAMPVA`, `TRICARE`) live in **Category 16** and are surfaced via cross-links rather than duplicated here.
- **Medicare Core Retirement Enrollment (Cat. 03 vs. Cat. 15):** General Medicare Parts A/B retirement overview is cross-linked between **Category 03** (`03.1`) and **Category 15** (Seniors) using one canonical `Programme` slug with multi-category tags or primary ownership in Cat. 03 + cross-link in Cat. 15.
- **WIC Food/Nutrition Support (Cat. 03 vs. Cat. 01):** Remains in **Category 01 (`01.2`)** and is cross-linked from maternal/child preventive care.

---

## 2. Exact Free (\$0) Data Sources (Verified Live)

All sources below cost **\$0** for data acquisition. Every `robots.txt` and WAF check below reflects live verification on `2026-11-27`.

### A. Verified Public Federal APIs, ArcGIS Services & Bulk Feeds (Primary Ingestion)

| Source Name | Live-Verified Endpoint / URL | Auth & Cost | Data Provided for Cat. 03 | Live Check & `robots.txt` / ToS Notes |
|---|---|---|---|---|
| **Data.Medicaid.gov Catalog & DKAN API** | Catalog: `https://data.medicaid.gov/data.json` & `.../api/1/metastore/schemas/dataset/items`; **Eligibility Levels API:** `GET https://data.medicaid.gov/api/1/datastore/query/d7e4cccb-1c56-5b5d-acce-5e7744c6d3b4/0` + CSV `https://download.medicaid.gov/data/medicaid-and-chip-eligibility-levels.xy8t-auhk.csv` | None (`$0`) | Exact **50-state + DC** `% FPL` income thresholds (`medicaid_ages_01`, `15`, `618`, `separate_chip`, `pregnant_women_medicaid`, `parentcaretaker`, `expansion_to_adults`), plus Express Lane (`601a8897...`), Continuous (`cdb769be...`), and Presumptive (`47329369...`) eligibility CSVs | **HTTP 200 live-verified** (`901KB` catalog + live query rows). |
| **HRSA Enterprise GIS REST Services** | Catalog: `https://gisportal.hrsa.gov/server/rest/services?f=json`; **Primary Health Care / FQHCs:** `.../HealthCareFacilities/PrimaryHealthCareFacilities_FS/MapServer/0/query`; **42-Layer Facilities Hub:** `.../HealthCareFacilities/HealthCareFacilities/MapServer/{layer}/query` (`3` FQHCs, `4` RHCs, `18` Delivery Sites, `19` Look-Alikes, `24` NHSC Mental Health, `25` **NHSC Dental**, `35` **Ryan White**, `41` **Hill-Burton Facilities**); **NHSC:** `.../HealthCareProviders/NationalHealthServicesCorps_FS/MapServer` | None (`$0`) | 15,000+ FQHCs/Look-Alikes (`SITE_NM`, `SITE_ADDRESS`, `SITE_PHONE_NUM`, `SITE_URL`, `TOT_OPER_HR_PER_WEEK`, `SITE_POP_TYP_DESC`), NHSC sliding-fee medical/dental/mental sites, Ryan White clinics, and Hill-Burton obligated facilities | **HTTP 200 live-verified** on root & Layers `3, 4, 18, 19, 24, 25, 35, 41`. *Tip:* Layer `23` timed out on `where=1=1`—always paginate by state (`where=CMN_STATE_ABBR='CA'`). |
| **HRSA Data Warehouse & 340B OPAIS** | `https://data.hrsa.gov/data/download` (`200`) & `https://340bopais.hrsa.gov/` (`200`) | None (`$0`) | Bulk CSV/Excel downloads for HRSA Health Centers, HPSAs/MUAs, and 340B covered entities | **HTTP 200 live-verified**. *(Note: `hrsa.gov/robots.txt`, `hrsa.gov/.../hill-burton`, and `ryanwhite.hrsa.gov` returned `403` to bare scripts—ingest via `gisportal.hrsa.gov` & `data.hrsa.gov`!)* |
| **SAMHSA FindTreatment.gov API** | `GET https://findtreatment.gov/locator/exportsAsJson/v2` (`sAddr`, `limitType`, `limitValue`, `sCodes`, `sType`, `pageSize`, `page`) + N-SUMHSS Public-Use Files (`samhsa.gov`) | Public JSON (`$0`); register via SAMHSA API Access Form for high-volume integration | Mental health & substance-use treatment clinics with coordinates, phone, intake, website, service codes, Medicaid/sliding-scale payment indicators | **HTTP 200 live-verified**. `findtreatment.gov/robots.txt` (`200`) has `User-agent: * / Disallow:` (open). Respect rate limits & registration terms for bulk sync. |
| **CMS HealthCare.gov Marketplace API & Data Catalog** | Marketplace API: `https://marketplace.api.healthcare.gov/api/v1/` (Key request: `https://developer.cms.gov/marketplace-api/key-request.html`); Open Data: `https://data.healthcare.gov/data.json` | Free CMS Marketplace API key (`$0`) | ACA plans, issuers, APTC/CSR subsidy estimates, county FIPS lookups, and Marketplace datasets | `data.healthcare.gov/data.json` **HTTP 200 live-verified**. **`robots.txt` Compliance Note:** `healthcare.gov/robots.txt` (`200`) sets `Disallow: /api/` for `User-agent: *` — **do not crawl `www.healthcare.gov/api/*`**; use `marketplace.api.healthcare.gov/api/v1/` and `data.healthcare.gov` instead. |
| **HealthData.gov (Socrata Discovery)** | `GET https://api.us.socrata.com/api/catalog/v1?domains=healthdata.gov&q=...` (`200`) & `https://healthdata.gov/api/views.json` (`200`) | None (`$0`; free Socrata App Token optional) | State-level Title X clinics (e.g., `ideb-7dt5`), state VFC/public health datasets, and catalog links to `Insure Kids Now` (`3skj-3uh3`) & `Title X` (`d2cm-spiq`) | **Catalog HTTP 200 live-verified**. *(Note: `3skj-3uh3` & `d2cm-spiq` are `href` links to external locators, so native SODA `/resource/{id}.json` returns `403`/`400`—link to official locators and ingest native state datasets.)* |
| **SAM.gov, Grants.gov, Data.gov v4, Federal Register v1** | SAM.gov ALN API/Extracts (`93.778`, `93.767`, `93.224`, `93.527`, `93.217`, `93.917`, `93.958`, `93.959`, `93.898`); Grants.gov `search2`/`fetchOpportunity`; Data.gov `v4/search`; Federal Register `documents.json` | None / Free key (`$0`) | Federal healthcare programme metadata, active NOFOs, annual FPL & Medicare/Medicaid updates | Live-verified in Cat. 01/02; **no scraping SAM.gov**. |

### B. Official Federal Portals & WAF / ToS Verification Notes

| Portal | Official URLs | Live Status & Ingestion Guidance |
|---|---|---|
| **Medicare.gov / CMS / SHIP** | `https://www.medicare.gov/basics/costs/help/drug-costs` (`200`), `/medicare-savings-programs` (`200`), `https://www.cms.gov/medicare/coordination-benefits-recovery/prescription-drug-assistance-programs` (`200`), `https://www.shiphelp.org/` (`200`) | `medicare.gov/robots.txt` (`200`). Note `data.cms.gov/data.json` & `/provider-data/...` returned **`403`** to bare script UAs—use Data.gov v4 metadata / approved API client headers / official bulk downloads rather than unapproved scraping. |
| **988 Suicide & Crisis Lifeline** | `https://988lifeline.org/` (`robots.txt` `200`, sitemaps available) | Official crisis resource link + regional crisis center references. |
| **WAF-Protected Federal Sites (`403` / Timeout to Bare Scripts)** | `ssa.gov/medicare/part-d-extra-help` (`403`), `cdc.gov/breast-cervical-cancer-screening/...` (`403`), `cdc.gov/vaccines-for-children/` (`403`), `insurekidsnow.gov` (`403`), `acl.gov/.../ship` (`403`), `medicaid.gov/robots.txt` (`403`), `maps.ihs.gov` (timeout) | **Do not scrape WAF-blocked pages.** Use `data.medicaid.gov`, `gisportal.hrsa.gov` (which includes `VHAFacilities`, `CMSApprovedFacilities`, `NHSC`, `Ryan White`), `data.gov` v4 / `healthdata.gov`, and link directly to canonical `.gov` application/locator pages. |

### C. State, County & City Free Data Sources (50-State + Local)
1. **50-State Medicaid & CHIP Matrix:** Automated directly from `data.medicaid.gov` (`d7e4cccb-1c56-5b5d-acce-5e7744c6d3b4`) + `State Profiles` + `healthCare.gov/marketplace-in-your-state` State-Based Marketplace directory.
2. **State Pharmaceutical Assistance Programs (SPAPs) & State Adult Dental:** Curated per-state official rules linked from CMS SPAP directory & state Medicaid portals.
3. **County & City Public Health Clinics / CMHCs:** Socrata Discovery API (`api.us.socrata.com/api/catalog/v1`) + state open-data CKAN portals (e.g., `data.ca.gov`, `data.ny.gov`, `data.cityofnewyork.us`, `data.cityofchicago.org`) for county health clinics, free vaccination sites, mental health centers, and municipal medical relief funds.

### D. Supplementary Non-Governmental Directories (`Nonprofit / Community` Only)
All non-governmental health directories must be strictly tagged `sourceClassification: 'nonprofit_community'`:
1. **NeedyMeds (`https://www.needymeds.org/`):** Prescription Assistance Programs (PAPs), coupons, diagnosis-based aid, and sliding-scale clinic directory. `robots.txt` (`200`) shows `User-agent: * / Allow: /` + `sitemap.xml` (verify ToS & rate-limit before any Phase 3 crawl).
2. **RxAssist (`https://www.rxassist.org/`):** Patient Assistance Program (PAP) database. `robots.txt` (`200`) shows `Allow: /` with `Disallow: /api/` and `/admin` + `sitemap.xml` (respect `/api/` disallow and ToS).
3. **Dental Lifeline Network (`https://dentallifeline.org/`):** Donated Dental Services (seniors 65+, disabled, medically fragile). `robots.txt` (`200`) sets `Crawl-delay: 10`, `Disallow:` empty.
4. **NAFC Free & Charitable Clinics (`https://nafcclinics.org/`) & 211 NDP (`https://apiportal.211.org`):** Note `nafcclinics.org/robots.txt` failed TLS channel verification in testing; link/partner cleanly rather than unverified scraping, and use 211 only under approved HSDS access terms.

---

## 3. What Data to Display (Standard + Category 03 Fields)

### Standard Fields + Category 03 `categorySpecificData` Contract

```ts
export interface HealthcareAssistanceSpecificData {
  subsection:
    | 'public_health_coverage'
    | 'aca_marketplace'
    | 'free_low_cost_health_centres'
    | 'medical_assistance_charity_care'
    | 'prescription_assistance'
    | 'dental_care'
    | 'mental_health_services'
    | 'preventive_healthcare';
  healthcareServiceScope: Array<
    | 'insurance_coverage'
    | 'primary_medical_care'
    | 'prescription_drugs'
    | 'dental_care'
    | 'mental_health'
    | 'substance_use'
    | 'preventive_screening_vaccines'
    | 'family_planning'
    | 'hiv_aids_care'
    | 'hospital_charity_care'
  >;
  assistanceListingNumber?: string; // e.g. "93.778", "93.767", "93.224", "93.217", "93.917", "93.958"
  coverageEligibilityFpl?: {        // Synced from data.medicaid.gov + ASPE FPL API
    childrenAges0To1PercentFpl?: number;
    childrenAges1To5PercentFpl?: number;
    childrenAges6To18PercentFpl?: number;
    separateChipPercentFpl?: number;
    pregnantWomenPercentFpl?: number;
    parentCaretakerPercentFpl?: number;
    medicaidAdultExpansion?: boolean; // e.g. 138% FPL in expansion states
    acaSubsidyRangeFpl?: string;      // e.g. "100%–400%+ FPL"
  };
  costModel:
    | 'free_no_cost'
    | 'sliding_fee_scale'
    | 'income_based_premium_or_copay'
    | 'zero_premium_medicaid_chip'
    | 'charity_care_uncompensated';
  clinicProviderDetails?: {           // For HRSA / FindTreatment / Title X / Hill-Burton / NAFC
    facilityType: 'fqhc' | 'look_alike' | 'rural_health_clinic' | 'hill_burton' | 'ryan_white' | 'title_x' | 'samhsa_behavioral' | 'nhsc_dental' | 'free_clinic';
    acceptsUninsured: boolean;
    acceptsMedicaid: boolean;
    acceptsMedicare: boolean;
    slidingFeeScale: boolean;
    operatingHoursPerWeek?: number;   // HRSA TOT_OPER_HR_PER_WEEK
    languagesSupported?: string[];
    telehealthAvailable?: boolean;
  };
  prescriptionAssistanceDetails?: {
    programType: 'part_d_extra_help' | 'spap' | 'adap' | '340b_pharmacy' | 'manufacturer_pap';
    coveredMedicationsScope?: string;
    requiresUninsuredOrUnderinsured?: boolean;
  };
  dentalCoverageScope?: 'pediatric_only' | 'adult_emergency_only' | 'adult_limited' | 'adult_comprehensive' | 'donated_dds';
  enrollmentWindow?: {
    isYearRound: boolean;             // Medicaid/CHIP/FQHCs are year-round; ACA has Open Enrollment + SEP
    openEnrollmentStart?: string;
    openEnrollmentEnd?: string;
    specialEnrollmentEligible?: boolean;
  };
  crossCategoryRef?: {
    category: string;                 // e.g. "16" for VA Healthcare, "15" for Medicare Seniors
    note: string;
  };
}
```

### Standard Required Documents Checklist Patterns (Category 03)
- **Medicaid / CHIP / ACA Marketplace:** Photo ID; SSNs (for applicants seeking coverage, where required) or immigration/citizenship docs; most recent tax return / `W-2` / last 30 days pay stubs; current employer health-insurance offer info (if applicable for ACA); pregnancy verification (if applying under pregnant-person FPL tier).
- **Medicare Extra Help (LIS) / Medicare Savings Programs:** Medicare card (`MBI`); proof of income (Social Security award letter, pensions, wages); bank/investment account statements (for MSP/LIS resource tests where applicable).
- **HRSA FQHC Sliding-Fee / Hill-Burton Charity Care / Ryan White ADAP:** Photo ID; proof of address; household income proof (pay stubs, tax return, or self-attestation if no income—FQHCs must treat regardless of ability to pay); denial of Medicaid letter (sometimes requested for Hill-Burton/indigent care); HIV diagnosis & residency proof (for ADAP).
- **Prescription Assistance (PAPs / SPAPs):** Valid prescription from licensed prescriber; income verification; insurance/Part D coverage details (or uninsured attestation).

---

## 4. Where & How to Display It

### A. Category 03 Hub & Listing Cards
- **Location:** `/categories/healthcare-and-medical-support` and Category 03 results in `/explore`.
- **Card Anatomy:**
  1. **Top Badge Row:** `EntityType` (`Programme` / `Opportunity` / `Service Provider`) + `SourceClassification` (`Official Government` vs. `Nonprofit / Community`) + `Cost Model` pill (`Free / No Cost`, `Sliding Fee Scale`, `Zero-Premium Coverage`, `Charity Care`) + `Status`.
  2. **Header:** Programme / Clinic / Facility Name + Department (`CMS`, `HRSA`, `SAMHSA`, `State Medicaid`, `County Health`) + Geography (`Federal` / `State` / `County & City`).
  3. **Eligibility & Care Snapshot:**
     - Coverage records: shows `% FPL` thresholds by group (`Children`, `Pregnant`, `Adults`, `Medicaid Expansion: Yes/No`) & year-round vs. Open Enrollment badge.
     - Clinic/Provider records: shows services (`Primary Care`, `Dental`, `Mental Health`, `Rx / 340B`, `Preventive Screenings`), `Accepts Uninsured` / `Sliding Fee` / `Accepts Medicaid` tags, and address/phone.
  4. **Footer:** `Last Verified: YYYY-MM-DD` + Actions (`Save`, `Compare`, `Track`, `Official Portal ↗`).

### B. Category 03 Filter Controls
1. **Location Cascade:** Country (`US`) → State (`All 50 + DC`) → County / City / ZIP radius (critical for local FQHCs, Hill-Burton hospitals, dental clinics, and FindTreatment centers).
2. **Subsection Chips:** `Medicaid / CHIP / Medicare`, `ACA Marketplace`, `Free/Low-Cost Clinics (HRSA)`, `Charity Care & Medical Aid`, `Prescriptions`, `Dental`, `Mental Health & Substance Use`, `Preventive Screenings`.
3. **Care Need & Cost Filter:** `Free / No Insurance Required`, `Sliding-Fee Scale`, `Accepts Medicaid`, `Pediatric Dental`, `Adult Dental`, `Mental Health / Crisis`, `Prescription / 340B / PAP`.
4. **Household & Income Quick-Check:** Optional `Household Size` + `Monthly/Annual Income` + `Age Group / Pregnant` selector matched against live `data.medicaid.gov` `% FPL` levels and ASPE 2026 FPL guidelines.
5. **Source Filter:** `Official Government Only` vs. `Include Verified Nonprofit / Community` (`NeedyMeds`, `RxAssist`, `Dental Lifeline`, `NAFC`, `211`).

### C. Opportunity / Programme / Clinic Detail Page (`/opportunities/[slug]`)
1. **Hero & Urgent Help Banner:** Includes a non-intrusive **988 Suicide & Crisis Lifeline** callout on mental health/crisis records, `EntityType` + `SourceClassification` + `Last Verified` date, and **"Apply / Visit Official Portal ↗"** CTA.
2. **State Coverage & FPL Threshold Table:** For `Medicaid`, `CHIP`, `MSP`, and `ACA` pages, displays the exact state-specific `% FPL` table (children, pregnant, parents, adults, expansion status, continuous/presumptive eligibility) with calculated dollar amounts from ASPE FPL.
3. **Nearby Free/Sliding-Fee Clinic Locator Panel:** Embeds matching local `Service Provider` sites (`HRSA FQHCs`, `NHSC Dental`, `Hill-Burton Hospitals`, `Ryan White`, `FindTreatment.gov`, `Title X`) with address, phone, hours, sliding-scale indicator, and official website.
4. **Interactive Required-Documents Checklist & Step-by-Step Guide:** Interactive checklist + export + self-tracking notes (e.g., annual Medicaid renewal/redetermination date reminders).
