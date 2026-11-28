# Category 08: Free Training & Skill Development

> **Phase 1 Specification** | Slug: `free-training-and-skill-development` | Launch Market: **USA (Federal, State, County/City)**  
> **Verification Date:** `2026-11-27` (all endpoints, Data.gov v4 IDs, CareerOneStop routes, `robots.txt` policies, and WAF/rate-limit observations below were verified live).  
> **Non-Negotiable Boundaries:** Discovery, verified WIOA/training eligibility, document checklists, local American Job Center & ETPL locators, and direct links to official portals only. Zero commercial bootcamp sales/lead-gen, zero application submission on users' behalf, zero paid data providers.

---

## 1. Subsections & 3-Level Coverage (Federal, State, County/City)

Category 08 covers vocational training, WIOA workforce development & ITAs, registered apprenticeships, industry certifications, digital skills & cybersecurity, trade skills, and free government-funded courses/bootcamps across **6 subsections** and all **3 US government levels**.

| Code | Subsection | Level 1 — Federal Coverage | Level 2 — State Coverage (All 50 States + DC) | Level 3 — County, City & Local Coverage |
|---|---|---|---|---|
| `08.1` | **WIOA Workforce Development & Vocational Training** | **WIOA Title I** Adult (`17.258`), Youth (`17.259`), & Dislocated Worker (`17.278`) **Individual Training Accounts (`ITAs`)**; **Job Corps** (free residential/non-residential training, ages 16–24); **YouthBuild** (`17.274`); **Trade Adjustment Assistance (`TAA` `17.245`)**; **NFJP** (`17.264` farmworker training); **Wagner-Peyser** (`17.207`) | **State Eligible Training Provider Lists (`ETPLs`)** (all 50 states + DC, tracked via `TrainingProviderResults.gov` ETA-9171), **State Workforce Credential Grants** (e.g., VA `G3` & `FastForward`, OH `TechCred`, CA `ETP`, MI `Going PRO`, TX `Skills Development`) | **Local Workforce Development Boards (`LWDBs`)** & ~2,400 **American Job Centers (`AJCs`)** issuing ITA tuition vouchers (`$3,000–$10,000+` locally), county vocational/technical school adult-ed programs |
| `08.2` | **Registered Apprenticeships & Trade Skills** | **Registered Apprenticeship / ApprenticeshipUSA** (`17.285`, DOL Office of Apprenticeship — paid "earn-while-you-learn" trades: electrical, plumbing, HVAC, carpentry, healthcare, IT, advanced manufacturing) | **State Apprenticeship Agencies (`SAAs`)** (~28 states + DC operating state-level registered apprenticeship portals & pre-apprenticeship grants) | Local union JATC / joint apprenticeship training centers, community-college apprenticeship sponsors, municipal pre-apprenticeship youth pipelines |
| `08.3` | **Professional Certifications & Credentials** | **CareerOneStop Certification Finder** (industry-recognized healthcare, IT, cloud, OSHA, CDL, welding, accounting certifications eligible for WIOA funding); **HUD/EPA** lead/abatement & clean-energy training | State short-term workforce credential reimbursement & exam-fee waiver programs | Local AJC exam-voucher support (e.g., CompTIA, AWS, CNA, CDL, HVAC EPA 608 exam fees covered under WIOA/state funds) |
| `08.4` | **Digital Skills & Cybersecurity Training** | **CISA / NICCS** Free Cybersecurity Training Catalog (`niccs.cisa.gov` & CISA Learning — no-cost cyber courses for US residents/veterans); **NTIA Digital Equity Act** (`11.032` Capacity & Competitive grants via `BroadbandUSA`) | State Digital Equity & Broadband Workforce training programs (all 50 states) | **Public Library Free Online Learning & Digital Literacy** (county/city libraries funding free library-card access to Coursera, LinkedIn Learning, Gale Courses, Northstar Digital Literacy — indexed via IMLS PLS), municipal digital-inclusion hubs |
| `08.5` | **Free Government-Funded Courses & Bootcamps** | **DOE / DOL** Clean Energy & Grid Training grants; **NSF ATE** (Advanced Technological Education community-college bootcamps); **SBA** free entrepreneurship courses *(cross-linked to Cat. 10)* | State sector-partnership rapid-reskilling bootcamps (nursing/CNA, CDL, semiconductor, IT/AI, clean tech) | City/county workforce-funded nonprofit & community-college bootcamps (`Goodwill`, `Per Scholas`, `Year Up`, `NPower` when WIOA/government-funded — clearly tagged `Nonprofit / Community` when non-governmental) |

### Three-Entity Data Integrity Mapping (Category 08)
1. **`Programme`:** Ongoing schemes (e.g., *WIOA Adult / Dislocated Worker / Youth ITA*, *Job Corps*, *Registered Apprenticeship*, *CISA Free Cyber Training*, *State Workforce Credential Grants [VA G3, OH TechCred]*, *Public Library Free Learning Access*).
2. **`Opportunity`:** Time-bound cohorts & funding rounds (e.g., *Municipal Free Tech/Healthcare Bootcamp Cohorts*, *State Digital Equity / Apprenticeship Subgrants*, *Grants.gov DOL-ETA / NTIA / NSF ATE NOFOs*).
3. **`Service Provider`:** Local centers & approved training schools (e.g., *American Job Center [AJC]* via CareerOneStop API, *WIOA Eligible Training Provider [ETP]* from `TrainingProviderResults.gov`, *Job Corps Center*, *Registered Apprenticeship Sponsor*, *Public Library System* from IMLS PLS).

### Cross-Category Deduplication Rules
- **Unemployment Benefits & Job-Seeker Placement (Cat. 08 vs. Cat. 12):** Unemployment Insurance (`UI`), job search, and career counseling live in **Category 12 (`Employment & Unemployment Support`)**; funded skill training, WIOA ITAs, apprenticeships, certifications, and free bootcamps live in **Category 08** (American Job Centers are cross-linked across both without duplicate records).
- **Degree Scholarships & Pell Grants (Cat. 08 vs. Cat. 07):** Academic degrees, FAFSA/Pell, and adult literacy (`AEFLA`) live in **Category 07**; non-degree vocational/trade/IT credentials, WIOA ITAs, and apprenticeships live in **Category 08**.
- **Senior Employment `SCSEP` (Cat. 08 vs. Cat. 15) & Veteran `VR&E` / `GI Bill` OJT (Cat. 08 vs. Cat. 16):** Owned by **Cat. 15** and **Cat. 16** respectively and surfaced via cross-links.

---

## 2. Exact Free (\$0) Data Sources (Verified Live)

All sources below cost **\$0** for data acquisition. Live checks from `2026-11-27` are documented below.

### A. Verified Public Federal APIs & Bulk Datasets (Primary Ingestion)

| Source Name | Live-Verified Endpoint / URL | Auth & Cost | Data Provided for Cat. 08 | Live Check & Policy Notes |
|---|---|---|---|---|
| **TrainingProviderResults.gov (DOL ETA-9171 Bulk ETPL)** | Portal: `https://www.trainingproviderresults.gov/` (`https://www.trainingproviderresults.gov/#!/about`); Data.gov v4 Record: `12049737-fe0d-40e8-903c-9d820294184a` | None (`$0`) | Nationwide WIOA **Eligible Training Provider List (`ETPL`)** bulk CSV (>50MB): approved schools, training programs, credential outcomes, completion & median earnings by state | **HTTP 200 live-verified** on portal and Data.gov v4 metadata (`robots.txt` `404`). |
| **CareerOneStop Web APIs (DOL-Sponsored)** | **AJCs:** `GET https://api.careeronestop.org/v1/ajcfinder/{userId}`; **Certifications:** `GET https://api.careeronestop.org/v1/certificationfinder/{userId}/...`; **Training Finder:** `GET https://api.careeronestop.org/v1/Training/{userId}/...` | Free `userId` + `Bearer` token (`$0`; subject to CareerOneStop registration availability) | ~2,400 American Job Centers (`AJCs`), WIOA-eligible local training programs, and industry certifications | `careeronestop.org/robots.txt` (`200`) includes `Content-Signal` rules; `web-apis.aspx` returned `403` to bare script UA—use official Bearer REST API only. |
| **CISA / NICCS Cybersecurity Catalog** | `https://niccs.cisa.gov/` | None (`$0`) | Free federal & CISA Learning cybersecurity courses, NICE Framework role mappings, and virtual training | **HTTP 200 live-verified**. `robots.txt` (`200`, `2.2KB` standard Drupal rules). |
| **NTIA BroadbandUSA (Digital Equity Act)** | `https://broadbandusa.ntia.gov/` | None (`$0`) | State Digital Equity Planning & Capacity grants (`11.032`) funding local digital skills training | **HTTP 200 live-verified**. |
| **IMLS Public Libraries Survey (PLS)** | `https://www.imls.gov/research-evaluation/data` & Data.gov v4 (`Public Libraries Survey` CSV/ZIP) | None (`$0`) | Complete US public library systems & branches (maps county/city libraries offering free LinkedIn Learning/Coursera/Gale/Northstar access) | **HTTP 200 live-verified** on both IMLS and Data.gov v4. |
| **SAM.gov, Grants.gov, Data.gov v4** | SAM.gov ALN API/Extracts (`17.258`, `17.259`, `17.278`, `17.285`, `17.207`, `17.245`, `17.274`, `11.032`); Grants.gov `search2`/`fetchOpportunity`; Data.gov `v4/search` | None / Free `api.data.gov` key (`$0`) | Federal workforce/training/apprenticeship programme metadata & active NOFOs | **Rate-Limit Catch:** Burst calls using `DEMO_KEY` on Data.gov v4 returned **`429 Too Many Requests`**—production connectors MUST use a registered free `api.data.gov` key + exponential backoff. |

### B. Official Portals with WAF Protection (`403` to Bare Scripts — Do Not Scrape)
- **`https://www.apprenticeship.gov/`**, **`/apprenticeship-job-finder`**, & **`/robots.txt`** returned **`403 Forbidden`** to bare script UAs.
- **`https://www.jobcorps.gov/`** & **`/robots.txt`** returned **`403 Forbidden`**.
- **Ingestion Rule:** Do **not** scrape `apprenticeship.gov` or `jobcorps.gov`. Ingest DOL Apprenticeship datasets via **Data.gov v4** (`Department of Labor Apprenticeship Data and Statistics`), AJC/training records via **CareerOneStop API**, and link directly to `https://www.apprenticeship.gov/apprenticeship-job-finder` and `https://www.jobcorps.gov/`.

### C. State, County & Local Free Sources (50-State + Local)
1. **50-State ETPL & Workforce Portals:** Every state's WIOA ETPL & workforce board directory (ingested centrally from `TrainingProviderResults.gov` + state open-data portals via Data.gov v4 & Socrata Discovery `api.us.socrata.com/api/catalog/v1`).
2. **State Apprenticeship Agencies (`SAAs`) & State Credential Grants:** Official state labor/higher-ed portals (e.g., `VA G3`, `OH TechCred`, `CA ETP`, `MI Going PRO`, `MA MassHire`).
3. **County/City American Job Centers & Public Libraries:** Local AJCs (from CareerOneStop `ajcfinder`) + local public libraries (from IMLS PLS) + municipal workforce bootcamps.
4. **Supplementary Nonprofit Training Providers (`Nonprofit / Community`):** Free government-funded or philanthropic bootcamps (`Per Scholas`, `Year Up`, `NPower`, `Goodwill Career Centers`) when distinct from government portals—strictly labeled `Nonprofit / Community`.

---

## 3. What Data to Display (Standard + Category 08 Fields)

### Standard Fields + Category 08 `categorySpecificData` Contract

```ts
export interface FreeTrainingSkillSpecificData {
  subsection:
    | 'wioa_workforce_vocational_training'
    | 'registered_apprenticeships_trade_skills'
    | 'professional_certifications'
    | 'digital_skills_cybersecurity'
    | 'free_gov_courses_bootcamps';
  trainingDeliveryType:
    | 'wioa_ita_voucher'
    | 'registered_apprenticeship_paid'
    | 'pre_apprenticeship'
    | 'residential_or_center_job_corps'
    | 'self_paced_online_gov_course'
    | 'library_partner_platform'
    | 'cohort_bootcamp'
    | 'exam_fee_or_credential_grant';
  assistanceListingNumber?: string; // e.g. "17.258", "17.259", "17.278", "17.285", "11.032"
  industrySectors?: string[];       // e.g. ["Healthcare", "IT & Cybersecurity", "Skilled Trades", "CDL / Logistics", "Clean Energy"]
  credentialAwarded?: string;       // e.g. "Industry Certification", "Journeyman Card", "CDL-A", "LPN / CNA"
  programFormat?: 'in_person' | 'online_self_paced' | 'hybrid' | 'on_the_job_paid';
  durationWeeks?: { minWeeks?: number; maxWeeks?: number };
  costAndStipend?: {
    tuitionCostToParticipant: 'free_100_percent' | 'voucher_capped' | 'paid_while_learning';
    maxVoucherUsd?: number;         // Local LWDB ITA cap (varies by county/board)
    paysWageOrStipend?: boolean;    // True for Registered Apprenticeships & Job Corps
  };
  etplOutcomeMetrics?: {            // From TrainingProviderResults.gov (ETA-9171)
    wioaCompletionRatePercent?: number;
    credentialAttainmentRatePercent?: number;
    medianEarningsQ2Usd?: number;
    reportingState?: string;
  };
  targetEligibilityFlags?: {
    agesMin?: number;               // e.g. 16–24 (Job Corps / YouthBuild)
    agesMax?: number;
    requiresAjcCaseManagerApproval?: boolean; // Critical for WIOA ITAs!
    dislocatedWorkerOrLowIncomePriority?: boolean;
  };
  crossCategoryRef?: {
    category: string;               // e.g. "07" (Pell/Community College), "12" (UI/Job Search), "15" (SCSEP), "16" (VR&E)
    note: string;
  };
}
```

### Standard Required Documents Checklist Patterns (Category 08)
- **WIOA Individual Training Account (`ITA`) via American Job Center:** Government photo ID; work authorization (`I-9` / SSN); proof of residency; Selective Service registration (if applicable); proof of layoff/UI eligibility (Dislocated Worker) OR household income / SNAP / TANF award letter (Adult/Youth priority); AJC career assessment & ETPL program quote.
- **Registered Apprenticeship:** Photo ID, high school diploma/GED (or Job Corps pathway), driver's license (for trades requiring site travel), resume, math/aptitude test (for select union JATCs).
- **Job Corps / YouthBuild (Ages 16–24):** Age & identity proof, low-income verification (or SNAP/TANF/foster/homeless status), parental consent (if under 18), health history form.
- **Public Library Free Courses / CISA NICCS:** Local county/city library card (free with proof of address) or free CISA Learning registration.

---

## 4. Where & How to Display It

### A. Category 08 Hub & Listing Cards
- **Location:** `/categories/free-training-and-skill-development` and Category 08 results in `/explore`.
- **Card Anatomy:**
  1. **Top Badge Row:** `EntityType` + `SourceClassification` + `Delivery Type` pill (`WIOA Voucher`, `Paid Apprenticeship`, `Free Online Course`, `Free Bootcamp`, `Job Corps`) + `Status`.
  2. **Header:** Training / Apprenticeship / Programme Name + Sponsor (`DOL ETA`, `CISA`, `State Workforce Board`, `Local AJC`, `ETPL Provider`) + Geography Level.
  3. **Outcome & Cost Strip:** `100% Free` vs. `Paid While Learning` badge, Industry Sector chip (`IT/Cyber`, `Skilled Trades`, `Healthcare`, `CDL`), Duration (`12 weeks`, `2–4 yr Apprenticeship`), and **ETA-9171 Outcome Metrics** where available (*Completion %* & *Median Post-Program Earnings*).
  4. **Footer:** `Last Verified: YYYY-MM-DD` + Actions (`Save`, `Compare`, `Track`, `Official Portal ↗`).

### B. Category 08 Filter Controls
1. **Location Cascade:** Country (`US`) → State (`All 50 + DC`) → County / City / ZIP (critical for local LWDB ITA caps, nearest American Job Center, and local library systems).
2. **Subsection Chips:** `WIOA & Vocational Training`, `Apprenticeships & Trades`, `Certifications`, `Digital & Cyber Skills`, `Free Bootcamps & Courses`.
3. **Career Field & Format:** `Healthcare`, `IT & Cybersecurity`, `Construction & Trades`, `Manufacturing`, `CDL & Logistics`, `Clean Energy`; Format (`Online / Self-Paced`, `In-Person`, `Paid On-the-Job`).
4. **Eligibility Quick-Filter:** `Ages 16–24 (Job Corps / Youth)`, `Laid Off / Unemployed (Dislocated Worker)`, `No Income Test (CISA / Library / Apprenticeship)`, `Hide Closed`.

### C. Opportunity / Programme Detail Page (`/opportunities/[slug]`)
1. **Hero & Enrollment Reality Banner:** Clearly explains **how funding is unlocked** (e.g., for WIOA ITAs, users must enroll through their local **American Job Center** *before* paying tuition out-of-pocket!), `Last Verified` date, and **"Visit Official Portal ↗"** CTA.
2. **ETPL Outcomes & Cost Card:** Displays official `TrainingProviderResults.gov` completion rate, credential attainment rate, median earnings, and whether stipends/wages are paid.
3. **Nearest American Job Center / Library Panel:** Embeds local `Service Provider` AJC addresses/phones (from CareerOneStop) and local library systems (from IMLS) for the user's county/ZIP.
4. **Interactive Required-Documents Checklist & Cross-Links:** Interactive checkable docs + cross-links to **Cat. 07** (Pell / Free Community College), **Cat. 12** (UI & Job Search), **Cat. 15** (`SCSEP`), and **Cat. 16** (Veteran `VR&E` / `GI Bill`).
