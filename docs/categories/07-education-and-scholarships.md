# Category 07: Education & Scholarships

> **Phase 1 Specification** | Slug: `education-and-scholarships` | Launch Market: **USA (Federal, State, County/City)**  
> **Verification Date:** `2026-11-27` (all APIs, Pell Grant figures, SAVE-plan status, `robots.txt` policies, and URLs below were verified live).  
> **Non-Negotiable Boundaries:** Discovery, verified eligibility/FAFSA/repayment rules, document checklists, institutional aid metrics, and direct links to official portals only. Zero paid scholarship brokers, zero application submission on users' behalf, zero consultancy/lead-routing, zero paid data providers.

---

## 1. Subsections & 3-Level Coverage (Federal, State, County/City)

Category 07 covers student grants, tuition assistance & free community college, scholarships & fellowships, free education access programmes, loan forgiveness & repayment programmes, and academic research funding across **6 subsections** and all **3 US government levels**.

| Code | Subsection | Level 1 — Federal Coverage | Level 2 — State Coverage (All 50 States + DC) | Level 3 — County, City & Institutional Coverage |
|---|---|---|---|---|
| `07.1` | **Student Grants (Pell Grants & Federal Aid)** | **Federal Pell Grant** (`84.063`, max **\$7,395** for both `2025–2026` & `2026–2027`), **FSEOG** (`84.007`), **TEACH Grant** (`84.379`), **Iraq & Afghanistan Service Grant / Children of Fallen Heroes**, **Federal Work-Study** (`84.033`), **FAFSA** (`usa.gov/fafsa`); **IRS AOTC** (up to `\$2,500/student`, `\$1,000` refundable) & **LLC** (up to `\$2,000/return`) | State need-based & merit student grants across all 50 states + DC (e.g., CA Cal Grant, NY TAP, TX TEXAS Grant, FL Bright Futures, GA HOPE, WA College Grant, NJ TAG) | Municipal & county college-access grants, public university institutional Pell-matching promises (queried via College Scorecard) |
| `07.2` | **Tuition Assistance & Free Education Programmes** | **TRIO** (`84.042` Student Support Services, `84.044` Talent Search, `84.047` Upward Bound), **GEAR UP** (`84.334`), **Adult Education & Family Literacy (AEFLA `84.002` — free GED/HSE/ESL)**, **Chafee ETV** *(cross-linked to Cat. 04.5)* | **State Free Community College / Last-Dollar Promise Programs** (>25 states, e.g., MA MassEducate/MassReconnect, MI Reconnect & Community College Guarantee, NM Opportunity & Lottery Scholarships, NY SUNY/CUNY Reconnect, TN Promise/Reconnect, CT/MN/ME/OR/RI), **State Foster Care & Senior Tuition Waivers** | **Municipal / County College Promise Programs** (e.g., Kalamazoo Promise, Pittsburgh Promise, Detroit Promise), public library / community-college free HSE/ESL centers |
| `07.3` | **Scholarships & Fellowships** | **DOL CareerOneStop Scholarship Finder** (`9,500+` vetted scholarships), **AmeriCorps Segal Education Award** (`94.006`), **DoD SMART Scholarship**, **State Dept. Gilman / Fulbright / Boren**, **NSF GRFP** & **CyberCorps SFS**, **DOE SCGSR** | State STEM, teaching, nursing, and public-service scholarship fellowships | County/city civic & school-district public scholarship portals, local municipal workforce-scholarship funds |
| `07.4` | **Student Loan Forgiveness & Repayment Programmes** | **PSLF** (Public Service Loan Forgiveness + PSLF Buyback), **Teacher Loan Forgiveness**, **IBR / Active IDR Plans** *(Important 2026 status: **SAVE Plan ended/vacated**; time in SAVE forbearance generally does not count toward IDR/PSLF without buyback/plan switch)*, **TPD Discharge**, **NHSC Loan Repayment** (`hrsa.gov`), **HRSA Nurse Corps LRP**, **NIH LRP**, **DOJ John R. Justice**, **USDA VetMed LRP** | State health-professional, teacher, rural-attorney, and public-interest loan repayment assistance programs (SLRPs) | County/city rural-hospital & underserved-school-district employer loan-repayment matches |
| `07.5` | **Academic Research Funding** | **NSF Awards & Fellowships** (`47.076` STEM Ed, **REU**, **S-STEM**), **NIH Fellowships & Training Grants** (`F31`, `F32`, `K99`, `T32` via NIH RePORTER), **USDA NIFA** fellowships, **NEH** (`neh.gov/grants`) & **NEA** (`arts.gov/grants`) individual research fellowships | State university research consortium & state science/innovation academic fellowships | Public university campus research-grant & undergraduate research offices |

### Three-Entity Data Integrity Mapping (Category 07)
1. **`Programme`:** Ongoing schemes (e.g., *Federal Pell Grant*, *FSEOG*, *TEACH Grant*, *Federal Work-Study*, *PSLF*, *IBR*, *IRS AOTC/LLC*, *State Free Community College / Promise*, *State Need-Based Grants*, *AEFLA Free Adult Ed*).
2. **`Opportunity`:** Time-bound cycles & competitive calls (e.g., *FAFSA Submission Cycle*, *State Grant Priority Deadlines*, *NSF GRFP / S-STEM / REU Solicitation*, *NIH F31/F32 Cycle*, *NHSC/NIH LRP Application Window*, *CareerOneStop Vetted Scholarship Deadlines*, *Grants.gov Education/Research NOFOs*).
3. **`Service Provider`:** Institutions & local delivery centers (e.g., *Title IV Eligible Colleges & Community Colleges* from **College Scorecard API**, *TRIO / GEAR UP Campus Centers*, *Adult Education AEFLA Centers*).

### Cross-Category Deduplication Rules
- **GI Bill, Fry Scholarship, VR&E & Military Tuition Assistance (Cat. 07 vs. Cat. 16):** Owned by **Category 16** (`Disability & Veterans Support`) and cross-linked here.
- **WIOA Vocational Training, Apprenticeships & Job Corps (Cat. 07 vs. Cat. 08):** Owned by **Category 08** (`Free Training & Skill Development`); Category 07 focuses on degree/certificate academic aid, scholarships, loan forgiveness, and adult literacy (`AEFLA`) / free college promises.
- **Chafee ETV & State Foster Care Tuition Waivers (Cat. 07 vs. Cat. 04):** Canonical records linked across Cat. 04 (`04.5`) and Cat. 07 (`07.2`) without duplicate entries.
- **NEH / NEA Institutional Nonprofit Grants (Cat. 07 vs. Cat. 11):** Organizational arts/humanities grants live in **Cat. 11**; individual researcher/faculty fellowships live in **Cat. 07 (`07.5`)**.

---

## 2. Exact Free (\$0) Data Sources (Verified Live)

All sources below cost **\$0** for data acquisition. Live checks from `2026-11-27` are documented below.

### A. Verified Public Federal APIs & Datasets (Primary Ingestion)

| Source Name | Live-Verified Endpoint / URL | Auth & Cost | Data Provided for Cat. 07 | Live Check & Policy Notes |
|---|---|---|---|---|
| **US Dept. of Education College Scorecard API** | `GET https://api.data.gov/ed/collegescorecard/v1/schools?api_key={key}` (`https://collegescorecard.ed.gov/data/api-documentation/`) | Free `api.data.gov` key (`DEMO_KEY` works for light testing) | All Title IV US colleges/community colleges: tuition (in-state/out-of-state), net price by income bracket, `pell_grant_rate`, federal loan rates, completion & earnings | **HTTP 200 live-verified** (`664` CA schools tested). |
| **NSF Awards API v1** | `GET https://api.nsf.gov/services/v1/awards.json` (also `.xml` / `.csv`; Docs: `https://resources.research.gov/common/webapi/awardapisearch-v1.htm`) | None (`$0`) | Active NSF research grants, `S-STEM` scholarship institutions, `REU` sites, and `EPSCoR` graduate fellowships (title, abstract, PI, awardee, dates) | **HTTP 200 live-verified**. |
| **NIH RePORTER Projects API v2** | `POST https://api.reporter.nih.gov/v2/projects/search` (Swagger: `https://api.reporter.nih.gov/?urls.primaryName=V2.0`) | None (`$0`) | Active NIH `F31`/`F32`/`K99`/`T32` academic fellowships, training grants, and research awards (`2,787` FY2025 `F31`/`F32` grants verified) | **HTTP 200 live-verified**. Respect NIH rate limit (`≤ 1 req/sec`, bulk sync off-peak). |
| **DOL CareerOneStop Scholarship Finder API** | `https://api.careeronestop.org` (`Authorization: Bearer {token}`; Docs: `https://www.careeronestop.org/Developers/WebAPIs/web-apis.aspx`) | Free registered CareerOneStop Bearer token (`$0`; check API registration availability) | 9,500+ vetted federal, state, and non-profit scholarships, fellowships, and grants | `careeronestop.org/robots.txt` (`200`) includes `Content-Signal` rules; `web-apis.aspx` returned `403` to bare script UA—use official Bearer REST API when token is provisioned. |
| **IRS Education Tax Credits** | `https://www.irs.gov/credits-deductions/individuals/education-credits-aotc-llc` (`200`) & `/lifetime-learning-credit` (`200`) | None (`$0`) | Official AOTC (`$2,500`) & LLC (`$2,000`) credit caps, MAGI phase-outs, and Form 8863 rules | **HTTP 200 live-verified**. *(Note: `/american-opportunity-tax-credit` returned `404`—use `/education-credits-aotc-llc`.)* |
| **NEH & NEA Research Fellowships** | `https://www.neh.gov/grants` (`200`) & `https://www.arts.gov/grants` (`200`) | None (`$0`) | Humanities & arts individual fellowships and research grants | **Both HTTP 200 live-verified**. |
| **SAM.gov, Grants.gov, Data.gov v4, Federal Register v1** | SAM.gov ALN API/Extracts (`84.063`, `84.007`, `84.379`, `84.033`, `84.002`, `84.042`, `84.044`, `84.047`, `84.334`, `47.076`, `94.006`); Grants.gov `search2`/`fetchOpportunity` | None / Free key (`$0`) | Federal student aid, TRIO/GEAR UP/AEFLA/NSF/NIH/NEH/NEA NOFOs & annual Pell/IDR regulatory notices | Live-verified in Cat. 01; **no scraping SAM.gov**. |

### B. Official Federal Portals & WAF Verification Notes
- **`https://www.usa.gov/fafsa`:** **HTTP 200 live-verified**. *(Note: `usa.gov/student-loans-and-grants` returned `404`.)*
- **WAF-Protected Portals (`403` to Bare Scripts):** `studentaid.gov/robots.txt` (`403`), `www2.ed.gov/about/contacts/state/index.html` (`403`), `nasfaa.org/state_financial_aid_programs` (`403`), `lrp.nih.gov` (`403`). **Do not scrape** these HTML endpoints; ingest institutional/grant/fellowship data via `College Scorecard API`, `SAM.gov` ALNs, `Grants.gov`, `api.nsf.gov`, `api.reporter.nih.gov`, and `Data.gov v4`, and link directly to canonical `.gov` portals (`studentaid.gov`, `nhsc.hrsa.gov/loan-repayment`, `lrp.nih.gov`).

### C. State & Municipal Free Sources (50-State + Local)
1. **50-State Higher Education Grant & Free Community College Portals:** Curated official state `.gov` financial aid agencies (`CA CSAC`, `NY HESC`, `TX THECB`, `FL OSFA`, `GA GSFC`, `TN TSAC`, `MA OSFA`, `MI MiSSG`, `WA WSAC`, etc.) + state Promise / last-dollar tuition-free community college rules.
2. **State Loan Repayment Programs (`SLRPs`):** State health-department and higher-ed loan repayment portals (often co-funded with HRSA SLRP `93.165`).
3. **Municipal & County Promise Scholarships:** Socrata Discovery API (`api.us.socrata.com/api/catalog/v1`) + city/school-district Promise portals.

---

## 3. What Data to Display (Standard + Category 07 Fields)

### Standard Fields + Category 07 `categorySpecificData` Contract

```ts
export interface EducationScholarshipsSpecificData {
  subsection:
    | 'student_grants_pell_federal_aid'
    | 'tuition_assistance_free_education'
    | 'scholarships_fellowships'
    | 'student_loan_forgiveness_repayment'
    | 'academic_research_funding';
  educationFundingType:
    | 'need_based_grant'
    | 'merit_or_service_scholarship'
    | 'free_tuition_promise_last_dollar'
    | 'free_tuition_first_dollar'
    | 'loan_forgiveness_discharge'
    | 'service_loan_repayment'
    | 'research_fellowship_or_grant'
    | 'education_tax_credit'
    | 'work_study'
    | 'free_adult_basic_ed';
  assistanceListingNumber?: string; // e.g. "84.063", "84.007", "84.379", "47.076", "94.006"
  academicLevelsEligible: Array<
    | 'high_school_senior'
    | 'adult_learner_ged_esl'
    | 'trade_certificate'
    | 'associate_community_college'
    | 'undergraduate_bachelors'
    | 'graduate_masters_phd'
    | 'postdoc_faculty_researcher'
    | 'borrower_in_repayment'
  >;
  financialAidTerms?: {
    awardYear?: string;             // e.g. "2026-2027"
    maxAnnualAwardUsd?: number;     // e.g. $7,395 Pell Grant
    fafsaRequired: boolean;
    stateAidDeadlineNote?: string;  // Critical: state grants often have earlier deadlines than federal FAFSA
    dollarStackingRule?: 'first_dollar' | 'last_dollar' | 'fixed_grant' | 'full_tuition_waiver';
    serviceCommitmentRequired?: boolean; // e.g. TEACH Grant (4 yrs teaching), NHSC (2 yrs HPSA), SMART
    convertsToLoanIfUnfulfilled?: boolean; // Critical warning for TEACH Grant
  };
  loanForgivenessTerms?: {
    eligibleLoanTypes?: string[];   // e.g. ["Direct Loans", "FFEL Consolidated to Direct"]
    requiredPaymentsOrService?: string; // e.g. "120 qualifying payments (PSLF)" or "2-year service"
    eligibleRepaymentPlans?: string[];  // e.g. ["IBR", "10-year Standard"] (note SAVE plan vacated)
    maxRepaymentUsd?: number;
  };
  institutionMetricsRef?: {         // From College Scorecard API
    unitId?: number;
    inStateTuitionUsd?: number;
    pellGrantRate?: number;
  };
  crossCategoryRef?: {
    category: string;               // e.g. "04" (Chafee/Foster), "08" (WIOA), "11" (NEH/NEA orgs), "16" (GI Bill)
    note: string;
  };
}
```

### Standard Required Documents Checklist Patterns (Category 07)
- **Pell Grant / State Need Grants / Free Community College:** `FAFSA` (StudentAid.gov account `FSA ID`), prior-prior year IRS tax data (`1040` / `W-2` via Direct Data Exchange), state residency proof (driver's license/utility bill/high school transcript for state grants & Promise programs), Selective Service / dependency documentation where applicable.
- **Scholarships & Research Fellowships (`NSF GRFP`, `NIH F31/F32`, CareerOneStop):** Academic transcripts, personal/research statement, 2–3 letters of recommendation, CV/resume, host institution sponsorship letter.
- **Loan Forgiveness & Repayment (`PSLF`, `IBR`, `NHSC`, `NIH LRP`):** `StudentAid.gov` loan servicer summary, employer `EIN` & Employment Certification (`PSLF Help Tool`), qualifying tax return/pay stub (for IDR income recertification), professional license & HPSA site verification (for NHSC/Nurse Corps).

---

## 4. Where & How to Display It

### A. Category 07 Hub & Listing Cards
- **Location:** `/categories/education-and-scholarships` and Category 07 results in `/explore`.
- **Card Anatomy:**
  1. **Top Badge Row:** `EntityType` + `SourceClassification` + `Funding Type` pill (`Need-Based Grant`, `Free Tuition Promise`, `Scholarship`, `Loan Forgiveness`, `Research Fellowship`) + `Status` (`Open`, `Ongoing`, `Upcoming`, `Closed`).
  2. **Header:** Programme / Scholarship / Fellowship Title + Sponsor (`ED / FSA`, `NSF`, `NIH`, `State Higher Ed Agency`, `Municipal Promise`) + Geography Level.
  3. **Aid Snapshot Strip:** Max Award / Coverage (e.g., *"Up to \$7,395/yr (2026–27)"*, *"Last-Dollar Community College Tuition"*), Academic Level chips, and **FAFSA Required** / **Service Commitment Warning** badges (e.g., *TEACH Grant converts to unsubsidized loan if teaching service isn't completed*).
  4. **Footer:** `Last Verified: YYYY-MM-DD` + Actions (`Save`, `Compare`, `Track`, `Official Portal ↗`).

### B. Category 07 Filter Controls
1. **Location Cascade:** Country (`US`) → State (`All 50 + DC` — critical because state grants & free community college rules depend on state residency!) → County / City.
2. **Subsection Chips:** `Grants (Pell / State)`, `Free College & Tuition Aid`, `Scholarships & Fellowships`, `Loan Forgiveness & Repayment`, `Academic Research Funding`.
3. **Education Stage Filter:** `Adult Ed (GED/ESL)`, `High School Senior`, `Community College / Trade`, `Undergraduate`, `Graduate / PhD / Postdoc`, `Current Loan Borrower`.
4. **Requirement Toggles:** `No Service Commitment Required`, `Last-Dollar / Tuition-Free`, `Health/Public-Service Loan Repayment`, `Hide Closed`.

### C. Opportunity / Programme Detail Page (`/opportunities/[slug]`)
1. **Hero & Key Deadlines Banner:** Highlights Federal vs. **State Priority Deadline** (states frequently close funds first-come, first-served!), `Last Verified` date, and **"Apply / File FAFSA / Official Portal ↗"** CTA.
2. **Stacking & Commitment Warning Card:** Explains `First-Dollar` vs. `Last-Dollar` stacking (e.g., Pell Grant applies before state Promise), plus clear service-obligation conversion warnings (`TEACH Grant`, `NHSC`, `SMART`) and 2026 IDR/PSLF plan updates (`SAVE` vacated—verify active `IBR`/buyback status on `StudentAid.gov`).
3. **Participating Colleges / Research Sites Panel:** Queries **College Scorecard** (net price & Pell rate for institutions in the state) or **NSF/NIH** active awardee institutions (for `REU` / `S-STEM` / `T32`).
4. **Interactive Required-Documents Checklist & Cross-Links:** Checkable docs + deadline self-tracking + cross-links to **Cat. 04.5** (Chafee/Foster waivers), **Cat. 08** (WIOA/Apprenticeships), and **Cat. 16** (GI Bill / VR&E).
