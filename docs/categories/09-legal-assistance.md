# Category 09: Legal Assistance

> **Phase 1 Specification** | Slug: `legal-assistance` | Launch Market: **USA (Federal, State, County/City)**  
> **Verification Date:** `2026-11-27` (all endpoints, HUD ArcGIS layers, `robots.txt` rules, and WAF behaviors below were verified live).  
> **Non-Negotiable Boundaries:** Discovery of free/low-cost government-funded and verified nonprofit legal aid, self-help portals, document checklists, and official agency/legal-aid links only. **Zero legal advice, zero attorney-lead brokerage, zero paid lawyer directories, zero application/case filing on users' behalf.**

---

## 1. Subsections & 3-Level Coverage (Federal, State, County/City)

Category 09 covers free civil legal aid (`LSC`), eviction & fair-housing legal defense, family & domestic-violence legal services, DOJ-accredited immigration legal assistance, and consumer, tax, victim & justice legal programmes across **5 subsections** and all **3 US government levels**.

| Code | Subsection | Level 1 — Federal Coverage | Level 2 — State Coverage (All 50 States + DC) | Level 3 — County, City & Local Coverage |
|---|---|---|---|---|
| `09.1` | **Free Civil Legal Aid (LSC & Access to Justice)** | **Legal Services Corporation (`LSC`)** federally funded civil legal aid (~130+ regional grantees covering every US county up to `125%–200% FPL`) | **State Access to Justice Commissions**, State **IOLTA** legal aid foundations, State **LawHelp** portals (50 states + DC), **ABA Free Legal Answers** (40+ states virtual pro bono Q&A), State Court Self-Help / Pro Se portals | County/city LSC regional legal aid field offices, county courthouse self-help centers, law-school pro bono legal clinics |
| `09.2` | **Eviction & Housing Legal Support** | **HUD Eviction Protection Grant Program (`14.537`)**, **HUD Fair Housing Assistance (`FHAP` `14.401`)** & **Fair Housing Initiatives (`FHIP` `14.400`)** | Statewide Tenant **Right to Counsel (`RTC`)** / eviction defense programs (e.g., CT, WA, MD, MN), state fair-housing enforcement agencies | Municipal **Eviction Right-to-Counsel** programs (~28 enacted RTC jurisdictions tracked via NCCRC, e.g., NYC, SF, LA, Philadelphia, Cleveland, Baltimore, Seattle, Minneapolis), local housing-court lawyer-for-the-day desks |
| `09.3` | **Family & Domestic Violence Legal Services** | **DOJ Office on Violence Against Women (`OVW` — `LAV` Legal Assistance for Victims `16.524`)**, **HHS FVPSA (`93.671`)**, VAWA housing/legal protections | State domestic violence & family-law legal coalitions, state child-support legal assistance *(cross-linked to Cat. 04.4)*, **WomensLaw.org** state statute guides | Local OVW/LSC family-law & protection-order clinics, county family-court self-help & mediation centers |
| `09.4` | **Immigration Legal Assistance** | **DOJ EOIR List of Pro Bono Legal Service Providers**, **DOJ EOIR Recognition & Accreditation (`R&A`) Roster**, **USCIS Citizenship & Integration Grants (`97.010`)** | State refugee/immigrant legal integration offices & state-funded deportation defense / naturalization legal grants (e.g., CA, NY, IL, WA, NJ) | Local DOJ-recognized nonprofit immigration legal centers (`EOIR R&A`), municipal legal-orientation clinics, `Immigration Advocates Network` community providers *(labeled `Nonprofit / Community`)* |
| `09.5` | **Consumer, Tax, Victim & Justice Legal Programmes** | **IRS Low Income Taxpayer Clinics (`LITCs` `21.008` — up to `250% FPL`)**, **DOJ OVC (`16.575` VOCA)** state crime-victim compensation & legal clinics, **CFPB** & **FTC** (`reportfraud.ftc.gov`, `identitytheft.gov`) consumer protection, **OAA Title III-B Elder Legal** *(cross-linked to Cat. 15)*, **P&A Disability Legal Rights** *(cross-linked to Cat. 16)* | State **Attorney General Consumer Protection** divisions, State Crime Victim Compensation boards (`ovc.ojp.gov`), State expungement / Clean Slate record-sealing initiatives | County **Public Defender** offices (criminal defense), municipal consumer affairs offices, local expungement & reentry legal clinics |

### Three-Entity Data Integrity Mapping (Category 09)
1. **`Programme`:** Ongoing schemes (e.g., *LSC Civil Legal Aid*, *IRS Low Income Taxpayer Clinics [LITC]*, *HUD FHAP/FHIP Fair Housing*, *DOJ OVC Victim Compensation*, *State Court Self-Help*, *Municipal Eviction Right to Counsel*, *County Public Defender*).
2. **`Opportunity`:** Time-bound grants & clinics (e.g., *HUD Eviction Protection Grant rounds*, *DOJ OVW LAV / OVC VOCA NOFOs*, *USCIS Citizenship Grant cycles*, *IRS LITC Grant cycles*, *Local Free Expungement Clinic Dates*).
3. **`Service Provider`:** Local legal aid & accredited providers (e.g., *LSC Grantee Office*, *DOJ EOIR Pro Bono Provider / R&A Organization*, *IRS LITC Clinic*, *HUD FHAP / FHIP Grantee*, *Municipal Eviction RTC Intake Office*, *ABA Free Legal Answers State Portal*). Tracks intake status (`accepting_cases`, `waitlist_closed`, `emergency_only`, `walk_in_clinic`).

### Cross-Category Deduplication Rules
- **Rental & Foreclosure Cash Assistance (Cat. 09 vs. Cat. 02):** Financial rental/mortgage relief & HUD housing counseling live in **Category 02**; legal defense (eviction representation, fair housing enforcement, VAWA legal rights) lives in **Category 09 (`09.2`)**.
- **Elder Legal Assistance (`OAA Title III-B`) (Cat. 09 vs. Cat. 15) & Disability `P&A` / Veteran Legal Aid (Cat. 09 vs. Cat. 16):** Owned by **Cat. 15** and **Cat. 16** respectively and surfaced in Category 09 via cross-links without duplicating records.
- **Child Support Establishment (Cat. 09 vs. Cat. 04):** Administrative Title IV-D child support lives in **Category 04 (`04.4`)**; family-court legal representation lives in **Category 09 (`09.3`)**.

---

## 2. Exact Free (\$0) Data Sources (Verified Live)

All sources below cost **\$0** for data acquisition. Live checks from `2026-11-27` are documented below.

### A. Verified Public Federal & Legal Aid Sources

| Source Name | Live-Verified Endpoint / URL | Auth & Cost | Data Provided for Cat. 09 | Live Check & `robots.txt` / ToS Notes |
|---|---|---|---|---|
| **DOJ EOIR Pro Bono & R&A Rosters** | `https://www.justice.gov/eoir/list-pro-bono-legal-service-providers` (`200`) & `https://www.justice.gov/eoir/recognition-and-accreditation-program` (`200`) | None (`$0`) | Official state-by-state DOJ lists of free pro bono immigration legal providers & DOJ-recognized organizations/accredited reps (HTML/PDF) | **Both HTTP 200 live-verified**. `justice.gov/robots.txt` (`200`). |
| **HUD Open Data — Fair Housing (`FHAP` & `FHIP`)** | `GET https://services.arcgis.com/VTyQ9soqVukalItT/arcgis/rest/services/Fair_Housing_Assistance_Program_Grantees/FeatureServer/0/query?where=1=1&outFields=*&f=json` & `.../Fair_Housing_Initiatives_Program_Grantees/FeatureServer/0/query` | None (`$0`) | State/local FHAP civil-rights enforcement agencies & nonprofit FHIP fair-housing legal/advocacy grantees | **Both ArcGIS FeatureServers HTTP 200 live-verified**. |
| **DOJ OVC (`ovc.ojp.gov`)** | `https://ovc.ojp.gov/` (`200`) | None (`$0`) | State VOCA victim compensation boards & Directory of Crime Victim Services | **HTTP 200 live-verified**. |
| **IRS TAS Low Income Taxpayer Clinics (`LITCs`)** | `https://www.taxpayeradvocate.irs.gov/about-us/low-income-taxpayer-clinics-litc/` (`200`) & `https://taxpayeradvocate.irs.gov/about/litc` (`200`), IRS Pub. 4134 | None (`$0`) | Official directory of free/nominal-fee IRS tax-dispute legal clinics (`≤ 250% FPL`) | **Both HTTP 200 live-verified**. |
| **Legal Services Corporation (`LSC`)** | `https://www.lsc.gov/` (`200`), Basic Field Allocation CSV/XLSX downloads, & LSC Eviction Laws Database | None (`$0`) | ~130+ LSC-funded civil legal aid grantees, service areas, allocations, & eviction law context | `lsc.gov/` & `lsc.gov/robots.txt` **HTTP 200 live-verified**. *(Note: `/find-legal-aid` subpath dropped connection in test—use LSC Basic Field CSV downloads + Data.gov v4.)* |
| **SAM.gov, Grants.gov, Data.gov v4** | SAM.gov ALN API/Extracts (`16.524` OVW LAV, `16.575` VOCA, `21.008` LITC, `14.537` Eviction Protection, `14.400`/`14.401` FHIP/FHAP, `97.010` USCIS); Grants.gov `search2`/`fetchOpportunity` | None / Free key (`$0`) | Federal legal-aid programme metadata & active DOJ/HUD/IRS/USCIS grant windows | Live-verified in Cat. 01; **no scraping SAM.gov**. |

### B. State, Municipal & Verified Nonprofit Directories (Strict Separation)
1. **ABA Free Legal Answers (`https://abafreelegalanswers.org/`, `200`):** Virtual pro bono civil legal advice portals across 40+ states (`Nonprofit / Community` / Bar-sponsored).
2. **LawHelp Network (`https://www.lawhelp.org/`) & Stanford Legal Design Lab (`https://legalhelpdashboard.org/master-list/`):** State-by-state civil legal aid & court self-help master CSV/Airtable index. *(Note: both hosts closed bare PowerShell TLS connections in test—verify TLS 1.2/1.3 or import the published Stanford Master List CSV cleanly rather than scraping `lawhelp.org`.)*
3. **National Coalition for a Civil Right to Counsel (`https://civilrighttocounsel.org/`, `robots.txt` `200`):** Tracks ~28 enacted municipal/state tenant Right-to-Counsel (`RTC`) eviction defense programs (`Nonprofit / Community` tracker linking to official local court/city RTC portals).
4. **Immigration Advocates Network (`https://www.immigrationadvocates.org/legaldirectory/`, `200`):** National nonprofit immigration legal directory. **`robots.txt` (`200`) strictly specifies `Disallow: /search/*` and `Crawl-delay: 20`** — never crawl `/search/*`! Use as a canonical link or adhere strictly to `robots.txt` + ToS.
5. **WomensLaw.org (`https://www.womenslaw.org/robots.txt`, `200`):** Plain-language state domestic-violence & family-law info (`Nonprofit / Community`).
6. **CFPB / State Courts / State AGs:** Note `consumerfinance.gov/.../consumer-complaints/search/api/v1/` returned **`403`** to bare script UA—link directly to `consumerfinance.gov`, state court self-help portals, and state AG consumer divisions.

---

## 3. What Data to Display (Standard + Category 09 Fields)

### Standard Fields + Category 09 `categorySpecificData` Contract

```ts
export interface LegalAssistanceSpecificData {
  subsection:
    | 'free_civil_legal_aid_lsc'
    | 'eviction_housing_legal_support'
    | 'family_dv_legal_services'
    | 'immigration_legal_assistance'
    | 'consumer_tax_victim_justice';
  legalPracticeAreas: Array<
    | 'eviction_tenant_defense'
    | 'fair_housing_discrimination'
    | 'family_custody_divorce'
    | 'domestic_violence_protective_orders'
    | 'immigration_asylum_citizenship'
    | 'consumer_debt_scams'
    | 'irs_tax_disputes'
    | 'public_benefits_appeals'
    | 'crime_victim_compensation'
    | 'expungement_record_sealing'
    | 'criminal_public_defense'
  >;
  serviceFormat:
    | 'full_legal_representation'
    | 'limited_scope_advice_hotline'
    | 'virtual_attorney_qa'
    | 'court_self_help_pro_se'
    | 'doj_accredited_representation'
    | 'victim_compensation_claim'
    | 'consumer_complaint_enforcement';
  assistanceListingNumber?: string; // e.g. "14.537", "14.401", "16.524", "16.575", "21.008", "97.010"
  incomeAndCostRules?: {
    costToClient: 'free' | 'nominal_sliding_fee' | 'no_income_test_statutory_right';
    maxFplPercent?: number;         // e.g. 125% or 200% FPL (LSC), 250% FPL (IRS LITC)
    immigrationStatusRestrictions?: string; // Important: LSC restricts certain non-citizen statuses unless VAWA/trafficking exception applies; EOIR/non-LSC providers often serve regardless
  };
  intakeStatus?: 'accepting_cases' | 'emergency_urgent_only' | 'waitlist_closed' | 'virtual_queue' | 'walk_in_court_desk';
  urgentDeadlinesWarning?: string;  // e.g. "Court summons / eviction answer deadlines are strict (often 3–14 days)"
  languagesSupported?: string[];
  crossCategoryRef?: {
    category: string;               // e.g. "02" (Rental Aid), "04" (Child Support), "15" (Elder Legal), "16" (Disability P&A / Veterans)
    note: string;
  };
}
```

### Standard Required Documents Checklist Patterns (Category 09)
- **Eviction / Housing Defense (`LSC`, `RTC`, `FHAP`):** Court summons/complaint or eviction notice (`3-day` / `14-day` / `30-day`), lease agreement, rent receipts/ledger, text/email communications with landlord, household income proof (pay stubs, SNAP/SSI/TANF award letter).
- **Family / Domestic Violence (`OVW LAV`, `LSC`):** Existing custody/support/restraining orders, police/incident reports (if any), income verification (note: many DV legal aid programs waive strict income/LSC citizenship limits under VAWA).
- **Immigration Legal Aid (`DOJ EOIR` / `R&A`):** Passport/ID, I-94 / USCIS notices (`I-797`) or Immigration Court Notice to Appear (`NTA`), prior filings, household income proof.
- **IRS Low Income Taxpayer Clinic (`LITC`):** IRS notice/letter (`CP2000`, Notice of Deficiency, Lien/Levy notice), prior tax returns (`1040`), last 30 days household income proof (`≤ 250% FPL`).

---

## 4. Where & How to Display It

### A. Category 09 Hub & Listing Cards
- **Location:** `/categories/legal-assistance` and Category 09 results in `/explore`.
- **Card Anatomy:**
  1. **Top Badge Row:** `EntityType` + `SourceClassification` (`Official Government` vs. `Nonprofit / Community` vs. `LSC-Funded Legal Aid`) + `Service Format` pill (`Full Representation`, `Virtual Q&A`, `Court Self-Help`, `DOJ Accredited`) + `Intake Status` (`Accepting Cases`, `Urgent Deadlines Only`, `Waitlist Closed`).
  2. **Header:** Legal Aid Organization / Programme / Clinic Name + Jurisdiction (`County/City`, `Statewide`, `Federal`) + Practice Areas.
  3. **Eligibility & Access Strip:** Cost (`Free` vs. `No Income Test [RTC/Court Self-Help]`), FPL Threshold (`≤ 125%–200% FPL`, `≤ 250% FPL LITC`), and Languages Supported.
  4. **Footer:** `Last Verified: YYYY-MM-DD` + Actions (`Save`, `Compare`, `Track`, `Official Portal / Intake ↗`).

### B. Category 09 Filter Controls
1. **Location Cascade:** Country (`US`) → State (`All 50 + DC`) → County / City (essential because LSC catchment areas, Right-to-Counsel cities, and county court self-help centers are strictly county/city-scoped!).
2. **Subsection & Legal Issue Chips:** `Civil Legal Aid (LSC)`, `Eviction & Tenant Defense`, `Family & Domestic Violence`, `Immigration`, `IRS Tax Disputes (LITC)`, `Consumer & Debt`, `Crime Victim Compensation`, `Expungement`.
3. **Service Depth & Eligibility Filter:** `Full Representation`, `Virtual Q&A (ABA)`, `Court Self-Help (All Incomes)`, `Non-LSC / Immigration-Open Providers`, `Accepting Cases Only`.

### C. Opportunity / Legal Provider Detail Page (`/opportunities/[slug]`)
1. **Urgent Court-Deadline & Disclaimer Banner:** Clear notice: *"Not legal advice. If you received a court summons or eviction notice, contact your local provider immediately before your filing deadline."* Includes `Last Verified` date and **"Official Intake / Portal ↗"** CTA.
2. **Eligibility & Restrictions Breakdown:** Shows FPL income limit, citizenship/immigration rules (highlighting LSC vs. non-LSC/VAWA distinctions clearly), and counties served.
3. **Local Legal Clinics & Court Self-Help Panel:** Lists county LSC offices, municipal Right-to-Counsel desks, EOIR Pro Bono/R&A immigration providers, or IRS LITCs serving the user's county.
4. **Interactive Required-Documents Checklist & Cross-Links:** Interactive checkable docs + cross-links to **Cat. 02** (rental/foreclosure cash relief), **Cat. 15** (Elder Legal `Title III-B`), and **Cat. 16** (`P&A` Disability & Veteran Legal Aid).
