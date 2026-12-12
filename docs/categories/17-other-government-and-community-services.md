# Category 17: Other Government & Community Services

> **Phase 1 Specification** | Slug: `other-government-and-community-services` | Launch Market: **USA (Federal, State, County/City & Verified Community Networks)**  
> **Verification Date:** `2026-11-27` (all endpoints, OpenFEMA `v2` API `200`, CPSC Recalls JSON `530` records, CFPB Open Complaints API `200`, Grants.gov `14` FEMA/FNS/HUD/CNCS NOFOs, Federal Register `10,000+` FEMA docs, Socrata 311/neighborhood feeds, `robots.txt`/WAF rules, and 2026–2027 statutory rules below were verified live).  
> **Non-Negotiable Boundaries:** Discovery, verified disaster/community/consumer eligibility, document checklists, local `211` / food-bank / FEMA DRC routing, strict source-type labeling (`Official Government` vs. `Nonprofit / Community`), and direct links to official portals only. Zero consultancy/claims-adjuster routing, zero application filing on users' behalf, zero paid data providers.  
> **Critical 2025–2027 Statutory & Source Labeling Rules:**
> - **FEMA `IHP` Caps (`FY 2026` → `FY 2027`):** Housing Assistance max **`$44,800`** & Other Needs Assistance (`ONA`) max **`$44,800`** for disasters declared **Oct 1, 2025 – Sept 30, 2026**; rising to **`$46,400` Housing** + **`$46,400` `ONA`** for disasters declared **on or after Oct 1, 2026**. (Rental assistance, lodging reimbursement, and select accessibility mods generally sit outside these caps.)
> - **FEMA `BRIC` Status (Litigation & Reinstatement):** Terminated by FEMA in April 2025, declared unlawful by federal court summary judgment (`Washington v. FEMA`, Dec 11, 2025), and subject to March 2026 court enforcement and FEMA compliance restoration (`~$750M` unfrozen + `~$1B` upcoming cycles)—mark SLTT community mitigation cycles carefully with verified status dates.
> - **FCC `Lifeline` (`Open`) vs. `ACP` (`Closed Historical`):** The Affordable Connectivity Program (`ACP`) **ended permanently on June 1, 2024** and must be marked **`closed`**; **FCC `Lifeline`** remains **`ongoing`** (`$9.25/mo` standard, `$34.25/mo` Tribal lands).
> - **Mandatory Source Labeling (`Nonprofit / Community` vs. `Official Government`):** All `211`, Feeding America food banks, United Way `EFSP` local nonprofits, and charitable micro-aid **must carry a visible `Nonprofit / Community` badge**, distinct from `Official Government` programs.

---

## 1. Subsections & 3-Level Coverage (Federal, State, County/City & Community)

Category 17 captures all remaining high-value public, disaster, civic, and safety-net programs (`Disaster relief (FEMA)`, `emergency food & community assistance [211]`, `public services`, `community programmes`, `consumer assistance/rebates`, and `special state & city initiatives`) across **5 subsections** and all **3 US government levels + Verified Community Networks**.

| Code | Subsection | Level 1 — Federal Coverage | Level 2 — State Coverage (All 50 States + DC) | Level 3 — County, City & Verified Community Coverage |
|---|---|---|---|---|
| `17.1` | **Disaster Relief & Emergency Recovery (`FEMA` / `SBA`)** | **FEMA `IHP` (Individuals & Households Program)** (`$44,800` FY26 → **`$46,400` FY27** Housing + `ONA` caps: home repair, personal property, rental/lodging, serious needs, displacement, funeral); **FEMA `BRIC`** & `HMGP` (reinstated post-March 2026 order for SLTT entities); **SBA Disaster Loans** *(clearly labeled **`Loan`**)*: homeowners up to **`$500,000`** real estate + **`$100,000`** personal property, businesses/nonprofits up to **`$2,000,000`** (`sba.gov/funding-programs/disaster-assistance`) | State Emergency Management Agencies (`OEM`), state disaster individual-assistance top-up grants, **Disaster SNAP (`D-SNAP`)** *(cross-link Cat. 01/04)*, **Disaster Unemployment (`DUA`)** *(cross-link Cat. 12)* | County **FEMA Disaster Recovery Centers (`DRCs`)** matched live by declared county FIPS (`OpenFEMA v2`), municipal sandbag / debris / generator reimbursement programs |
| `17.2` | **Emergency Food, Shelter & `211`-Verified Community Aid** | **FEMA `EFSP` (`97.024`)** Emergency Food and Shelter Program; **USDA `TEFAP` (`10.568`/`10.569`)** Emergency Food Assistance; **`211.org` National Network** *(labeled **`Nonprofit / Community`**)*; **Feeding America** *(labeled **`Nonprofit / Community`**)* | State food-bank associations, State Community Services Block Grant (`CSBG 93.569`) networks, State Unclaimed Property (**NAUPA `unclaimed.org`**) | Local **`211`** helplines & community resource centers, county **Community Action Agencies (`CAAs`)**, local food pantries (`feedingamerica.org`), & municipal emergency shelter beds |
| `17.3` | **Consumer Assistance, Connectivity & Protection (`FCC` / `FTC` / `CFPB` / `CPSC`)** | **FCC `Lifeline`** (`lifelinesupport.org`, `$9.25/mo` phone/internet or `$34.25/mo` Tribal at `≤135% FPL` or qualifying benefits; **`ACP` marked `Closed Historical`**); **FTC `IdentityTheft.gov`** & **`ReportFraud.ftc.gov`**; **CFPB Complaint Portal** (`consumerfinance.gov`); **CPSC Recalls (`saferproducts.gov`)** | State Attorneys General Consumer Protection divisions, State Public Utility Commissions (`PUC` consumer shutoff protections & lifeline top-ups), State Insurance Consumer Advocates | Municipal broadband / low-income ISP tiers, county Consumer Affairs / Weights & Measures offices, local municipal non-utility rebates (security camera, alarm, backflow valve, helmet/car-seat giveaways) |
| `17.4` | **Public Services, Civic Facilities & Volunteer Programs (`IMLS` / `State Dept` / `AmeriCorps`)** | **IMLS Public Libraries** (`imls.gov`) & museum/hotspot/career-online resources; **USPS** & **State Dept Passport Acceptance Facilities**; **AmeriCorps (`94.006`)** community service & living allowances *(Segal Ed Award cross-linked to Cat. 07)*; **`HUD CDBG` (`14.218`)** public services & facilities | State Library networks (statewide park-pass / museum-pass library lending, free museum admission days), State Service Commissions (`AmeriCorps State`), State Vital Records portals | County/City **Public Library Perk Passes** (free museums, zoos, state parks, Chromebooks/hotspots, Seed Libraries, Tool Libraries), municipal **311 Service Portals**, city parks & recreation fee-waiver scholarships |
| `17.5` | **Special State & City Initiatives (`Dividends`, `Rebates`, `Participatory Budgeting`)** | **USA.gov Unclaimed Money Hub** (`usa.gov/unclaimed-money`) connecting citizens to IRS undelivered refunds, FHA insurance refunds, Treasury Savings Bonds, & FDIC unclaimed deposits | **Special State Programs:** **Alaska Permanent Fund Dividend (`pfd.alaska.gov`)**, state cost-of-living / inflation / TABOR / property tax rebate checks, state **Guaranteed / Basic Income Pilots**, state cultural/transit access cards | **City Initiatives:** **Municipal Participatory Budgeting (`PB`)** neighborhood grants (e.g., NYC, Seattle Neighborhood Matching Fund, Chicago, LA), **City Municipal ID (`IDNYC` / local ID perks)**, city youth/family cultural passes |

### Three-Entity Data Integrity Mapping (Category 17)
1. **`Programme`:** Ongoing statutory & community infrastructure schemes (e.g., *FEMA IHP*, *SBA Physical Disaster Loans [Loan]*, *FEMA EFSP*, *USDA TEFAP*, *211 Community Network [Nonprofit / Community]*, *FCC Lifeline*, *Closed Historical: FCC ACP*, *NAUPA State Unclaimed Property*, *Alaska PFD*, *Public Library Museum Pass Programs*).
2. **`Opportunity`:** Live disaster declarations, seasonal rebates & community grant cycles (e.g., **Live OpenFEMA `DisasterDeclarationsSummaries` by County FIPS (`IA` vs. `PA`)**, **`14` active Grants.gov `DHS-FEMA|USDA-FNS|HUD|CNCS` NOFOs**, *Annual `pfd.alaska.gov` Filing Window [Jan 1 – Mar 31]*, *City Participatory Budgeting & Neighborhood Matching Grant Windows*, *FEMA BRIC Compliance Cycles*).
3. **`Service Provider`:** Front-line delivery & consumer help desks mapped via **Service Provider Routing**:
   - **FEMA Disaster Recovery Centers (`DRCs`)** & **SBA Disaster Recovery Centers**,
   - **Local `211` Helplines (`Nonprofit / Community`)** & **Feeding America Partner Food Banks (`Nonprofit / Community`)**,
   - **State Unclaimed Property Offices (`unclaimed.org`)** & **State Attorneys General Consumer Bureaus**,
   - **Local Public Libraries (`imls.gov`)** & **City `311` Civic Hubs**.

### Cross-Category Deduplication Rules
- **Energy/Solar/LIHEAP/WAP, EVs & Water/Turf Rebates:** Strictly owned by **Cat. 05**, **Cat. 06**, and **Cat. 14**; Category 17 covers **consumer financial/recall protection, broadband `Lifeline`, municipal non-energy/non-water rebates (security/safety/library/cultural), disaster aid (`FEMA`/`SBA`), emergency community food/211 (`Nonprofit / Community`), and special state/city initiatives**.
- **Food & Housing Baselines:** Ongoing `SNAP`/`WIC` live in **Cat. 01/04**, Section 8/SRO in **Cat. 02**; Category 17 focuses on **acute disaster recovery (`FEMA IHP`, `D-SNAP`), `EFSP`/`TEFAP` emergency food banks, and `211` rapid local safety-net routing**.

---

## 2. Exact Free (\$0) Data Sources (Verified Live)

All sources below cost **\$0** for data acquisition. Live API tests, HTTP status checks, and `robots.txt`/WAF behavior were verified on `2026-11-27`.

### A. Verified Public Federal & National APIs, Datasets & Portals

| Source Name | Live-Verified Endpoint / URL | Auth & Cost | Data Provided for Cat. 17 | Live Check & `robots.txt` / Engineering Notes |
|---|---|---|---|---|
| **OpenFEMA API v2 (`DisasterDeclarationsSummaries`)** | `GET https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries` (supports OData `$filter`, `$orderby`, `$top`) | None (`$0`) | **Real-time FEMA Disaster Declarations since 1953** (`disasterNumber`, `state`, `declarationType` `DR`/`EM`/`FM`, `incidentType`, `declaredCountyArea`, `placeCode` FIPS, `iaProgramDeclared` **Individual Assistance flag**, `paProgramDeclared`, `hmProgramDeclared`) | **HTTP 200 live-verified** (`latest=4956:FL:SEVERE STORMS AND FLOODING` on `2026-11-27`; `fema.gov/robots.txt` `200`). Syncs live county-level disaster open status automatically! |
| **CPSC Product Recalls Open API (`saferproducts.gov`)** | `GET https://www.saferproducts.gov/RestWebServices/Recall?format=json&RecallDateStart={YYYY-MM-DD}` | None (`$0`) | Consumer product recalls, hazards, remedies/refunds, & manufacturer recalls | **HTTP 200 live-verified** (**`530` 2026 recall records** returned live on `2026-11-27`). |
| **CFPB Consumer Complaints API** | `GET https://www.consumerfinance.gov/data-research/consumer-complaints/search/api/v1/` | None (`$0`) | Financial-product consumer complaint trends, company responses, & relief insights | **HTTP 200 live-verified** (`2026-11-27`). |
| **Grants.gov Public API (`DHS-FEMA\|USDA-FNS\|HUD\|CNCS`)** | `POST https://api.grants.gov/v1/api/search2` with `{"agencies":"DHS-FEMA\|USDA-FNS\|HUD\|CNCS","oppStatuses":"posted\|forecasted"}` | None (`$0`) | **14 active/forecasted disaster, emergency food, CDBG/community & AmeriCorps NOFOs** | **HTTP 200 live-verified** (`hitCount: 14` on `2026-11-27`). |
| **Federal Register API v1 (`FEMA` / `FCC` / `FTC`)** | `GET https://www.federalregister.gov/api/v1/documents.json?conditions[agencies][]=federal-emergency-management-agency` | None (`$0`) | **10,000+ FEMA notices** (annual IHP cap adjustments, BRIC reinstatement notices, state major disaster declarations) | **HTTP 200 live-verified** (`count: 10000` on `2026-11-27`). |
| **FEMA Assistance, Ready.gov & SBA Disaster** | `fema.gov/assistance/individual` (`200`), `fema.gov/grants/mitigation/building-resilient-infrastructure-communities` (`200`), `ready.gov` (`200`), `sba.gov/funding-programs/disaster-assistance` (`200`) | None (`$0`) | Statutory `IHP` rules (`$44,800` FY26 / `$46,400` FY27), preparedness, BRIC status, & SBA `$500k/$100k/$2M` disaster loan terms | **All 4 HTTP 200 live-verified**. *(Note `disasterassistance.gov` returns `403` WAF—seed via OpenFEMA v2 + `fema.gov` and deep-link `disasterassistance.gov` cleanly!)* |
| **211, `EFSP`, Feeding America & Lifeline (`USAC`)** | `211.org` (`200`), `efsp.unitedway.org/efsp/website/index.cfm` (`200`), `feedingamerica.org/find-your-local-foodbank` (`200` + `robots.txt` `200`), `lifelinesupport.org` (`200`), `usac.org/lifeline/` (`200`) | None (`$0`) | Verified community directory (`211`), emergency food/shelter (`EFSP`), local food banks, & FCC **Lifeline** (`$9.25` / `$34.25` Tribal) | **All 5 HTTP 200 live-verified** *(caught `404` on `api.211.org/` root; label `211` & Feeding America **`Nonprofit / Community`**)*. |
| **Unclaimed Money, Consumer Fraud & Civic Portals** | `usa.gov/unclaimed-money` (`200`), `unclaimed.org` (`200`), `identitytheft.gov` (`200`), `reportfraud.ftc.gov` (`200`), `imls.gov` (`200`), `pfd.alaska.gov` (`200`) | None (`$0`) | Federal & 50-state unclaimed property (`NAUPA`), FTC fraud/ID theft recovery, IMLS Public Libraries Survey, & Alaska PFD | **All 6 HTTP 200 live-verified** *(caught `404` on legacy `imls.gov/research-evaluation/data-collection/public-libraries-survey` path—route via `imls.gov`)*. |
| **WAF-Protected Portals (Deep-Link Only — No Scraping)** | `disasterassistance.gov` (`403`), `findhelp.org` (`403`), `consumer.ftc.gov` (`403`), `iafdb.travel.state.gov` (`403`), `hud.gov/.../cdbg` (`403`), `americorps.gov` (`403`), `missingmoney.com` (`403`) | N/A (`$0`) | Interactive federal/nonprofit intake & lookup portals | **Do NOT scrape HTML** (`403` WAF). Seed rules via OpenFEMA/Grants.gov/USA.gov/Federal Register & provide direct deep-links. |

### B. State & City Free Sources (50-State + Municipal)
1. **Socrata Discovery API (`GET https://api.us.socrata.com/api/catalog/v1`, `200`):** Live-verified municipal `311`, Open Referral community services, & neighborhood matching grant datasets across US cities/counties (e.g., `h2d8-ay42` Prince George's County MD, `2jgv-pqrq` New Orleans OPCD 311, `7at3-sxhp` Kansas City 311).
2. **NAUPA 50-State Unclaimed Property (`https://unclaimed.org/`, `200`):** Free state-by-state official unclaimed property lookup directory covering all 50 states, DC, and Puerto Rico (zero contingency-fee middlemen).
3. **Data.gov v4 API (`api.gsa.gov/technology/datagov/v4/search` with free registered `api.data.gov` key):** Indexes state-level Open311, public library branch GIS locations, and municipal participatory budgeting datasets.

---

## 3. What Data to Display (Standard + Category 17 Fields)

Every Category 17 record displays the **15 standard detail fields** (`id`, `title`, `programType`, `agency`, `jurisdictionLevel`, `state`, `countyOrCity`, `status`, `fundingOrBenefitAmount`, `deadline`, `eligibilitySummary`, `requiredDocuments`, `applicationProcess`, `officialUrl`, `lastVerifiedAt`) plus this typed `categorySpecificData` extension:

```ts
export type OtherCommunitySubType =
  | 'disaster_relief_fema_sba'
  | 'emergency_food_211_shelter'
  | 'consumer_connectivity_lifeline'
  | 'consumer_protection_recalls'
  | 'civic_library_public_service'
  | 'special_state_city_initiative';

export interface OtherCommunitySpecificData {
  subType: OtherCommunitySubType;

  // 1. Mandatory Source & Instrument Classification
  sourceClassification: 'Official Government' | 'Nonprofit / Community';
  isLoanNotGrant: boolean;                      // true for SBA Disaster Loans ($500k / $100k / $2M)
  historicalSunsetNote?: string;                // e.g., "ACP ended June 1, 2024; replaced in guide by FCC Lifeline ($9.25/$34.25)"

  // 2. OpenFEMA Live Disaster Metadata (for SubType = disaster_relief_fema_sba)
  femaDisasterNumber?: number;                  // e.g., 4956 (from OpenFEMA v2 DisasterDeclarationsSummaries)
  femaDeclarationString?: string;               // e.g., "DR-4956-FL"
  declarationType?: 'DR' | 'EM' | 'FM';         // Major Disaster | Emergency | Fire Management
  incidentType?: string;                        // Flood, Hurricane, Wildfire, Tornado, Severe Storm
  individualAssistanceDeclared?: boolean;       // `iaProgramDeclared` from OpenFEMA (determines FEMA IHP eligibility!)
  publicAssistanceDeclared?: boolean;           // `paProgramDeclared` from OpenFEMA
  declaredCountyFips?: string[];                // derived from `placeCode` / `declaredCountyArea`
  ihpHousingCapAmount?: number;                 // 44800 (FY26) | 46400 (FY27 eff. Oct 1, 2026)
  ihpOnaCapAmount?: number;                     // 44800 (FY26) | 46400 (FY27 eff. Oct 1, 2026)

  // 3. Connectivity, Consumer & Special Initiative Specifics
  lifelineMonthlyDiscount?: number;             // 9.25 standard | 34.25 Tribal
  eligibleQualifyingPrograms?: string[];        // ["SNAP", "Medicaid", "SSI", "Federal Public Housing", "Veterans Pension", "Income ≤135% FPL"]
  recallOrComplaintSource?: 'CPSC' | 'CFPB' | 'FTC';
  cpscRecallNumber?: string;

  // 4. Local Community & Public Service Routing
  localDeliveryChannel?:
    | 'FEMA_DRC_DisasterAssistance'
    | 'United_Way_211_Network'
    | 'Feeding_America_Food_Bank'
    | 'NAUPA_State_Unclaimed_Property'
    | 'USAC_Lifeline_National_Verifier'
    | 'Local_Public_Library_IMLS'
    | 'City_311_or_Participatory_Budgeting';
  helplineNumber?: string;                      // e.g., "211" or "1-800-621-3362 (FEMA)"
  noFeeWarning?: string;                        // e.g., "Free state unclaimed property lookup—never pay third-party finders"
}
```

### Standard Document Checklists (Shown in Category 17 Detail Pages)
- **FEMA `IHP` Disaster Assistance:** Social Security Number, insurance policy declaration/denial or settlement letter, proof of occupancy/ownership (lease, deed, utility bill), bank routing/account info, photos/receipts of home & personal property damage, and county address inside a declared `iaProgramDeclared: true` area.
- **SBA Physical & Economic Disaster Loans (`Loan`):** FEMA registration number (for homeowners/renters), recent federal income tax returns (`IRS Form 4506-C`), financial statements (`P&L` / schedule of liabilities for businesses), proof of collateral (`>$25,000`/`$50,000` thresholds), and loss verification.
- **FCC `Lifeline` (`USAC National Verifier`):** Proof of participation in a qualifying program (SNAP/Medicaid/SSI/FPHA/Veterans Pension benefit letter) **or** tax returns/pay stubs showing income `≤135% FPL`, plus government ID and address proof (only 1 Lifeline benefit per household).
- **State Unclaimed Property (`NAUPA` / `unclaimed.org`) & Special Initiatives (`Alaska PFD`):** Government photo ID, SSN/ITIN (claim verification), proof of past address/account ownership tied to the unclaimed asset, or state residency timeline proof (`Alaska PFD`).

---

## 4. Where & How to Display It

| UI Surface | Layout & Component Design (`80–250` Line Modular Components) |
|---|---|
| **Category 17 Hub (`/categories/other-government-and-community-services`)** | **1. Hero & Active Disaster Alert Banner:** Live county/state lookup backed by **OpenFEMA v2 `DisasterDeclarationsSummaries`** (*"Check Active Disaster Declarations in Your County"* — clearly distinguishes **`IA` Individual Assistance [Homeowners/Renters]** vs. **`PA` Public Assistance Only**), plus zero-fee disclaimer.<br>**2. Sticky 5-Subsection Anchor Nav (`17.1`–`17.5`)** with clear **`Closed Historical: ACP`** badge and **`Loan (Not Grant)`** callout on SBA Disaster.<br>**3. Rapid Local Community & Public Service Finder (`ServiceProvider` Cards):** Enter ZIP/State -> shows **`Nonprofit / Community`** **211 Helpline & Feeding America Food Banks**, **State Unclaimed Property Office (`unclaimed.org`)**, **FEMA DRC**, **Local Public Library (`imls.gov`)**, and **City `311` / Participatory Budgeting Portal**. |
| **Opportunity & Benefit Cards** | Displays: **Source Classification Badge** (`Official Government` vs. **`Nonprofit / Community`** — mandatory for `211`/Feeding America), **Instrument Warning Pill** (`Grant`, `Free Service`, `Monthly Discount [$9.25/$34.25]`, **`Loan — Repayment Required` [SBA]**), **Live Status Badge** (`Active Disaster DR-XXXX`, `Open`, `Closed Historical [ACP]`), and **Official Portal CTA**. |
| **Category 17 Filter Bar** | - **Sub-Topic:** `Disaster Relief (FEMA/SBA)`, `Emergency Food & 211`, `Lifeline & Connectivity`, `Consumer Protection & Recalls`, `Public Libraries & Civic Services`, `State/City Initiatives & Unclaimed Money`<br>- **Source Type:** `Official Government Only`, `Include Verified Nonprofit / Community (211)`<br>- **Assistance Form:** `Grants & Cash Relief`, `Disaster Loans (SBA)`, `Emergency Food / Goods`, `Monthly Utility/Internet Discount`, `Free Government Service`<br>- **Location:** `Federal`, `State (50 States + DC)`, `County / City / Declared Disaster FIPS` |
| **Program Detail View (`/opportunities/[slug]`)** | Preserves all **15 Standard Detail Fields** alongside 4 Category-17 modules: **1. OpenFEMA Live Declaration & County Check Card** (shows `DR` number, `iaProgramDeclared` boolean, registration deadline, & `$44,800`/`$46,400` cap), **2. Source & Financial Instrument Notice** (`Nonprofit / Community` or `Loan vs. Grant` warning), **3. Interactive Document Checklist** (local browser state), and **4. Direct Action Links** (`disasterassistance.gov`, `211.org`, `lifelinesupport.org`, `unclaimed.org`, `identitytheft.gov`). |
