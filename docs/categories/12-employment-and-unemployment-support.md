# Category 12: Employment & Unemployment Support

> **Phase 1 Specification** | Slug: `employment-and-unemployment-support` | Launch Market: **USA (Federal, State, County/City)**  
> **Verification Date:** `2026-11-27` (all endpoints, BLS live time series, USAJOBS codelists, O*NET/Federal Bonding `robots.txt` policies, and WAF checks below were verified live).  
> **Non-Negotiable Boundaries:** Discovery, verified UI/DUA/STC eligibility & state filing portals, document checklists, local American Job Center locators, and direct links to official portals only. Zero commercial job-board spam, zero filing claims on users' behalf, zero consultancy, zero paid data providers.

---

## 1. Subsections & 3-Level Coverage (Federal, State, County/City)

Category 12 covers unemployment insurance (`UI`) & disaster unemployment (`DUA`), job-seeker career assistance (`CareerOneStop`, `USAJOBS`, `AJCs`), work-based employment training & wage subsidies (`OJT`, `WOTC`, `Federal Bonding`), and re-employment & workforce programmes (`RESEA`, `STC`, `SEA`, `TAA`) across **5 subsections** and all **3 US government levels**.

| Code | Subsection | Level 1 — Federal Coverage | Level 2 — State Coverage (All 50 States + DC) | Level 3 — County, City & Local Coverage |
|---|---|---|---|---|
| `12.1` | **Unemployment Benefits & Insurance (`UI` / `DUA` / `STC`)** | **DOL Unemployment Insurance (`UI` `17.225`)** federal-state framework; **Disaster Unemployment Assistance (`DUA` `97.034` / `17.225`)** for FEMA-declared disasters (covers self-employed/gig workers ineligible for regular UI); **Trade Readjustment Allowances (`TRA`/`TAA` `17.245`)** | **50-State + DC Unemployment Insurance Portals** (indexed via CareerOneStop `stateresources/unemployment` & `usa.gov/unemployment-benefits`), **Short-Time Compensation (`STC` / Work-Sharing)** (~27 states), **Self-Employment Assistance (`SEA`)** (select states allowing UI while launching a business) | Local **American Job Center (`AJC`)** UI navigator desks & county layoff rapid-response units |
| `12.2` | **Job-Seeker Career Assistance (`CareerOneStop` & `USAJOBS`)** | **DOL CareerOneStop** (`AJCs`, Job Search, State Resources, Veteran Transition); **USAJOBS (`OPM`)** federal civil-service hiring & special hiring paths (`Schedule A` Disability, `Pathways` Students/Grads, Veterans); **Wagner-Peyser Employment Service (`17.207`)**; **O*NET** & **BLS** career/wage intelligence | State Workforce Agency (`SWA`) official job-matching exchanges (e.g., CalJOBS, WorkInTexas, NY JobZone, MassHire) | ~2,400 **American Job Centers (`AJCs`)** offering free resume review, interview prep, career coaching, & computer/job-search labs |
| `12.3` | **Employment Training & Re-Employment (`RESEA` & `Reentry`)** | **RESEA** (Reemployment Services and Eligibility Assessment for UI claimants); **DOL Reentry Employment Opportunities (`REO` `17.270`)**; **Federal Bonding Program** (`bonds4jobs.com` — free `\$5,000–\$25,000` 6-month employer fidelity bonds for justice-involved/at-risk job seekers) | State Reentry Employment & Fair-Chance hiring initiatives, state **Federal Bonding Coordinators**, State **Ticket to Work / Vocational Rehabilitation** *(cross-linked to Cat. 16)* | Local Workforce Development Board (`LWDB`) rapid-response workshops, county reentry employment centers |
| `12.4` | **Wage Support & Hiring Subsidies (`OJT` / `WOTC` / `Transitional`)** | **WIOA On-the-Job Training (`OJT`)** wage reimbursements (`50%–75%` employer wage subsidy to hire & train eligible seekers); **IRS Work Opportunity Tax Credit (`WOTC`)** *(employer-side tax incentive cross-linked to Cat. 10.5)*; **SCSEP (`17.235`)** paid training for 55+ *(cross-linked to Cat. 15)* | State subsidized transitional-jobs & TANF-funded subsidized employment programs (e.g., state wage-subsidy placements for parents/dislocated workers) | Municipal **Summer Youth Employment Programs (`SYEP`)** (e.g., NYC SYEP, One Summer Chicago, Boston Youth Fund) & county subsidized work-experience placements |
| `12.5` | **Workforce & Targeted Employment Programmes** | **SSA Ticket to Work (`choosework.ssa.gov`)** (free employment networks for SSI/SSDI beneficiaries without immediate benefit cliff — *cross-linked to Cat. 16*); **DOL VETS** (`JVSG` / `HVRP` — *cross-linked to Cat. 16*) | State **Dislocated Worker** & **Agricultural / Migrant Seasonal Farmworker** (`NFJP` `17.264`) employment support | County/city industry-sector career hubs (healthcare, green jobs, public transit hiring pipelines) |

### Three-Entity Data Integrity Mapping (Category 12)
1. **`Programme`:** Ongoing schemes (e.g., *State Unemployment Insurance*, *Short-Time Compensation*, *Self-Employment Assistance*, *Wagner-Peyser Career Services*, *RESEA*, *Federal Bonding Program*, *WIOA OJT Wage Subsidies*, *SSA Ticket to Work*).
2. **`Opportunity`:** Time-bound windows & openings (e.g., *FEMA-Triggered Disaster Unemployment Assistance [`DUA`] Windows* with strict 30-day filing deadlines, *Municipal Youth Summer Jobs [`SYEP`] Windows*, *USAJOBS Federal Pathways / Schedule A Announcements*, *Grants.gov DOL REO / HVRP / NFJP NOFOs*).
3. **`Service Provider`:** Local offices & employment hubs (e.g., *American Job Center [AJC]* via CareerOneStop API, *State UI Claims Portal*, *State Federal Bonding Coordinator*, *Ticket to Work Employment Network*).

### Cross-Category Deduplication Rules
- **Vocational Courses, WIOA ITAs & Apprenticeships (Cat. 12 vs. Cat. 08):** Tuition vouchers (`ITAs`), ETPL training schools, registered apprenticeships, CISA courses, and bootcamps live in **Category 08**; Unemployment Insurance (`UI`/`DUA`), job-search/AJC career services, wage subsidies (`OJT`/`SYEP`), `RESEA`, and `Federal Bonding` live in **Category 12** (American Job Centers are canonicalized once and cross-linked).
- **Employer Tax Credits (`WOTC`) (Cat. 12 vs. Cat. 10):** Business-facing tax credit lives in **Category 10 (`10.5`)** and is cross-linked in Category 12 (`12.4`).
- **Senior `SCSEP` (`17.235`) & Disability/Veteran Employment (`Ticket to Work`, `VR&E`, `VETS`) (Cat. 12 vs. Cat. 15 & 16):** Owned by **Cat. 15** and **Cat. 16** respectively and surfaced via cross-links without duplicating records.

---

## 2. Exact Free (\$0) Data Sources (Verified Live)

All sources below cost **\$0** for data acquisition. Live checks from `2026-11-27` are documented below.

### A. Verified Public Federal APIs & Bulk Datasets (Primary Ingestion)

| Source Name | Live-Verified Endpoint / URL | Auth & Cost | Data Provided for Cat. 12 | Live Check & `robots.txt` / Policy Notes |
|---|---|---|---|---|
| **CareerOneStop Web APIs (DOL-Sponsored)** | **State UI / Resources:** `GET https://api.careeronestop.org/v1/stateresources/{userId}/{state}/unemployment/{start}/{limit}`; **UI Rates:** `.../v1/unemployment/{userId}/{location}/{type}`; **AJC Finder:** `.../v1/ajcfinder/{userId}`; **Jobs V2** | Free `userId` + `Bearer` token (`$0`; check registration window) | Official 50-state UI application links, state workforce resources, local unemployment data, & ~2,400 American Job Centers | `careeronestop.org/robots.txt` (`200`) includes `Content-Signal` policy; use official Bearer REST API only. |
| **USAJOBS API (OPM)** | Search: `GET https://data.usajobs.gov/api/search` (Docs: `https://developer.usajobs.gov/`); Codelists: `GET https://data.usajobs.gov/api/codelist/hiringpaths` | Free API key + `Host` & `User-Agent` email header (`$0`; Codelists keyless) | Official federal job announcements (`Schedule A` disability, `Veterans`, `Students/Pathways`, `Remote`) | **HTTP 200 live-verified** on both `developer.usajobs.gov` and `codelist/hiringpaths`. |
| **BLS Public Data API v2** | `GET/POST https://api.bls.gov/publicAPI/v2/timeseries/data/` (e.g., `LNS14000000`) | Free BLS registration key for higher limits (`$0`; v2 GET works keyless for light queries) | Live official national/state/county unemployment rates & labor market series (verified Oct 2026 `4.1%`) | **HTTP 200 live-verified**. |
| **O*NET Database & Web Services API v2** | Bulk CSV/SQL/JSON: `https://www.onetcenter.org/database.html`; REST API v2: `https://services.onetcenter.org/` | None for bulk CSV; free `X-API-Key` for REST v2 (`$0`) | Standardized occupation codes, skills, job zones, & career-transition mappings | **HTTP 200 live-verified** (`onetcenter.org/robots.txt` `200`). |
| **OpenFEMA API (DUA Triggers)** | `GET https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries` (`$filter=ihProgramDeclared eq true`) | None (`$0`) | Flags disaster counties triggering **Disaster Unemployment Assistance (`DUA` `97.034`)** windows | **HTTP 200 live-verified** (shared with Cat. 01). |
| **Federal Bonding Program & SSA Ticket to Work** | `https://www.bonds4jobs.com/` (`200`), `https://choosework.ssa.gov/` (`200`), `https://www.usa.gov/unemployment-benefits` (`200`) | None (`$0`) | Free fidelity bonding (`$5k–$25k` for justice-involved/at-risk seekers), Ticket to Work info, & UI consumer guides | **All 3 HTTP 200 live-verified**. `bonds4jobs.com/robots.txt` (`200`) includes `Content-Signal` policy. |
| **SAM.gov, Grants.gov, Data.gov v4** | SAM.gov ALN API/Extracts (`17.225`, `97.034`, `17.207`, `17.270`, `17.245`, `17.235`); Grants.gov `search2`/`fetchOpportunity` | None / Free key (`$0`) | Federal UI/DUA/REO/Wagner-Peyser programme metadata & active workforce NOFOs | Live-verified in Cat. 01; **no scraping SAM.gov**. |

### B. WAF Notes & State / Municipal Free Sources
- **`oui.doleta.gov/unemploy/statelaws.asp`:** Returned **`403 Forbidden`** to bare script UA—do not scrape; ingest state UI links via **CareerOneStop `stateresources`** API and official state workforce `.gov` portals, and maintain curated annual state UI weekly-benefit caps from published PDF/state sources.
- **State Workforce Portals & Municipal Youth/Subsidy Datasets:** Socrata Discovery API (`GET https://api.us.socrata.com/api/catalog/v1?q=youth+employment+OR+unemployment`, `200`) + Data.gov v4 for city `SYEP`, state WARN layoff notices (`Worker Adjustment and Retraining Notification` feeds — great proactive trigger for Dislocated Worker/OJT/UI outreach!), and local workforce board portals.

---

## 3. What Data to Display (Standard + Category 12 Fields)

### Standard Fields + Category 12 `categorySpecificData` Contract

```ts
export interface EmploymentUnemploymentSpecificData {
  subsection:
    | 'unemployment_benefits_insurance'
    | 'job_seeker_career_assistance'
    | 'employment_training_reemployment'
    | 'wage_support_hiring_subsidies'
    | 'workforce_targeted_programmes';
  supportFormat:
    | 'cash_unemployment_benefit'
    | 'work_sharing_stc'
    | 'self_employment_allowance_sea'
    | 'disaster_unemployment_dua'
    | 'career_counseling_ajc'
    | 'job_exchange_federal_state'
    | 'wage_subsidy_ojt_or_syep'
    | 'fidelity_bond_risk_mitigation'
    | 'reemployment_coaching_resea';
  assistanceListingNumber?: string; // e.g. "17.225", "97.034", "17.207", "17.270", "17.245"
  uiBenefitParameters?: {           // State-specific UI metrics (when subsection = unemployment_benefits_insurance)
    minWeeklyBenefitUsd?: number;
    maxWeeklyBenefitUsd?: number;
    maxBenefitWeeks?: number;       // Typically 12–26 weeks depending on state
    waitingWeekRequired?: boolean;
    workSearchRequired?: boolean;   // Waived during approved training / STC / SEA in select states
    stcWorkSharingAvailable?: boolean;
    seaSelfEmploymentAvailable?: boolean;
  };
  duaTrigger?: {                    // Synced from OpenFEMA DisasterDeclarationsSummaries
    femaDisasterNumber?: string;
    filingDeadlineDaysFromAnnouncement?: number; // Typically 30 days (strict!)
    coversSelfEmployedAndGig?: boolean;
  };
  wageSubsidyTerms?: {
    subsidyPercentOfWage?: string;  // e.g. "50%–75% employer reimbursement (WIOA OJT)"
    bondCoverageUsd?: number;       // e.g. $5,000–$25,000 (Federal Bonding)
    paidHourlyYouthProgram?: boolean; // e.g. SYEP
  };
  targetJobSeekerGroups?: Array<
    | 'recently_laid_off'
    | 'self_employed_gig_disaster'
    | 'justice_involved_reentry'
    | 'youth_14_to_24'
    | 'long_term_unemployed'
    | 'persons_with_disabilities'
    | 'veterans'
    | 'seniors_55_plus'
  >;
  crossCategoryRef?: {
    category: string;               // e.g. "08" (WIOA ITAs), "10" (WOTC), "15" (SCSEP), "16" (Ticket to Work/VETS)
    note: string;
  };
}
```

### Standard Required Documents Checklist Patterns (Category 12)
- **State Unemployment Insurance (`UI`):** Government photo ID & SSN; last 18 months of employer names, addresses, dates worked, and gross wages (`W-2` / pay stubs); reason for separation/layoff notice; bank routing & account numbers for direct deposit.
- **Disaster Unemployment Assistance (`DUA` `97.034`):** Everything above PLUS `Schedule C` / `1099` / tax return (if self-employed or gig worker) and proof of disaster-caused work interruption (must apply within state DUA deadline—often **30 days**!).
- **American Job Center / `OJT` / `Federal Bonding`:** Photo ID, work authorization (`I-9`), resume, UI claim confirmation or layoff letter (for Dislocated Worker / RESEA), or employer job offer (for Federal Bonding issuance).

---

## 4. Where & How to Display It

### A. Category 12 Hub & Listing Cards
- **Location:** `/categories/employment-and-unemployment-support` and Category 12 results in `/explore`.
- **Card Anatomy:**
  1. **Top Badge Row:** `EntityType` + `SourceClassification` + `Support Format` pill (`Unemployment Insurance`, `Disaster UI (DUA)`, `Free Career Coaching`, `Wage Subsidy (OJT)`, `Federal Bonding`) + `Status` (`Ongoing`, `Open [30-Day DUA Window]`, `Seasonal [SYEP]`).
  2. **Header:** Programme / State UI Agency / Job Center Name + Jurisdiction (`State: [XX]`, `County/City`, `Federal`) + Assistance Type.
  3. **Benefit & Action Strip:** State UI Weekly Cap & Max Weeks (e.g., *"Up to \$X/wk · Up to Y weeks"*), Target Group chips (`Laid-Off Workers`, `Self-Employed [DUA]`, `Reentry`, `Youth`), and Work-Search / Deadline indicator.
  4. **Footer:** `Last Verified: YYYY-MM-DD` + Actions (`Save`, `Compare`, `Track`, `Official Portal ↗`).

### B. Category 12 Filter Controls
1. **Location Cascade:** Country (`US`) → State (`All 50 + DC` — critical since every state sets its own UI benefit caps, duration, STC, and SEA rules!) → County / City.
2. **Subsection Chips:** `Unemployment Insurance (UI/DUA/STC)`, `Career & Job Assistance (AJC/USAJOBS)`, `Re-Employment & Reentry (RESEA/Bonding)`, `Wage Support & Subsidies (OJT/SYEP)`.
3. **Situation Filter:** `Recently Laid Off`, `Self-Employed / Disaster Affected`, `Reduced Hours (Work-Sharing STC)`, `Justice-Involved / Reentry`, `Youth / Summer Jobs`, `Disability / Senior / Veteran`.

### C. Opportunity / Programme Detail Page (`/opportunities/[slug]`)
1. **Hero & Strict Filing-Deadline Banner:** For `UI` & `DUA`, emphasizes **file immediately in the state where you worked** (and highlights strict 30-day `DUA` deadlines for active FEMA disaster counties), `Last Verified` date, and **"File / Apply on Official State Portal ↗"** CTA.
2. **State UI Rules & Benefit Comparison Card:** Displays state weekly benefit range, max weeks, waiting-week rule, and whether `STC` (Work-Sharing) or `SEA` (Self-Employment Assistance) exists in that state.
3. **Local American Job Center (`AJC`) Panel:** Surfaces nearest AJC locations/phones from CareerOneStop `ajcfinder` + local labor-market unemployment context from BLS API v2.
4. **Interactive Required-Documents Checklist & Cross-Links:** Interactive checkable docs + weekly certification self-tracking reminders + cross-links to **Cat. 08** (WIOA ITAs & free training), **Cat. 10.5** (`WOTC`), **Cat. 15** (`SCSEP`), and **Cat. 16** (`Ticket to Work` / `VETS`).
