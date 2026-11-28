# Category 16: Disability & Veterans Support

> **Phase 1 Specification** | Slug: `disability-and-veterans-support` | Launch Market: **USA (Federal, State & County VSOs / CILs)**  
> **Verification Date:** `2026-11-27` (all endpoints, VA `GIDS` JSON API `200`, `datahub.va.gov` `2,116` datasets, `developer.va.gov` Lighthouse APIs, Grants.gov `167` veteran/disability NOFOs, Federal Register v1, `robots.txt`/WAF rules, and 2026–2027 statutory amounts below were verified live).  
> **Non-Negotiable Boundaries:** Discovery, verified disability/service-rating/income eligibility, document checklists, local County Veteran Service Officer (`CVSO`) / accredited `VSO` / Center for Independent Living (`CIL`) routing, and direct links to official portals only. Zero consultancy/claims-agent fees or representation, zero application filing on users' behalf, zero paid data providers.  
> **Critical 2026–2027 Statutory & Policy Accuracy Rules:**
> - **ABLE Age Adjustment Act (Effective `Jan 1, 2026`):** Disability onset cutoff expanded from age `26` to **before age `46`**, making millions more working-age adults and veterans eligible for tax-advantaged **§529A ABLE Accounts** (`$20,000` annual contribution cap + *ABLE to Work*; first **`$100,000`** disregarded for SSI resource limits).
> - **VET TEC 2.0 Reauthorized (Dole Act, P.L. 118-210):** Original pilot expired April 2024, then reauthorized as **VET TEC 2.0** (`VA Form 22-10297`) for programs starting **prior to Sept 30, 2027** (capped at `4,000` paid participants/FY).
> - **SSA Disability Thresholds (`2026` → `2027`):** Non-blind SGA **`$1,690/mo` → `$1,770/mo`**; Blind SGA **`$2,830/mo` → `$2,950/mo`**; SSDI Trial Work Period (`TWP`) trigger **`$1,210/mo` → `$1,270/mo`**.
> - **VA Adaptation & Pension (`FY 2026` → `FY 2027`):** `SAH` max **`$126,526` → `$133,042`** (eff. Oct 1, 2026); `SHA` max **`$25,350` → `$26,654`**; `TRA` up to **`$53,585`** (`SAH` level) / **`$9,568`** (`SHA` level); `HISA` lifetime **`$6,800`** (service-connected / `50%+`) or **`$2,000`** (non-service-connected); VA Pension net worth limit **`$163,699`** (`Dec 1, 2025 – Nov 30, 2026`), `2026` basic MAPR `$17,441` (no dep.) / A&A `$29,093` → `2027` estimated `+3.6%` COLA `$18,069` / `$30,141`.

---

## 1. Subsections & 3-Level Coverage (Federal, State & County/Local)

Category 16 covers all **7 core disability & veteran topics** (`SSDI & SSI disability benefits`, `survivor benefits`, `VA healthcare`, `GI Bill & veteran education`, `VA housing & home loans`, `veteran financial`, `business & caregiver support`) across **7 structured subsections** and all **3 US government levels**.

| Code | Subsection | Level 1 — Federal Coverage | Level 2 — State Coverage (All 50 States + DC) | Level 3 — County, City, VSO & CIL Coverage |
|---|---|---|---|---|
| `16.1` | **SSDI, SSI Disability & Survivor Benefits (`SSA`)** | **SSDI** (work credits, 5-month wait, `2026`/`2027` SGA `$1,690`/`$1,770` non-blind & `$2,830`/`$2,950` blind, `TWP` `$1,210`/`$1,270`, Medicare after 24 mos); **SSI Disability/Blindness (`<65`)** (`$994`/`$1,491` in 2026 → `$1,029`/`$1,544` in 2027, `$2,000`/`$3,000` resource cap, `PASS` & `§1619(b)`); **Survivor & Disabled Adult Child (`DAC`) Benefits** | State **Supplementary Payments (`SSP`)**, state **Disability Determination Services (`DDS`)**, & state **Short-Term Disability Insurance (`SDI`)** (CA, HI, NJ, NY, RI, WA, MA, CT, CO, OR, etc.) | Local **Ticket to Work** Employment Networks (`EN`s) & **`WIPA`** benefits counselors (`choosework.ssa.gov`) |
| `16.2` | **ABLE Accounts, Work Incentives, `VR` & Independent Living** | **§529A ABLE Accounts** (onset `<46` eff. Jan 1, 2026; `$20,000` cap; `$100,000` SSI exclusion); **State Vocational Rehabilitation (`VR` `84.126`, RSA)**; **Centers for Independent Living (`CILs`)**; **Assistive Technology (`AT Act` `93.464`)**; **Protection & Advocacy (`P&A`/`CAP`, NDRN)**; **OPM Schedule A** federal hiring; **America the Beautiful Access Pass** (`$0` free lifetime pass for permanent disability) | **50-State ABLE Programs** (including out-of-state open plans & state tax deductions), **State `VR` Agencies** & **State AT Programs / Alternative Financing Programs (`AFP`)**, **Medicaid Buy-In for Workers with Disabilities** & **Katie Beckett / TEFRA** | County/regional **Centers for Independent Living (`CILs`)** (`ilru.org`), local **Client Assistance Programs (`CAP`)**, & municipal disability ADA/paratransit passes |
| `16.3` | **VA Compensation, Pension & Survivor Benefits (`VBA`)** | **VA Disability Compensation** (`0%–100%` tax-free, PACT Act toxic-exposure presumptives, `TDIU`, Special Monthly Compensation `SMC`); **VA Pension / Aid & Attendance (`A&A`) / Housebound** (`$163,699` net-worth limit through Nov 30, 2026); **VA Survivors Pension** & **`DIC`** | State **Veterans Affairs Departments (`NASDVA`)**, state veteran bonus / annuity programs (e.g., MA, MN, NJ blind/paraplegic annuities), & **100% P&T Disabled Veteran Property Tax Exemptions** | **County Veteran Service Officers (`CVSO` / `NACVSO`)** & VA-accredited **VSO representatives** (DAV, VFW, American Legion) providing free claim prep |
| `16.4` | **VA Healthcare, Caregiver Support & Mental Health (`VHA`)** | **VA Health Care** (`va.gov/health-care`), **Program of Comprehensive Assistance for Family Caregivers (`PCAFC`)** & **General Caregiver (`PGCSS`)**, **CHAMPVA** (spouses/dependents of P&T veterans), **Vet Centers**, **Veterans Crisis Line (`988` then `1`)**, & **Foreign Medical Program (`FMP`)** | State **Veterans Homes** (skilled nursing/domiciliary), state veteran behavioral-health & peer-support grants (`SSG Fox SPGP`) | **VA Medical Centers (`VAMCs`), CBOCs & Vet Centers** (`developer.va.gov` Facilities API) + county suicide-prevention grantees |
| `16.5` | **GI Bill, `VET TEC 2.0`, `VR&E` & Veteran Employment (`VBA` / `DOL VETS`)** | **Post-9/11 GI Bill (`Ch. 33`)**, **Yellow Ribbon**, **Montgomery GI Bill (`Ch. 30`/`1606`)**, **`DEA` (`Ch. 35`)**, **Fry Scholarship**, **Veteran Readiness & Employment (`VR&E`, Ch. 31)**, **VET TEC 2.0** (`VA Form 22-10297`, through Sept 30, 2027); **DOL `VETS`** (`HVRP 17.805`, `JVSG` DVOP/LVER, `USERRA`) | State **GI Bill / Veteran Tuition Waivers** (e.g., TX Hazlewood Act, WI GI Bill, IL IVG), state **Veteran Hiring Preference**, & state **Apprenticeship GI Bill OJT** approvals | County/AJC **Disabled Veterans' Outreach Program (`DVOP`)** specialists & **GIDS (`va.gov/gids/v1/institutions`)** approved schools/MHA rates |
| `16.6` | **VA Housing, Home Loans & Adaptation Grants (`SAH` / `SHA` / `HISA`)** | **VA-Guaranteed Home Loans** (zero-down, no PMI, funding-fee waiver for service-connected veterans); **Adapted Housing Grants**: **`SAH`** (`$126,526` FY26 → **`$133,042` FY27**), **`SHA`** (`$25,350` FY26 → **`$26,654` FY27**), **`TRA`** (`$53,585` / `$9,568`), **`HISA`** (`$6,800` SC / `$2,000` NSC); **`HUD-VASH`** & **`SSVF` (`64.033`)** | State **Veteran Home Loan Programs** (e.g., TX VLB, CalVet, OR ODVA), state **Veteran Property Tax Homestead / Disabled Vet Exemptions**, & state **Veterans Housing Trust Funds** | Municipal/county **GPD (Grant & Per Diem)** & **`SSVF`** homeless-veteran outreach providers + county property-tax assessor exemption desks |
| `16.7` | **Veteran Business Support & Military Transition (`SBA` / `VBOC`)** | **SBA `VetCert` (`VOSB` / `SDVOSB`)** via **MySBA Certifications** (`certifications.sba.gov`), **Boots to Business (`B2B`)**, **Veterans Business Outreach Centers (`VBOCs`)**, & **Military Reservist EIDL (`MREIDL`)** *(cross-linked cleanly to Cat. 10.7)* | State **SDVOSB / VOSB Procurement Set-Asides** (e.g., CA DVBE, NY SDVOB, VA SWaM), state micro-grants for veteran founders | Regional **`VBOC` / APEX Accelerators** & municipal disabled-veteran contracting preference offices |

### Three-Entity Data Integrity Mapping (Category 16)
1. **`Programme`:** Statutory disability & veteran entitlements (e.g., *SSDI*, *SSI Disability*, *§529A ABLE Account [age <46]*, *State VR 84.126*, *VA Disability Compensation*, *VA Pension / A&A*, *SAH / SHA / HISA*, *Post-9/11 GI Bill*, *VR&E Ch. 31*, *VET TEC 2.0*, *America the Beautiful Access Pass*, *State 100% P&T Veteran Property Tax Exemption*).
2. **`Opportunity`:** Time-bound cycles & notices (e.g., **`167` live Grants.gov `veteran OR disability` NOFOs** incl. `FOA-VETS-27-01` `HVRP` & `VA-GPD-FORECAST-FY2026-FY2028`, *VET TEC 2.0 Annual `4,000`-Slot Cap Windows*, *County Disabled Vet Property Tax Filing Deadlines*, *NIDILRR / ACL AT & Independent Living RFPs*).
3. **`Service Provider`:** Verified local help & facilities mapped via **Service Provider Routing**:
   - **VA Medical Centers, Vet Centers & Regional Benefits Offices** (`developer.va.gov` Facilities API `v1`),
   - **GI Bill-Approved Schools & Employers** (`va.gov/gids/v1/institutions`, `200`),
   - **State Departments of Veterans Affairs (`NASDVA`) & County `VSO`s (`CVSO`)**,
   - **Centers for Independent Living (`CILs`, `ilru.org`)**, **Protection & Advocacy (`ndrn.org`)**, & **Ticket to Work `EN`/`WIPA`** (`choosework.ssa.gov`).

### Cross-Category Deduplication Rules
- **Housing & Homelessness (Cat. 16 vs. Cat. 02):** General Section 8/Public Housing live in **Cat. 02**; veteran/disability-specific **`SAH`/`SHA`/`HISA`/`VA Home Loans`/`HUD-VASH`/`SSVF`** live in **Cat. 16.6** with canonical cross-links.
- **Seniors `65+` vs. Disability/Veterans (Cat. 16 vs. Cat. 15):** General retirement & `SSI Aged (65+)` / Senior Homestead Exemptions live in **Cat. 15**; **`SSDI` / `SSI Disability (<65)` / `ABLE` / `VA Pension A&A` / `100% P&T Veteran Property Tax Exemptions`** live in **Cat. 16**.
- **Education & Business Loans/Certs (Cat. 16 vs. Cat. 07, 08, 10):** Pell/FAFSA live in **Cat. 07** and commercial SBA 7(a) in **Cat. 10**; **GI Bill / `VET TEC 2.0` / `VR&E` / `DEA` / State Hazlewood** live in **Cat. 16.5**, and **SBA `VetCert` (`MySBA`)/`VBOC`/`MREIDL`** link cleanly between **Cat. 16.7** and **Cat. 10.7**.

---

## 2. Exact Free (\$0) Data Sources (Verified Live)

All sources below cost **\$0** for data acquisition. Live HTTP checks, API probes, `robots.txt` inspections, and WAF behavior were verified on `2026-11-27`.

### A. Verified Public Federal APIs, Datasets & Portals

| Source Name | Live-Verified Endpoint / URL | Auth & Cost | Data Provided for Cat. 16 | Live Check & `robots.txt` / Engineering Notes |
|---|---|---|---|---|
| **VA Open Data Portal (`datahub.va.gov` SODA API)** | `GET https://api.us.socrata.com/api/catalog/v1?domains=www.datahub.va.gov` & `GET https://www.datahub.va.gov/resource/5uqy-ph6a.json` | None (`$0`) | **2,116 live VA Socrata datasets** (e.g., `5uqy-ph6a` *Disability Compensation Recipients by County*, `tq29-drkf` *VERA*, `ds6c-w7wj` *Gulf War Cohort*) | **HTTP 200 live-verified** (`resultSetSize: 2116` on `2026-11-27`). Direct SoQL JSON/CSV querying with no API key required. |
| **VA GI Bill Comparison Tool API (`GIDS`)** | `GET https://www.va.gov/gids/v1/institutions?name={query}&per_page=10` | None (`$0`) | Live JSON of GI Bill-approved schools, **`facility_code`**, **Yellow Ribbon (`yr`)**, and **Monthly Housing Allowance (`bah`)** | **HTTP 200 live-verified** *(caught `404` on `api.va.gov/v0/gi/institutions` & `500` on `/gids/v1/zipcode_rates`—use `/gids/v1/institutions`!)*. |
| **VA Lighthouse Developer APIs (`developer.va.gov`)** | `https://developer.va.gov/` (`200`), `GET https://api.va.gov/services/va_facilities/v1/facilities` (`401` confirms live endpoint) | Free self-service API key (`$0`) | **VA Facilities v1** (VAMCs, Vet Centers, VBA offices, cemeteries, wait times), **VA Forms API**, **Benefits Reference Data** | **`developer.va.gov` & `robots.txt` HTTP 200 live-verified**. |
| **`VA.gov` Canonical Program Hub & `robots.txt`** | `https://www.va.gov/{disability,pension,health-care,education,housing-assistance,careers-employment/vocational-rehabilitation,family-and-caregiver-benefits,get-help-from-accredited-representative,homeless/ssvf,homeless/hud-vash.asp}` + `benefits.va.gov/homeloans/adaptedhousing.asp` + `prosthetics.va.gov/psas/hisa2.asp` | None (`$0`) | Official statutory benefit amounts, `SAH`/`SHA`/`HISA`, `VET TEC 2.0` (`vettec-high-tech-program/`), `GI Bill`, `VR&E`, `PCAFC` | **All 13 URLs + `va.gov/robots.txt` HTTP 200 live-verified**. `robots.txt` explicitly permits public content crawling (except `Amazonbot`, search/sign-in/legacy calendar URLs). |
| **Grants.gov Public API (`veteran OR disability`)** | `POST https://api.grants.gov/v1/api/search2` with `{"agencies":"VA\|DOL-VETS\|ED\|HHS-ACL","oppStatuses":"posted\|forecasted"}` or keyword | None (`$0`) | **167 active/forecasted veteran & disability NOFOs** (`33` across `VA\|DOL-VETS\|ED\|HHS-ACL`, incl. `FOA-VETS-27-01` `HVRP` & `VA-GPD-FORECAST-FY2026-FY2028`) | **HTTP 200 live-verified** (`2026-11-27`). |
| **Federal Register API v1 (`VA` & `SSA`)** | `GET https://www.federalregister.gov/api/v1/documents.json?conditions[agencies][]=veterans-affairs-department` | None (`$0`) | **10,000+ VA notices/rules** (SAH/SHA Turner index increases, PACT Act rules, VET TEC 2.0 notices, pension MAPR updates) + **2,747 SSA rules** | **HTTP 200 live-verified** (`2026-11-27`). |
| **Ticket to Work, ABLE NRC, `CIL`s, `P&A`/`NDRN`, `NRD`, `DOL VETS`, `SBA`, `Access Pass`** | `choosework.ssa.gov` (`200` + `robots.txt`), `ablenrc.org` (`200` + `robots.txt`), `ilru.org/.../cil-center-and-association-directory` (`200`), `ndrn.org/.../ndrn-member-agencies/` (`200`), `nrd.gov` (`200` + `robots.txt`), `dol.gov/agencies/vets` (`200`), `certifications.sba.gov` (`200`), `nps.gov/.../interagency-access-pass.htm` (`200`) | None (`$0`) | Official directories for `EN`/`WIPA`, 50-state `ABLE` programs (`<46` rule), `CILs`, `P&A`/`CAP`, National Resource Directory, `DOL VETS`, `MySBA VetCert`, & free `Access Pass` | **All HTTP 200 live-verified** *(caught `000` DNS error on legacy `veteran-owned.certify.sba.gov`—use `certifications.sba.gov`!)*. |
| **WAF-Protected Portals (Deep-Link Only — No Scraping)** | `ssa.gov/*` (`403`), `acl.gov/*` (`403`), `at3center.net` (`403`), `rsa.ed.gov` (`403`), `ed.gov` RSA (`403`), `opm.gov` Schedule A SPPC (`403`), `nacvso.org` (`403`) | N/A (`$0`) | `SSDI`/`SSI` rules, Assistive Tech Act centers, State `VR` (`84.126`), OPM Schedule A, & County VSOs | **Do NOT scrape HTML** (`403` WAF). Populate via Federal Register v1 / SAM.gov API / `nasdva.us` (`200`) and deep-link users cleanly. |

### B. State & County Free Sources (50-State + Local)
1. **NASDVA Directory (`https://www.nasdva.us/`, `200`):** National Association of State Directors of Veterans Affairs—official directory linking all **50 State + Territory Veterans Affairs Departments** (for state veteran tuition waivers, bonuses, state veteran homes, and state property tax exemptions).
2. **Socrata Discovery API (`GET https://api.us.socrata.com/api/catalog/v1`, `200`):** Discovers county-level disabled-veteran tax exemptions & VA county distributions (e.g., Cook County IL `a536-gjbq`, `datahub.va.gov` `5uqy-ph6a`).
3. **50-State ABLE, `VR`, `CIL` & `P&A` Directories (`200`):** Structured 50-state lookup tables sourced cleanly from `ablenrc.org`, `ilru.org`, and `ndrn.org`.

---

## 3. What Data to Display (Standard + Category 16 Fields)

Every Category 16 record displays the **15 standard detail fields** (`id`, `title`, `programType`, `agency`, `jurisdictionLevel`, `state`, `countyOrCity`, `status`, `fundingOrBenefitAmount`, `deadline`, `eligibilitySummary`, `requiredDocuments`, `applicationProcess`, `officialUrl`, `lastVerifiedAt`) plus this typed `categorySpecificData` extension:

```ts
export type DisabilityVeteranSubType =
  | 'ssa_disability_survivor'
  | 'able_independent_living_vr'
  | 'va_compensation_pension'
  | 'va_healthcare_caregiver'
  | 'va_gi_bill_employment'
  | 'va_housing_adaptation'
  | 'veteran_business_tax_concession';

export interface DisabilityVeteranSpecificData {
  subType: DisabilityVeteranSubType;

  // 1. Disability & Military Service Qualification Matrix
  targetGroup: 'civilian_disability' | 'veteran' | 'both_or_dual_eligible' | 'caregiver_survivor';
  minimumVaDisabilityRatingPct?: number | null; // e.g., 0, 10, 30, 50, 70, 100 (P&T)
  serviceConnectedRequired?: boolean;
  wartimeServiceRequired?: boolean;             // true for VA Pension / Aid & Attendance
  dischargeStatusRule?: string;                 // e.g., "Other than dishonorable"
  ableOnsetAgeCutoff?: number;                  // 46 effective Jan 1, 2026 (was 26)
  pactActPresumptiveEligible?: boolean;

  // 2. Work, Income & Asset Thresholds (2026–2027 Verified)
  sgaLimit2026NonBlind?: number;                // 1690/mo (2027: 1770)
  sgaLimit2026Blind?: number;                   // 2830/mo (2027: 2950)
  twpTrigger2026?: number;                      // 1210/mo (2027: 1270)
  vaNetWorthCap?: number;                       // 163699 (Dec 1, 2025 – Nov 30, 2026)
  ableAnnualContributionCap?: number;           // 20000 (+ up to $15,650 ABLE to Work)
  ssiAbleResourceExclusion?: number;            // 100000
  incomeOrMeansTested: boolean;

  // 3. Benefit Caps, Education & Housing Specifics
  benefitAmountDisplay: string;                 // e.g., "SAH up to $133,042 (FY27)", "HISA $6,800 SC / $2,000 NSC", "VET TEC 2.0"
  fy2027CapAmount?: number | null;              // e.g., 133042 (SAH), 26654 (SHA), 53585 (TRA-SAH)
  participantCapNote?: string;                  // e.g., "VET TEC 2.0 capped at 4,000 participants/FY (starts before Sept 30, 2027)"
  taxExemptionType?: string;                    // e.g., "100% P&T Homestead Property Tax Exemption"

  // 4. Verified Directory & API Integration Hooks
  serviceProviderChannel?:
    | 'VA_Facilities_Lighthouse_API'
    | 'VA_GIDS_GI_Bill_API'
    | 'County_VSO_Accredited_Rep'
    | 'State_DVA_NASDVA'
    | 'Center_Independent_Living_ILRU'
    | 'Protection_Advocacy_NDRN'
    | 'SSA_Ticket_to_Work_WIPA'
    | 'SBA_MySBA_VetCert_VBOC';
  gidsFacilityCode?: string;                    // from va.gov/gids/v1/institutions
  vaMonthlyHousingAllowance?: number;           // `bah` field from GIDS
  vaFacilityType?: 'health' | 'benefits' | 'cemetery' | 'vet_center';
  stateContactUrl?: string;
}
```

### Standard Document Checklists (Shown in Category 16 Detail Pages)
- **SSDI / SSI Disability (`SSA`):** Medical records (diagnoses, lab/imaging results, treating physician contacts), work history for last 5–15 years, W-2/tax returns, birth certificate, bank/asset statements (SSI), and onset-age documentation before age `46` (if pairing with **§529A ABLE Account**).
- **VA Disability Compensation, Pension (`A&A`) & Survivor `DIC`:** **`DD Form 214`** (Certificate of Release or Discharge), service treatment & private medical records, nexus/lay statements, dependency documents (marriage/birth certificates), net-worth/income breakdown & unreimbursed medical expenses (`VA Pension / A&A`), or death certificate (`DIC`).
- **VA Housing (`SAH` / `SHA` / `HISA` / Home Loans):** Certificate of Eligibility (`COE` for VA Home Loans), VA rating decision (`SAH`/`SHA` qualifying condition) or VA clinician medical necessity prescription (`HISA`), contractor bids, and proof of home ownership/leaseholder consent.
- **GI Bill / `VET TEC 2.0` / `VR&E` / `SBA VetCert` & `Access Pass`:** Certificate of Eligibility (`COE`), school acceptance / training provider approval (`GIDS` verified), `DD-214`, business ownership/control docs (`51%+` veteran-owned for **MySBA VetCert**), or medical statement of permanent disability (`America the Beautiful Access Pass`).

---

## 4. Where & How to Display It

| UI Surface | Layout & Component Design (`80–250` Line Modular Components) |
|---|---|
| **Category 16 Hub (`/categories/disability-and-veterans-support`)** | **1. Dual-Track Hero & Quick Screener:** Track switcher (`Civilian Disability`, `Veteran / Service Member`, `Caregiver / Survivor`) + quick filters (`VA Rating %`, `Onset Age <46 [ABLE]`, `State / ZIP`) + strict disclaimer (*Official VA, SSA, state & free accredited `VSO`/`CIL` links only—never pay a third-party claims shark*).<br>**2. Sticky 7-Subsection Anchor Nav (`16.1`–`16.7`)** highlighting **2026–2027 Key Changes** (`ABLE Age 46`, `VET TEC 2.0`, `FY27 SAH $133,042`, `2027 SGA $1,770`).<br>**3. Live Service Provider & School Finder (`ServiceProvider` Cards):** Enter State/ZIP -> pulls nearby **VAMCs/Vet Centers** (`VA Facilities API`), **GI Bill Schools & MHA (`bah`)** (`va.gov/gids/v1/institutions`), **State DVA / County `VSO`**, **Centers for Independent Living (`CILs`)**, **Protection & Advocacy (`P&A`)**, and **`Ticket to Work` ENs**. |
| **Opportunity & Benefit Cards** | Displays: **Audience Badge** (`Veteran Only`, `Disability (<65)`, `ABLE <46`, `Survivor / Caregiver`, `Dual-Eligible`), **Service-Rating / Income Tag** (`No VA Rating Needed`, `50%+ / 100% P&T`, `SGA $1,690/$1,770`, `Net Worth ≤$163,699`), **Statutory Cap / Value** (`$133,042 SAH`, `$6,800 HISA`, `$20k ABLE`, `$0 Access Pass`), and **Official Portal CTA**. |
| **Category 16 Filter Bar** | - **Applicant Profile:** `Veteran`, `Active / Transitioning`, `Civilian Disability`, `Family Caregiver / Survivor`<br>- **VA Disability Rating:** `Any / Non-Service-Connected`, `10%–40%`, `50%–90%`, `100% P&T / TDIU`<br>- **Need Type:** `Monthly Income`, `Healthcare & LTC`, `Home Adaptation & Loans`, `Property Tax Exemption`, `Education (GI Bill / VET TEC 2.0)`, `Employment / VR`, `ABLE & Assistive Tech`, `Business (VetCert)`<br>- **Level:** `Federal`, `State (50 States + DC)`, `County VSO / City` |
| **Program Detail View (`/opportunities/[slug]`)** | Preserves all **15 Standard Detail Fields** plus 4 Category-16 modules: **1. Eligibility & Threshold Checker** (`2026/2027` SGA/TWP, ABLE `<46` onset, VA `MAPR` & `$163,699` net-worth guide), **2. FY 2026 vs. FY 2027 Comparison Pill** (shows exact COLA / SAH / SHA effective dates), **3. Interactive Document Checklist** (`DD-214`, `COE`, medical nexus—saved locally only), and **4. Free Accredited Help Card** (links directly to `va.gov/get-help-from-accredited-representative/`, State `NASDVA` office, or nearest `ILRU` Center for Independent Living). |
