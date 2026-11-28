# Category 15: Senior Citizens & Retirement Benefits

> **Phase 1 Specification** | Slug: `senior-citizens-and-retirement-benefits` | Launch Market: **USA (Federal, State & County/City / Area Agencies on Aging)**  
> **Verification Date:** `2026-11-27` (all endpoints, Grants.gov `HHS-ACL` `hitCount=30`, `CMS Provider Data` `239` datasets, `Federal Register v1` `2,747` SSA docs, Socrata municipal property-tax-exemption datasets, `robots.txt`/WAF rules, and 2026/2027 statutory benefit/tax figures below were verified live).  
> **Non-Negotiable Boundaries:** Discovery, verified age/income/residency eligibility, document checklists, local Area Agency on Aging (`AAA`) & tax-assessor routing, and direct links to official portals only. Zero consultancy/benefit-broker routing, zero application submission on users' behalf, zero paid data providers.  
> **Critical 2026–2027 Statutory & Data Accuracy Rules:**
> - **2027 COLA (`+3.6%`):** Social Security & SSI receive a **3.6% COLA** effective **January 2027** (SSI payment adjustments begin **December 31, 2026**). SSI Federal Payment Standards rise from **`$994` / `$1,491`** (2026 indiv/couple) to **`$1,029` / `$1,544`** (`$516` essential person) in 2027.
> - **Enhanced `$6,000` Senior Deduction (OBBBA, Tax Years `2025–2028`):** Age `65+` taxpayers with a valid SSN qualify for up to **`$6,000` per eligible person** (`$12,000` MFJ) on Schedule 1-A, **stacking on top of** both regular and age-65+ additional standard deductions (or itemized deductions). Phases out at MAGI **`$75,000–$175,000`** (Single/HoH) and **`$150,000–$250,000`** (MFJ); **not available for Married Filing Separately**.
> - **Medicare Part B (`2026` vs. `2027`):** Standard monthly premium rises from **`$202.90`** (`$283` deductible in 2026) to **`$209.40`** (`$292` deductible in 2027), with 2027 IRMAA brackets (`$293.10–$711.80`) starting above `$112k` single / `$224k` joint.

---

## 1. Subsections & 3-Level Coverage (Federal, State & County/City)

Category 15 covers all **8 senior & retirement topics** (`Social Security retirement`, `pension assistance`, `senior benefits`, `elderly healthcare (Medicare/LTSS)`, `senior property tax relief`, `senior nutrition & caregiver support`, `retirement support`, and `age-related concessions`) across **6 clean subsections** and all **3 US government levels**.

| Code | Subsection | Level 1 — Federal Coverage | Level 2 — State Coverage (All 50 States + DC) | Level 3 — County, City & AAA Coverage |
|---|---|---|---|---|
| `15.1` | **Social Security Retirement, Survivors & SSI Aged (`SSA` / `OPM` / `RRB`)** | **SSA Retirement** (`age 62` minimum monthly benefit age with reduction; Full/Standard Retirement Age `66–67`; delayed credits up to `age 70`; `40` work credits); **Spousal & Survivor Benefits** (`age 60+`, `50+` disabled, divorced `10+` yr marriage); **SSI Aged (`65+`)** (`$994`/`$1,491` in 2026 → `$1,029`/`$1,544` in 2027; `$2,000`/`$3,000` resource caps); **OPM Federal Retirement Center** (CSRS/FERS) & **Railroad Retirement Board (`RRB`)** | State **Supplementary Payments (`SSP`)** for aged SSI recipients; state public-employee / teacher pension portals (`CALPERS`, `NYSLRS`, `TRS`, etc.) | County Social Security field office routing, local **Area Agencies on Aging (`AAA`)** & **SHIIP/SHIP** benefits counseling intake |
| `15.2` | **Pension Assistance & Unclaimed Retirement Recovery (`PBGC` / `ACL` / `DOL EBSA`)** | **PBGC Unclaimed Retirement Benefits / Missing Participants** (`pbgc.gov`); **ACL Pension Counseling & Information Program (`93.048`)** — **6 free regional legal projects** (no age/income cap) covering 30+ states + **PensionHelp America** (`pensionhelp.org`) nationwide; **DOL EBSA SECURE 2.0 Retirement Savings Lost & Found** (`lostandfound.dol.gov`) & **Form 5500 / Abandoned Plan** lookups | State Unclaimed Property portals (for uncashed pension/IRA checks — cross-link NAUPA `unclaimed.org`), state Attorney General pension/consumer helplines | Local legal-aid elder law units (`OAA Title III-B`) & regional ACL Pension Counseling clinics |
| `15.3` | **Elderly Healthcare, Medicare Navigation & Long-Term Care (`CMS` / `PACE` / `Medicaid HCBS`)** | **Medicare Parts A & B** (`2026`: `$202.90/mo`; `2027`: `$209.40/mo`); **PACE** (`age 55+`, state-certified nursing-home level of care, live safely in community, no Medicare Advantage/Part D overlap); **Medicaid §1915(c) HCBS Waivers** & **Money Follows the Person (`MFP`)** nursing-home transition grants; **SHIP (`93.324`)** *(cross-linked to Cat. 03.5)* | State Medicaid Aged & Disabled HCBS Waivers (personal care, homemaker, adult day, respite — state waitlist & LOC rules), State Units on Aging (`SUA`), & state `MFP` transition programs | Local **PACE organizations** (service-area ZIP matched), county Area Agencies on Aging, & **CMS Provider Data** Home Health / Dialysis / Nursing Home lookup (`6jpm-sxkc`, `23ew-n7w9`) |
| `15.4` | **Senior Property Tax Relief & Senior Tax Credits (`State/County` & `IRS`)** | **IRS Enhanced `$6,000` Senior Deduction (`2025–2028`, Schedule 1-A)** (age `65+`, SSN required, `$6k` single / `$12k` MFJ, MAGI phaseout `$75k–$175k` / `$150k–$250k`, no MFS); **IRS Credit for the Elderly or the Disabled** (Schedule R); **IRS `TCE` (Tax Counseling for the Elderly, age `60+`) / `VITA` / AARP Tax-Aide** | **50-State + DC Property Tax Relief** tracked via Lincoln Institute database: **Senior Homestead Exemptions**, **Senior Assessment/Tax Freezes** (typically `62+` or `65+`), **Property Tax Deferrals**, & **Income-Tested Circuit Breakers** (including senior renter property-tax rebates in participating states) | **County Assessor / Municipal Tax Collector** senior exemptions & STAR/freeze filings (e.g., NYC `SCHE` `muvi-b6kx`, Cook County Senior Freeze `a536-gjbq`, municipal water/sewer senior abatements) |
| `15.5` | **Senior Nutrition, Caregiver Support & Aging Network (`ACL` / `USDA FNS`)** | **OAA Title III-C (`93.045`)** Congregate Meals & Home-Delivered Meals (*Meals on Wheels*, `age 60+`, no income test); **OAA Title III-B (`93.044`)** Supportive Services (chore, rides, elder legal); **OAA Title III-E (`93.052`)** National Family Caregiver Support (`18+` caring for `60+` or any-age dementia; grandparent/relative caregivers `55+`); **Lifespan Respite (`93.072`)**; **USDA `SFMNP` (`10.576`)** (`60+`, `≤185% FPL`) & **USDA `CSFP` (`10.565`)** (`60+`, `≤130%–150% FPL`) | State Departments of Aging / Agriculture administering `SFMNP` farmers-market coupons, `CSFP` food boxes, & state caregiver respite vouchers *(SNAP ESAP cross-linked to Cat. 04.1)* | **618+ Area Agencies on Aging (`AAA`)**, county senior centers, local `Meals on Wheels` providers via **Eldercare Locator (`eldercare.acl.gov/home`, `1-800-677-1116`)** & **USAging** |
| `15.6` | **Retirement Employment & Age-Related Concessions (`SCSEP` / `NPS` / `Local`)** | **DOL `SCSEP` (`17.235`)** paid on-the-job community service training (`age 55+`, unemployed, family income `≤125% FPL` = **`$19,950`** 1-person / **`$27,050`** 2-person in 2026 contiguous US); **America the Beautiful Senior Pass** (`age 62+`, US citizen/PR: **`$80` Lifetime** or **`$20` Annual** at 2,000+ federal recreation sites + 50% camping/amenity discount) | State Park Senior Passes (`60+`/`62+`/`65+`), state **Senior College Tuition Waivers** *(cross-linked to Cat. 08.1)*, & state utility-bill senior protections | Municipal senior transit reduced-fare cards *(cross-linked to Cat. 06.4 `FTA 5310`)*, county senior recreation passes, municipal garbage/water senior discounts |

### Three-Entity Data Integrity Mapping (Category 15)
1. **`Programme`:** Ongoing statutory benefits & entitlements (e.g., *Social Security Retirement*, *PBGC Unclaimed Retirement Search*, *ACL Pension Counseling*, *PACE*, *Medicaid §1915(c) Aged/Disabled HCBS Waivers*, *IRS `$6,000` Senior Deduction [2025–2028]*, *State Senior Property Tax Circuit Breakers / Homestead Exemptions*, *OAA Title III-B/C/E*, *USDA SFMNP / CSFP*, *DOL SCSEP*, *America the Beautiful Senior Pass*).
2. **`Opportunity`:** Time-bound cycles, open enrollment windows & annual local funding allocations (e.g., *30 live Grants.gov `HHS-ACL` NOFOs* for organizations, *County Senior Property Tax Exemption / Freeze Filing Deadlines*, *Annual State `SFMNP` Coupon Distribution Windows*, *IRS `TCE` Seasonal Tax-Prep Windows [Jan–Apr]*, *Medicare Annual Enrollment [Oct 15–Dec 7] / Medicare Advantage Open Enrollment [Jan 1–Mar 31]*).
3. **`Service Provider`:** Local navigation & delivery agencies mapped via **Service Provider Routing**:
   - **Area Agencies on Aging (`AAA`)** & local aging centers (`eldercare.acl.gov/home`, `agid.acl.gov`, `usaging.org`),
   - **6 Regional ACL Pension Counseling Projects** + **PensionHelp America** (`pensionhelp.org`),
   - **CMS Home Health / Dialysis / Nursing Providers** (`data.cms.gov` API `6jpm-sxkc` / `23ew-n7w9`),
   - **County Property Assessors & Local `TCE`/`VITA` Tax Sites**,
   - **SHIP Medicare Counseling Centers** (`shiphelp.org`).

### Cross-Category Deduplication Rules
- **Medicare Savings Programs (`QMB`/`SLMB`/`QI`), Part D Extra Help (`LIS`), Medicaid Duals & `SHIP` Counseling:** Owned by **Category 03 (`03.1` / `03.5`)**; Category 15 focuses on `PACE`, `Medicaid §1915(c) HCBS Waivers`, `Money Follows the Person`, and Home Health/LTC provider lookup while deep-linking to Cat. 03 for Part B/D premium assistance.
- **Section 202 Supportive Housing for the Elderly & Weatherization/LIHEAP:** Owned by **Category 02 (`02.3`)** and **Category 05 (`05.1` / `05.4`)**; Category 15 focuses on **Senior Property Tax Relief** and community aging-in-place (`OAA` / `HCBS`) while cross-linking housing/utility programs.
- **SNAP (`ESAP`), Senior Transit (`FTA 5310`), Senior Tuition Waivers & Veterans/Disability Benefits:** SNAP lives in **Cat. 04.1** (`SFMNP`/`CSFP`/OAA Title III-C meals live here in Cat. 15); senior transit lives in **Cat. 06.4**; college tuition waivers live in **Cat. 08.1**; **SSI/SSDI Disability (`<65`)**, **VA Pension / Aid & Attendance**, and **Disabled Veterans Property Tax Exemptions** live in **Category 16** (with clean age-65+ vs. disability/veteran boundary rules).

---

## 2. Exact Free (\$0) Data Sources (Verified Live)

All sources below cost **\$0** for data acquisition. Every HTTP status, API check, `robots.txt` check, and WAF behavior was live-verified on `2026-11-27`.

### A. Verified Public Federal APIs, Bulk Datasets & Official Portals

| Source Name | Live-Verified Endpoint / URL | Auth & Cost | Data Provided for Cat. 15 | Live Check & `robots.txt` / Engineering Notes |
|---|---|---|---|---|
| **Grants.gov Public API (`HHS-ACL`)** | `POST https://api.grants.gov/v1/api/search2` with `{"agencies":"HHS-ACL","oppStatuses":"posted\|forecasted"}` + `fetchOpportunity` | None (`$0`) | **30 active/forecasted ACL NOFOs** (e.g., `HHS-2027-ACL-AOA-ADPI-0006` *ADPI Dementia Community Health Workers*, OAA Title III/IV, Lifespan Respite, Pension Counseling grants) | **HTTP 200 live-verified** (`hitCount: 30` on `2026-11-27`). |
| **CMS Provider Data Catalog (`Metastore` & Query API)** | `GET https://data.cms.gov/provider-data/api/1/metastore/schemas/dataset/items?show-reference-ids=false` | None (`$0`) | **239 official CMS Medicare provider datasets** (incl. `6jpm-sxkc` *Home Health Care Agencies*, `m5eg-upu5` *Home Health Care - Zip Codes*, `23ew-n7w9` *Dialysis Facility Listing*, Nursing Home & Hospice datasets) | **HTTP 200 with standard HTTP/`curl` User-Agent**; **Akamai returns `403 Access Denied` on `.NET`/PowerShell default UA**—use standard UA (`User-Agent` header) in server fetchers. |
| **Federal Register API v1 (`SSA` / `CMS` / `ACL`)** | `GET https://www.federalregister.gov/api/v1/documents.json?conditions[agencies][]=social-security-administration` | None (`$0`) | **2,747 SSA regulatory notices** (annual COLA notices, SSI payment updates, POMS/rule changes) plus `centers-for-medicare-medicaid-services` & `administration-for-community-living` rules | **HTTP 200 live-verified** (`count: 2747` for SSA on `2026-11-27`). |
| **ASPE Federal Poverty Guidelines API** | `GET https://aspe.hhs.gov/topics/poverty-economic-measures/poverty-guidelines/api/{year}/{state}/{size}` | None (`$0`) | Powers **100% / 125% (`SCSEP`) / 130% (`CSFP`) / 185% (`SFMNP`) FPL** eligibility checks across Contiguous 48/DC, Alaska, & Hawaii | Live-verified `200` (Cat. 01). |
| **Eldercare Locator & AGID (`ACL`)** | `https://eldercare.acl.gov/home` (`308` -> `200`), `https://agid.acl.gov/` (`200`) | None (`$0`) | Official national locator for **Area Agencies on Aging (`AAA`)**, `1-800-677-1116`, OAA Title III nutrition/caregiver services, & **AGID** CSV/Excel demographic/program exports | **HTTP 200 live-verified** (`eldercare.acl.gov/robots.txt` `404`; `agid.acl.gov` serves SPA/data portal—use AGID official exports & deep-link ZIP search). |
| **PBGC Unclaimed Benefits & `robots.txt`** | `https://www.pbgc.gov/wr/find-unclaimed-retirement-benefits` (`200`), `https://www.pbgc.gov/robots.txt` (`200`) | None (`$0`) | **PBGC Missing Participants** private-sector pension & terminated 401(k) search portal *(caught `404` on singular `/find-unclaimed-retirement-benefit`—use plural `-benefits`)* | **HTTP 200 live-verified**; `robots.txt` sets `Crawl-delay: 10` (index high-level guidance + deep-link interactive person lookup; never query beneficiary names). |
| **PensionHelp America & ACL Pension Projects** | `https://www.pensionhelp.org/` (`200`), **6 ACL regional grantees** (UMass Boston, Brooklyn Legal, Trellis, TX Legal Services, Metro AAA, Legal Services of Northern CA) | None (`$0`) | Free nationwide pension counseling & lost-plan recovery directory (`93.048`) | `pensionhelp.org` **HTTP 200** (`pensionrights.org/robots.txt` `403`, `acl.gov` `403` WAF—deep-link only). |
| **Medicare PACE & Medicaid HCBS / MFP** | `medicare.gov/.../pace` (`200`), `medicaid.gov/medicaid/home-community-based-services` (`200`), `medicaid.gov/.../money-follows-person/index.html` (`200`) | None (`$0`) | Official PACE eligibility, Medicaid `1915(c)` Aged/Disabled HCBS Waiver framework, & Money Follows the Person (`MFP`) transition rules | **All 3 HTTP 200 live-verified** *(caught `404` on `/home-community-based-services/index.html`—use non-`.html` path or `/home-community-based-services-1915c/index.html`)*. |
| **IRS Seniors, TCE/VITA & Pub. 554** | `irs.gov/individuals/seniors-retirees`, `irs.gov/.../credit-for-the-elderly-or-the-disabled`, `irs.gov/.../free-tax-return-preparation-for-qualifying-taxpayers`, `irs.gov/pub/irs-pdf/p554.pdf` | None (`$0`) | `$6,000` Enhanced Senior Deduction (`2025–2028`), Schedule R credit, `TCE`/`VITA` free tax prep locator rules, & **IRS Publication 554** (*Tax Guide for Seniors*) | **All 4 URLs + `irs.gov/robots.txt` HTTP 200 live-verified**. |
| **DOL SCSEP & Recreation / Park Passes** | `dol.gov/agencies/eta/seniors` (`200`), `nps.gov/planyourvisit/passes.htm` (`200`), `recreation.gov/pass` (`200`), `store.usgs.gov/pass` (`200`) | None (`$0`) | **DOL `SCSEP` (`17.235`)** rules & grantee directory; **America the Beautiful Senior Pass** (`$80` lifetime / `$20` annual, digital & physical channels) | **All 4 HTTP 200 live-verified**. |
| **RRB, USA.gov Retirement, SHIP, USAging, NCOA** | `rrb.gov` (`200` + `robots.txt` `200`), `usa.gov/retirement` (`200`), `usa.gov/benefit-finder/retirement` (`200`), `shiphelp.org` (`200`), `usaging.org` (`200`), `benefitscheckup.org` (`200`) | None (`$0`) | Railroad Retirement (`RRB`), USA.gov Retirement Benefit Finder, `SHIP` directory, **USAging** national `AAA` directory, & NCOA `BenefitsCheckUp` screening reference | **All HTTP 200 live-verified**. |
| **WAF-Protected Portals (Deep-Link Only — No Scraping)** | `ssa.gov/*` (`403`), `opm.gov/retirement-center/` (`403`), `lostandfound.dol.gov/` (`403`), `efast.dol.gov/5500search/` (`403`), `acl.gov/*` (`403`), `fns.usda.gov/*` (`403`) | N/A (`$0`) | Authoritative benefit/pension portals | **Do NOT scrape HTML** (blocked by Akamai/WAF). Seed rules from Federal Register v1 / SAM.gov API / IRS PDFs & route users via verified deep-links. |

### B. State, County & Municipal Free Sources (50-State + Local)
1. **Lincoln Institute *Significant Features of the Property Tax* Database (`https://www.lincolninst.edu/.../access-property-tax-database/`, `200`):** Authoritative free 50-state + DC comparative dataset tracking every **Senior Homestead Exemption**, **Assessment Freeze**, **Property Tax Deferral**, and **Circuit Breaker** by age threshold, income cap, and renter eligibility.
2. **Socrata Discovery API (`GET https://api.us.socrata.com/api/catalog/v1`, `200`):** Live-verified local property-tax-exemption & aging datasets:
   - `data.cityofnewyork.us` (`muvi-b6kx` — *Property Exemption Detail*, covering NYC Senior Citizen Homeowners' Exemption `SCHE`),
   - `datacatalog.cookcountyil.gov` (`a536-gjbq` — *Residential Exemption Amounts*, covering Cook County Senior Citizen & Senior Freeze exemptions),
   - `data.ny.gov` (`7vem-aaz7` — *Property Assessment Data*, STAR / Enhanced STAR senior exemptions),
   - `data.brla.gov` (`myfc-nh6n` — *EBRP Tax Roll*, East Baton Rouge Parish senior homestead/freeze rolls).
3. **Data.gov v4 API (`api.gsa.gov/technology/datagov/v4/search`):** Returns `429` on bursts with `DEMO_KEY`—use a **free registered `api.data.gov` key** in automated workers to index state Area Agency on Aging and Senior Center GIS layers (`services.arcgis.com` Open Data).

---

## 3. What Data to Display (Standard + Category 15 Fields)

Every Category 15 record displays the **15 standard detail fields** (`id`, `title`, `programType`, `agency`, `jurisdictionLevel`, `state`, `countyOrCity`, `status`, `fundingOrBenefitAmount`, `deadline`, `eligibilitySummary`, `requiredDocuments`, `applicationProcess`, `officialUrl`, `lastVerifiedAt`) plus this typed `categorySpecificData` extension:

```ts
export type SeniorProgramSubType =
  | 'social_security_retirement'
  | 'pension_recovery_counseling'
  | 'elderly_healthcare_ltss'
  | 'senior_property_tax_relief'
  | 'senior_tax_deduction_prep'
  | 'senior_nutrition_caregiver'
  | 'senior_employment'
  | 'age_related_concession';

export interface SeniorRetirementSpecificData {
  subType: SeniorProgramSubType;

  // 1. Age, Work-Credit & Caregiver Qualification Rules
  minimumAge: number | null;                    // e.g., 55 (SCSEP/PACE/Grandparent III-E), 60 (OAA III-C/TCE/SFMNP/CSFP), 62 (SSA early / NPS Senior Pass), 65 (SSI Aged / IRS $6k / Homestead)
  fullBenefitAgeOrRule?: string;                // e.g., "66–67 (Standard Monthly Benefit Age); 70 max delayed credits"
  workCreditsRequired?: number;                 // e.g., 40 for SSA Retirement
  caregiverEligible?: boolean;                  // true for OAA Title III-E & Lifespan Respite
  nursingHomeLocRequired?: boolean;             // true for PACE & Medicaid 1915(c) HCBS
  residencyOrCitizenshipRule?: string;          // e.g., "US citizen or permanent resident (NPS Senior Pass)"

  // 2. Income, Asset & MAGI Limits (2026–2027 Verified)
  incomeLimitType:
    | 'none_contribution_only'                  // OAA Title III-B / III-C Meals / ACL Pension Counseling
    | 'fpl_percentage'                          // SCSEP (125%), CSFP (130–150%), SFMNP (185%)
    | 'federal_ssi_cap'                         // SSI Aged ($994/$1,491 in 2026; $1,029/$1,544 in 2027)
    | 'magi_phaseout'                           // IRS $6,000 Senior Deduction ($75k-$175k / $150k-$250k)
    | 'state_local_agi_threshold';              // Senior Property Tax Circuit Breakers / Freezes
  incomeLimitPercentFpl?: number;               // 125 | 130 | 150 | 185
  incomeThresholdDisplay?: string;              // e.g., "$19,950 (1-person 125% FPL in 2026)"
  assetLimitSingle?: number | null;             // e.g., 2000 for SSI Aged; null if no asset test
  assetLimitCouple?: number | null;             // e.g., 3000 for SSI Aged

  // 3. Benefit Value, Tax Credit & Property Relief Specifics
  benefitOrDiscountSummary: string;             // e.g., "+3.6% 2027 COLA", "Up to $6,000 deduction (2025–2028)", "$80 Lifetime Pass"
  propertyReliefMechanism?:                     // Cat. 15.4 local/state tax relief
    | 'homestead_exemption'
    | 'assessment_freeze'
    | 'circuit_breaker_credit'
    | 'tax_deferral'
    | 'renter_rebate';
  appliesToRenters?: boolean;                   // true for circuit breakers / renter tax rebates
  effectiveTaxYears?: string;                   // e.g., "2025–2028 (OBBBA Schedule 1-A)"
  conflictExclusionNote?: string;               // e.g., "No Medicare Advantage/Part D overlap (PACE); No MFS ($6k deduction)"

  // 4. Local Service Provider & Recovery Channels
  serviceProviderNetwork?:
    | 'SSA'
    | 'PBGC_Missing_Participants'
    | 'ACL_Pension_Counseling'
    | 'DOL_EBSA_Lost_Found'
    | 'Eldercare_AAA'
    | 'PACE_CMS'
    | 'State_Medicaid_HCBS'
    | 'County_Assessor'
    | 'IRS_TCE_VITA'
    | 'DOL_SCSEP_Grantee'
    | 'NPS_USGS_RecreationGov';
  regionalGranteeOrJurisdiction?: string;       // e.g., "Region I Pension Action Center (CT/RI/MA/VT/NH/ME/IL)"
  tollFreeHelpline?: string;                    // e.g., "1-800-677-1116 (Eldercare Locator)"
  onlineAndInPersonFeesNote?: string;           // e.g., "$0 fee in-person at federal parks; $10 online processing fee via Recreation.gov/USGS"
}
```

### Standard Document Checklists (Shown in Category 15 Detail Pages)
- **Social Security Retirement / Survivors / SSI Aged:** Birth certificate or US passport (age proof), Social Security Number, W-2/self-employment tax returns (recent year), direct-deposit bank routing/account numbers, marriage/divorce decree or spouse death certificate (if claiming spousal/survivor), bank/asset statements (SSI `65+` resource check only).
- **Senior Property Tax Exemption / Freeze / Circuit Breaker:** Government photo ID (proof of age `62+`/`65+`), property deed or mortgage statement (primary-residence proof), recent county property tax bill, prior-year IRS Form `1040` (proof of household income/MAGI), rent receipts or landlord certificate (for state renter circuit breakers).
- **PACE / Medicaid `1915(c)` HCBS Waiver:** Medicare Red-White-Blue card & Medicaid ID (if dual), physician medical records / nursing-home Level of Care (`LOC`) assessment, proof of income & countable assets, residency within local PACE service ZIP area.
- **Unclaimed Pension (`PBGC` / `ACL` / `EBSA`) & Park Pass:** Former employer name, plan name/EIN (if known), employment dates, prior Summary Plan Description (`SPD`), photo ID + proof of US citizenship or permanent residency (Driver's License / Passport / Green Card for **America the Beautiful Senior Pass**).

---

## 4. Where & How to Display It

| UI Surface | Layout & Component Design (`80–250` Line Modular Components) |
|---|---|
| **Category 15 Hub (`/categories/senior-citizens-and-retirement-benefits`)** | **1. Hero & Quick-Action Strip:** *"Age & Benefit Fast-Check"* strip (`Age: 55+ \| 60+ \| 62+ \| 65+ \| Caregiver`, `ZIP / State`, `Homeowner vs. Renter`) + disclaimer banner (*Direct official portals & local Area Agencies on Aging only—we never take fees or file applications on your behalf*).<br>**2. Sticky 6-Subsection Anchor Nav (`15.1`–`15.6`)** with **2026–2027 Alerts Callout** (`+3.6% 2027 COLA`, `$6,000 Senior Deduction [2025–2028]`, `PACE` & `SCSEP` age 55+ rules).<br>**3. Local Aging & Tax Relief Service Finder (`ServiceProvider` Cards):** Enter ZIP/County -> shows nearest **Area Agency on Aging (`AAA`)**, **Regional ACL Pension Counseling Project** (auto-matched by state), **County Tax Assessor** (Senior Homestead/Freeze link), **IRS `TCE` Free Tax Site**, and **CMS Home Health Agencies** (`data.cms.gov`). |
| **Opportunity & Benefit Cards** | Displays: **Minimum Age Badge** (`Age 55+`, `Age 60+`, `Age 62+`, `Age 65+`, `No Age Cap [Pension]`), **Program Type Pill** (`Entitlement`, `Property Tax Relief`, `Tax Deduction`, `Nutrition / Caregiver`, `Paid Training`, `Recreation Concession`), **Income/Means-Test Badge** (`No Income Test`, `≤125% FPL`, `≤185% FPL`, `MAGI Phaseout`, `Homeowner / Renter`), **Benefit / Value Highlight** (`$1,029/mo 2027 SSI`, `$6,000 Deduction`, `$80 Lifetime Pass`, `Free Legal Pension Help`), and **Official Portal CTA**. |
| **Category 15 Filter Bar** | - **Minimum Age:** `All`, `55+ (SCSEP / PACE / Grandparent)`, `60+ (OAA Meals / TCE / SFMNP)`, `62+ (SSA Early / NPS Senior Pass)`, `65+ (Medicare / SSI Aged / Tax Relief)`, `Caregiver (18+)`<br>- **Income Rule:** `No Income/Asset Test`, `Low-Income / FPL-Based`, `Middle-Income MAGI Phaseout`, `Pension / Retirement Recovery`<br>- **Housing Status:** `Homeowner (Property Tax Relief)`, `Renter (Circuit Breaker / Renter Rebate)`, `Any`<br>- **Location:** `Federal (Nationwide)`, `State (50 States + DC)`, `County / City / AAA` |
| **Program Detail View (`/opportunities/[slug]`)** | Preserves all **15 Standard Detail Fields** alongside 4 Category-15 cards: **1. Age, FPL & MAGI Calculator Card** (live `ASPE FPL` threshold for user's state/household size + `$6k` Senior Deduction phaseout check), **2. Conflict & Stacking Notice** (e.g., *PACE vs. Medicare Advantage exclusivity*, *OBBBA `$6,000` deduction stacks with standard deduction*), **3. Document Checklist** (interactive check-off UI—local browser state only), and **4. `ServiceProvider` Local Help Card** (Eldercare Locator `1-800-677-1116`, State ACL Pension Counseling Grantee, County Assessor, & Direct Official Portal button). |
