# Category 04: Childcare & Family Support

> **Phase 1 Specification** | Slug: `childcare-and-family-support` | Launch Market: **USA (Federal, State, County/City)**  
> **Verification Date:** `2026-11-27` (all endpoints, dataset IDs, `robots.txt` policies, WAF behaviors, and 2026 state PFL statuses below were verified live).  
> **Non-Negotiable Boundaries:** Discovery, verified eligibility/income rules, document checklists, local provider/meal-site locators, and direct links to official portals only. Zero consultancy/lead-routing, zero application submission on users' behalf, zero paid data providers.

---

## 1. Subsections & 3-Level Coverage (Federal, State, County/City)

Category 04 covers childcare subsidies, Head Start/early childhood, parental & maternity/paternity benefits, child/family support, foster & adoption assistance, and child nutrition/school meal programmes across **6 subsections** and all **3 US government levels**.

| Code | Subsection | Level 1 — Federal Coverage | Level 2 — State Coverage (All 50 States + DC) | Level 3 — County, City & Local Coverage |
|---|---|---|---|---|
| `04.1` | **Childcare Subsidies & Pre-K (CCDF)** | **CCDF / CCDBG** (`93.575` Discretionary & `93.596` Mandatory/Matching) via HHS ACF Office of Child Care & `ChildCare.gov`; **IRS Child and Dependent Care Tax Credit** (`Form 2441` / `Topic 602`); Dependent Care FSA rules | **50-State + DC Child Care Assistance / Subsidy Portals** (indexed via `ChildCare.gov/state-resources`), State Universal / Targeted **Pre-K** programmes, State Child Care Tax Credits | County/city CCDF subsidy intake offices, local **Child Care Resource & Referral (CCR&R)** agencies, municipal Pre-K/3-K programmes, licensed childcare provider registries (Socrata/state open data) |
| `04.2` | **Head Start & Early Childhood** | **Head Start & Early Head Start** (`93.600`), Migrant & Seasonal Head Start, AI/AN Head Start via HHS OHS; **MIECHV** Home Visiting (`93.870`, HRSA); **Healthy Start** (`93.926`, HRSA) | State Head Start Collaboration Offices, State MIECHV home-visiting networks (Nurse-Family Partnership, Healthy Families) | Local **Head Start / Early Head Start Center grantees & sites** nationwide, local county home-visiting intake agencies |
| `04.3` | **Parental Benefits, Maternity & Paternity Support** | **FMLA** (unpaid job-protected leave, DOL); **FEPLA** (paid parental leave for federal employees); **HRSA National Maternal Mental Health Hotline** (`1-833-TLC-MAMA`) | **State Paid Family & Medical Leave (PFML / PFL / TDI-SDI)** — active paying states in 2026: **CA, NY, NJ, WA, DC, MA, CT, OR, CO, RI**, plus 2026 benefit launches in **DE** (Jan 2026), **MN** (Jan 2026), **ME** (May 2026), and enacted upcoming **MD / VA**; State Medicaid 12-month postpartum coverage *(cross-linked to Cat. 03)* | Municipal/county parental leave supplements & local maternal/newborn nurse-visiting programs |
| `04.4` | **Child Benefits & Family Assistance** | **Child Support Services (OCSS / Title IV-D, `93.563`)**; **Title IV-B** Family Preservation & Support (`93.556` / `93.645`) *(Note: `TANF`, `Child Tax Credit`, `EITC` live in Cat. 01; `CHIP` in Cat. 03)* | State Child Support Enforcement portals (all 50 states + DC), State Family Resource & Kinship Navigator programmes | County/municipal Child Support offices, local Family Resource Centers (FRCs), `CSBG` family stabilization programs *(cross-linked to Cat. 01)* |
| `04.5` | **Foster & Adoption Support** | **Title IV-E Foster Care** (`93.658`), **Title IV-E Adoption Assistance** (`93.659`), **Chafee Foster Care Independence & ETV** (`93.674`), **Guardianship Assistance (GAP `93.090`)**, **IRS Adoption Credit** (`Form 8839` / `Topic 607`) | State Foster Care Maintenance & Adoption Subsidy schedules, State Kinship Care & Post-Adoption support, State **Foster Youth Tuition Waivers** *(cross-linked to Cat. 07)* | County child welfare / foster care agencies, local Chafee transition coordinators, local foster/kinship support networks (`AdoptUSKids` state contacts) |
| `04.6` | **Nutrition & School Meal Programmes** | **USDA National School Lunch Program (`NSLP` `10.555`)**, **School Breakfast Program (`SBP` `10.553`)**, **Community Eligibility Provision (`CEP`)**, **CACFP** (`10.558`), **Summer Food Service Program (`SFSP` `10.559` / SUN Meals)** *(Note: `SNAP`, `WIC`, `Summer EBT` `10.646` live in Cat. 01)* | State Department of Education / Child Nutrition agencies administering NSLP, CEP school lists, CACFP, and Summer Meals | Local school district free/reduced meal portals, local **Summer Meals Sites** (USDA ArcGIS FeatureServer), CACFP daycare/afterschool meal sponsors |

### Three-Entity Data Integrity Mapping (Category 04)
1. **`Programme`:** Ongoing schemes (e.g., *State CCDF Childcare Subsidy*, *Head Start / Early Head Start*, *State Paid Family & Medical Leave*, *IRS Child & Dependent Care Credit*, *IRS Adoption Credit*, *Title IV-E Adoption/Foster Assistance*, *Chafee ETV*, *NSLP / SBP / CEP*, *Child Support Services*).
2. **`Opportunity`:** Time-bound windows & grants (e.g., *Annual Summer Meals [SFSP] Operating Window*, *City Pre-K / 3-K Enrollment Window*, *State/Local Childcare Scholarship Waitlist Opening*, *Grants.gov ACF/Head Start/MIECHV NOFOs*).
3. **`Service Provider`:** Local delivery sites (e.g., *Head Start / Early Head Start Center*, *Licensed Childcare Provider accepting CCDF Subsidies*, *Local CCR&R Agency*, *Summer Meals Site*, *County Child Support / Child Welfare Office*). Each tracks independent availability (`acceptingSubsidies`, `waitlistStatus`, `operatingDates`).

### Cross-Category Deduplication Rules
- **SNAP, WIC, TANF, Child Tax Credit, Summer EBT (`10.646`) (Cat. 04 vs. Cat. 01):** Owned by **Category 01** and referenced via cross-links in Category 04 without creating duplicate records.
- **Medicaid / CHIP / Postpartum Healthcare / VFC Vaccines (Cat. 04 vs. Cat. 03):** Owned by **Category 03** and cross-linked from Category 04 (`04.3` / `04.4`).
- **Foster Youth College Tuition Waivers / Chafee ETV Higher Ed (Cat. 04 vs. Cat. 07):** Higher-education tuition waivers link between Category 04 (`04.5`) and Category 07 (`Education & Scholarships`) using one canonical record + cross-category tags.

---

## 2. Exact Free (\$0) Data Sources (Verified Live)

All sources below cost **\$0** for data acquisition. Live verification results and `robots.txt` / WAF rules are recorded below.

### A. Verified Public Federal APIs, ArcGIS Services & Bulk Feeds

| Source Name | Live-Verified Endpoint / URL | Auth & Cost | Data Provided for Cat. 04 | Live Check & `robots.txt` / ToS Notes |
|---|---|---|---|---|
| **ChildCare.gov State & Territory Resources** | `GET https://www.childcare.gov/state-resources` | None (`$0`) | Official 50-state + DC links for CCDF childcare subsidies, CCR&Rs, licensing agencies, Pre-K, and special-needs programs | **HTTP 200 live-verified**. `childcare.gov/robots.txt` (`200`) permits public resource pages. |
| **Data.gov Catalog API v4 (Head Start & Childcare)** | `GET https://api.gsa.gov/technology/datagov/v4/search?q=%22Head+Start+Center+Locations%22&api_key={key}` (`314589aa-553f-43f4-b4d8-126800fced74`) & `?q=licensed+child+care+providers` | Free `api.data.gov` key (`DEMO_KEY` for light tests) | Metadata & distribution links for Head Start Center Locations (`HSESReports1` XLS / `HeadStartOffices`) and state licensed childcare datasets | **HTTP 200 live-verified**. |
| **Office of Head Start (`HeadStart.gov`) Bulk Feeds** | Portal: `https://headstart.gov/` & Legacy Locator: `https://eclkc.ohs.acf.hhs.gov/center-locator` (CSV / JSON / XML service location datasets refreshed daily) | None (`$0`) | National active Head Start, Early Head Start, Migrant/Seasonal, and AI/AN center locations, addresses, phone, grant numbers | **WAF Notice:** `headstart.gov/` and `headstart.gov/robots.txt` returned **`403 Forbidden`** to bare script UAs. Use official browser/registered dataset downloads or Data.gov v4 metadata rather than scraping. |
| **USDA FNS ArcGIS Hub — Summer Meals** | Hub API: `https://usda-fns.hub.arcgis.com/api/v3/datasets?q=Summer%20Meals`; **Summer Meals FeatureServer:** `GET https://services.arcgis.com/tNJpAOha4mODLkXz/arcgis/rest/services/Summer_Meals/FeatureServer/0/query?where=1=1&outFields=*&f=json`; **Schools Layer:** `https://services2.arcgis.com/JXM7H0xLUt6gLJKr/arcgis/rest/services/Summer_Meals_Schools/FeatureServer` | None (`$0`) | Live summer meal sites: `Sponsor_Organization`, `Address`, `Zipcode`, `Start_Date`, `End_Date`, `Day_of_Operation`, `Hours_of_Operation`, `X`, `Y` | **HTTP 200 live-verified** on both Hub API and `Summer_Meals/FeatureServer/0/query` with verified field schema. |
| **IRS Tax Credits (`CDCC` & `Adoption Credit`)** | `https://www.irs.gov/taxtopics/tc602` (Child & Dependent Care Credit) & `https://www.irs.gov/taxtopics/tc607` (Adoption Credit) | None (`$0`) | Official annual credit percentages, expense caps, income phase-outs, and refundability rules | **HTTP 200 live-verified** (`irs.gov/robots.txt` `200`). |
| **Child Welfare Information Gateway** | `https://www.childwelfare.gov/` (`sitemap-index.xml`) | None (`$0`) | State-by-state statutes, Title IV-E adoption/foster assistance summaries, kinship navigator & Chafee transition resources | **HTTP 200 live-verified**. `robots.txt` (`200`) sets `User-agent: * / Allow: /`. |
| **SAM.gov, Grants.gov, Data.gov v4, Federal Register v1** | SAM.gov ALN API/Extracts (`93.575`, `93.596`, `93.600`, `93.563`, `93.658`, `93.659`, `93.674`, `93.090`, `10.553`, `10.555`, `10.558`, `10.559`); Grants.gov `search2` & `fetchOpportunity` | None / Free key (`$0`) | Authoritative federal programme descriptions & active Head Start / CCDF / MIECHV / Chafee NOFOs | Live-verified in Cat. 01; **no scraping SAM.gov**. |

### B. State, County & City Free Data Sources (50-State + Local)
1. **State & Local Licensed Childcare Providers (Socrata Discovery API):** `GET https://api.us.socrata.com/api/catalog/v1?q=licensed+child+care+providers` (**HTTP 200 live-verified**) — surfaces state/county SODA JSON tables (e.g., Delaware `data.delaware.gov` datasets `iuzd-3dbt`, `jxu7-wnw2`, `b2xx-x2v9`, plus NY, WA, CA, IL, MD, Austin, NYC open-data tables with license status, capacity, age groups, and subsidy acceptance).
2. **State Paid Family & Medical Leave (`PFML`/`PFL`) Portals:** Reference official DOL tracker `https://www.dol.gov/agencies/wb/state-paid-family-leave-laws` *(note: `dol.gov` & `dol.gov/robots.txt` returned `403` to bare script UAs—do not scrape; link directly to official state PFML `.gov` agencies in CA, NY, NJ, WA, DC, MA, CT, OR, CO, RI, DE, MN, ME, MD, VA)*.
3. **50-State CCDF Subsidies, Child Support (`Title IV-D`) & Title IV-E Adoption Portals:** Seeded from `childcare.gov/state-resources`, `acf.hhs.gov/css`, and `childwelfare.gov`.
4. **Local School District Free/Reduced Meals & Pre-K:** County/city school district portals & state education CEP school eligibility files (via Data.gov v4 / state open data).

### C. Supplementary Non-Governmental Directories (`Nonprofit / Community` Only)
1. **AdoptUSKids (`https://www.adoptuskids.org/`):** State foster care and adoption contact & subsidy guides. `robots.txt` (`200`) permits public info pages while disallowing `/branding-guidelines`, `/_app/ajax/*`, `/_app/gAlert.aspx`, and specific click-and-learn text routes.
2. **Child Care Aware of America (`https://www.childcareaware.org/`):** National CCR&R locator. `robots.txt` (`200`) sets standard WP disallows (`/wp-admin/`, `/feed/`, etc.) + `sitemap_index.xml`. Always label `Nonprofit / Community`.
3. **211 National Data Platform (`https://apiportal.211.org`):** Supplementary local family, diaper/formula, and emergency childcare referrals (trial/governance terms apply; label `Nonprofit / Community`).

---

## 3. What Data to Display (Standard + Category 04 Fields)

### Standard Fields + Category 04 `categorySpecificData` Contract

```ts
export interface ChildcareFamilySpecificData {
  subsection:
    | 'childcare_subsidies_ccdf'
    | 'head_start_early_childhood'
    | 'parental_maternity_paternity_leave'
    | 'child_benefits_family_assistance'
    | 'foster_adoption_support'
    | 'nutrition_school_meals';
  familyBenefitType:
    | 'childcare_voucher_or_subsidy'
    | 'free_preschool_or_head_start'
    | 'paid_family_medical_leave'
    | 'unpaid_job_protected_leave'
    | 'tax_credit'
    | 'foster_or_adoption_subsidy'
    | 'child_support_service'
    | 'home_visiting'
    | 'free_or_reduced_school_meals'
    | 'summer_meal_site';
  assistanceListingNumber?: string; // e.g. "93.575", "93.600", "93.658", "93.659", "93.674", "10.555", "10.559"
  childAgeRange?: {
    minAgeMonths?: number;
    maxAgeYears?: number;           // e.g. 0–5 (Head Start), 0–12 (CCDF/CDCC), 0–18 (School/Summer Meals), 18–26 (Chafee)
    notes?: string;
  };
  incomeStandard?: {
    basis: 'fpl_percentage' | 'smi_percentage' | 'categorical_foster_tanf_snap' | 'no_income_limit_payroll_funded' | 'agi_phaseout';
    thresholdPercent?: number;      // e.g. 100% FPL (Head Start), 85% SMI (federal CCDF cap), 130%/185% FPL (NSLP free/reduced)
    referenceYear?: number;
  };
  paidLeaveTerms?: {                // For state PFML / PFL
    wageReplacementPercent?: string; // e.g. "60%–90% of average weekly wage"
    maxDurationWeeks?: number;       // e.g. 12 weeks bonding
    effectiveDate?: string;          // e.g. "2026-01-01" (DE/MN), "2026-05-01" (ME)
    jobProtected?: boolean;
  };
  providerSiteDetails?: {           // For Head Start centers, licensed providers, Summer Meals sites
    acceptsCcdfSubsidy?: boolean;
    licenseStatus?: string;
    licensedCapacity?: number;
    waitlistStatus?: 'open' | 'waitlist_closed' | 'seasonal' | 'not_applicable';
    operatingSchedule?: string;     // e.g. Summer_Meals Day_of_Operation + Hours_of_Operation
    seasonStartDate?: string;
    seasonEndDate?: string;
  };
  crossCategoryRef?: {
    category: string;               // e.g. "01" (TANF/SNAP/WIC/CTC), "03" (CHIP/Postpartum), "07" (Foster Tuition Waivers)
    note: string;
  };
}
```

### Standard Required Documents Checklist Patterns (Category 04)
- **CCDF Childcare Subsidies & Head Start:** Child's birth certificate/age verification; parent/guardian photo ID; proof of residency; last 30–60 days of pay stubs, tax return, or TANF/SNAP/SSI award letter (categorical eligibility for Head Start/NSLP); proof of work, job search, or school/training enrollment (for CCDF work-activity requirement); immunization records (at enrollment).
- **State Paid Family & Medical Leave (PFML):** State ID; recent `W-2` / pay stubs / employer payroll info; healthcare provider certification (pregnancy/recovery) or birth certificate / foster/adoption placement papers (bonding leave); employer notice confirmation.
- **Foster / Adoption Support & Chafee ETV:** Court placement/custody decree or adoption assistance agreement; special-needs/Title IV-E eligibility determination; proof of school/vocational enrollment (for Chafee ETV).
- **School Meals (`NSLP`/`SBP`) vs. Summer Meals (`SFSP`):** School Meals: household income/SNAP/TANF case number on district application (zero application needed at `CEP` universal-free schools). **Summer Meals (`SFSP`) sites:** Typically walk-in for children 18 and under with **no income paperwork or ID required**.

---

## 4. Where & How to Display It

### A. Category 04 Hub & Listing Cards
- **Location:** `/categories/childcare-and-family-support` and Category 04 results in `/explore`.
- **Card Anatomy:**
  1. **Top Badge Row:** `EntityType` (`Programme` / `Opportunity` / `Service Provider`) + `SourceClassification` + `Status` (`Ongoing`, `Open`, `Seasonal`, `Waitlist Closed`, `Upcoming [Effective Date]`).
  2. **Header:** Programme / Center / Meal Site Title + Department (`HHS ACF`, `USDA FNS`, `State Labor/PFML`, `State DSS`, `County`) + Geography Level badge.
  3. **Family & Age Snapshot Strip:** Child Age Badge (`0–3 Early Head Start`, `3–5 Head Start`, `0–12 CCDF`, `0–18 Meals`), Income/Funding Tag (`≤ 100% FPL`, `≤ 85% SMI`, `Payroll-Funded PFL`, `No Paperwork Walk-In`), and Benefit Summary (`Subsidized Care`, `12 Weeks Paid Leave`, `Free Summer Meals`).
  4. **Footer:** `Last Verified: YYYY-MM-DD` + Actions (`Save`, `Compare`, `Track`, `Official Portal ↗`).

### B. Category 04 Filter Controls
1. **Location Cascade:** Country (`US`) → State (`All 50 + DC`) → County / City / ZIP radius (essential for local Head Start centers, licensed subsidy providers, and Summer Meals sites).
2. **Subsection Chips:** `Childcare Subsidies (CCDF)`, `Head Start`, `Paid Family & Parental Leave`, `Child & Family Support`, `Foster & Adoption`, `School & Summer Meals`.
3. **Child Age & Life-Event Filter:** `Expecting / Newborn (0–12 mo)`, `Toddler (1–3)`, `Preschool (3–5)`, `School-Age (5–12)`, `Teen / Transitioning Foster Youth (13–21+)`.
4. **Subsidy / Availability Filter:** `Accepts CCDF Subsidies`, `Free / No Income Test (CEP / SFSP)`, `State Paid Leave Available`, `Hide Waitlist Closed Providers`.

### C. Opportunity / Programme / Site Detail Page (`/opportunities/[slug]`)
1. **Hero & Provenance Banner:** Title, Age Range, Income Basis (`FPL` vs. `SMI` vs. `Payroll PFML`), Status (`Open` / `Waitlist Closed` / `Upcoming Effective Date`), `Last Verified` date, and **"Apply on Official Portal ↗"** CTA.
2. **Eligibility & Benefit Rules Card:** Displays state CCDF `% SMI` or Head Start `100% FPL` limits, or State PFML wage-replacement % + max weeks + job-protection rules.
3. **Local Centers & Meal Sites Panel:** For `Head Start`, `CCDF`, and `Summer Meals`, displays nearby `Service Provider` locations with address, operating hours/days, seasonal dates, subsidy acceptance, and waitlist status.
4. **Interactive Required-Documents Checklist & Cross-Links:** Interactive checkable docs list + export + non-duplicative cross-links to **Cat. 01** (`SNAP`, `WIC`, `TANF`, `CTC`, `Summer EBT`), **Cat. 03** (`CHIP`, `Postpartum Medicaid`), and **Cat. 07** (`Foster Tuition Waivers`).
