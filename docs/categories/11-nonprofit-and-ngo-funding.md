# Category 11: Nonprofit & NGO Funding

> **Phase 1 Specification** | Slug: `nonprofit-and-ngo-funding` | Launch Market: **USA (Federal, State, County/City & Direct Foundations)**  
> **Verification Date:** `2026-11-27` (all endpoints, live `hitCount=818` Grants.gov query, ProPublica 990 API, IRS BMF/990 pages, CA Grants CKAN, and foundation `robots.txt` rules below were verified live).  
> **Non-Negotiable Boundaries:** Strict **\$0 data acquisition**—**NO Candid subscriptions, NO paid grant databases, NO grant-writing consultancy/lead-routing, NO submitting applications on nonprofits' behalf.** Every private foundation or charitable opportunity must come from direct public/990-PF/foundation sources and be **strictly labeled separately from Official Government programmes**.

---

## 1. Subsections & 3-Level Coverage (Federal, State, County/City + Foundations)

Category 11 covers federal & state nonprofit grants, community development grants, charitable & service programmes, arts/humanities/science/research institutional grants, social-impact funding, and free foundation-direct opportunities across **6 subsections** and all **3 US government levels** (plus direct Private Foundations).

| Code | Subsection | Level 1 — Federal Coverage | Level 2 — State Coverage (All 50 States + DC) | Level 3 — County, City & Private Foundation Coverage |
|---|---|---|---|---|
| `11.1` | **Federal & State Nonprofit Grants** | **Grants.gov** (`eligibilities: "12|13"` — `501(c)(3)` and non-`501(c)(3)` nonprofits; **818** posted/forecasted opportunities live on `2026-11-27`), **FEMA Nonprofit Security Grant Program (`NSGP` `97.008`)**, **AmeriCorps State & National (`94.006`)**, **AmeriCorps VISTA (`94.013`)**, **AmeriCorps Seniors (`94.011`/`94.016`/`94.002`)** | State nonprofit grant portals (e.g., **California Grants Portal `grants.ca.gov`**, NY State Financial System, state **AmeriCorps Service Commissions**, state **NSGP Administrative Agencies [SAAs]**) | County/city nonprofit operating & capacity-building grants, municipal youth/social-service RFPs |
| `11.2` | **Community Development & Capacity Grants** | **HUD CDBG (`14.218`)**, **HUD Section 4 Capacity Building (`14.252`)**, **HUD CoC (`14.267`) & ESG (`14.231`)** *(nonprofit subrecipients)*, **USDA Community Facilities (`10.766`)**, **USDA RCDI (`10.446`)**, **HHS CSBG (`93.569`)** | State Departments of Community Affairs / Housing & Commerce administering non-entitlement `CDBG` & rural community grants | Municipal **CDBG Entitlement Cities & Urban Counties** subgrants, local Community Development Financial Institutions (`CDFIs`) |
| `11.3` | **Charitable & Social Impact Programmes** | **HHS** community health/social-services grants, **DOJ OVC / OVW / BJA** nonprofit community-justice & victim-services grants, **SAMHSA** community behavioral-health grants | State human-services, public-health, and opioid-settlement nonprofit community grants | Local United Way / Community Foundation regional impact funds *(strictly tagged `Nonprofit / Community` or `Private Foundation`)* |
| `11.4` | **Arts, Humanities, Museums, Libraries & Research Grants** | **NEA** (`45.024` Grants for Arts Projects), **NEH** (`45.149` / `45.164` Humanities Grants), **IMLS** (`45.301` Museums for America, `45.312` National Leadership Grants), **NSF** (`47.*` nonprofit research orgs), **NIH** (`api.reporter.nih.gov`) | **State Arts Agencies** (all 50 states + DC via `NASAA`), **State Humanities Councils** (50+ NEH state affiliates), State Library Agencies (`LSTA`) | Municipal cultural affairs grants, local arts council operating & project grants |
| `11.5` | **Free Foundation-Direct Opportunities *(Private Foundation Label Mandatory)*** | **IRS Form 990-PF & EO BMF Public Disclosure** (free `\$0` discovery of active US 501(c)(3) private grantmaking foundations, assets, NTEE focus areas, and historical grant sizes via IRS XML & ProPublica API) | Statewide philanthropic & corporate foundation portals (sourced directly from official foundation sites) | **Direct Foundation Websites & Community Foundations** (e.g., Ford Foundation, RWJF, WKKF, Mellon, local Community Foundations) — strictly labeled **`Private Foundation`** |

### Three-Entity Data Integrity Mapping (Category 11)
1. **`Programme`:** Ongoing grantmaking frameworks (e.g., *FEMA NSGP*, *NEA Grants for Arts Projects*, *AmeriCorps VISTA*, *HUD CDBG Nonprofit Subgrants*, *USDA Community Facilities*, *State Arts Council Operating Support*, *Direct Foundation Open Grantmaking Tracks*).
2. **`Opportunity`:** Dated NOFOs & open RFP cycles (e.g., *818 live Grants.gov Nonprofit NOFOs*, *CA Grants Portal daily open grants*, *Foundation LOI/RFP windows*).
3. **`Service Provider` / Funder Registry:** Grantmaking bodies & nonprofit compliance registries (e.g., *State Arts Agencies*, *State NSGP Administrative Agencies*, *US Private Foundations* enriched from IRS EO BMF + 990-PF filings).

### Cross-Category Deduplication Rules
- **Source Classification Separation (Non-Negotiable):** Every record MUST explicitly carry `sourceClassification: 'government' | 'nonprofit_community' | 'private_foundation'`. Private foundation opportunities are visually separated from government programmes and can be filtered out with one click.
- **Individual Academic Fellowships vs. Org Grants (Cat. 11 vs. Cat. 07):** Individual student/faculty fellowships (`NSF GRFP`, `NIH F31`) live in **Category 07 (`07.5`)**; institutional/nonprofit organization grants (`NEA`, `NEH`, `IMLS`, `NSF` nonprofit awards) live in **Category 11 (`11.4`)**.
- **Small Business vs. Nonprofit Grants (Cat. 11 vs. Cat. 10):** For-profit small business grants (`SBIR`, `SBA`, `STEP`) live in **Category 10**; `501(c)(3)` and non-`501(c)(3)` nonprofit grants (`eligibilities: 12|13`) live in **Category 11**.
- **Environmental Nonprofit Grants (Cat. 11 vs. Cat. 14) & Housing CoC/ESG (Cat. 11 vs. Cat. 02):** Owned by Cat. 14 and Cat. 02 respectively when topic-specific, and cross-linked for nonprofits in Category 11 without duplicate records.

---

## 2. Exact Free (\$0) Data Sources (Verified Live)

All sources below cost **\$0** for data acquisition (completely replacing paid Candid/FDO subscriptions). Live checks from `2026-11-27` are documented below.

### A. Verified Free Federal APIs, Bulk Datasets & Foundation 990 Intelligence

| Source Name | Live-Verified Endpoint / URL | Auth & Cost | Data Provided for Cat. 11 | Live Check & `robots.txt` / Policy Notes |
|---|---|---|---|---|
| **Grants.gov Public API (`search2` & `fetchOpportunity`)** | `POST https://api.grants.gov/v1/api/search2` with `{"eligibilities":"12|13","oppStatuses":"posted|forecasted"}` & `fetchOpportunity` | None (`$0`) | **818 live/forecasted federal nonprofit grant opportunities** across HHS, HUD, DOJ, USDA, NEA, NEH, IMLS, FEMA NSGP, AmeriCorps | **HTTP 200 live-verified** (`hitCount: 818` tested `2026-11-27`). |
| **ProPublica Nonprofit Explorer API v2** | `GET https://projects.propublica.org/nonprofits/api/v2/search.json?q={q}` & `GET .../organizations/{ein}.json` | None (`$0`) | Free JSON access to IRS **Form 990, 990-EZ, and 990-PF** filings, `NTEE` codes, assets, grantmaking foundation profiles, and digitized financial schedules | **HTTP 200 live-verified**. `robots.txt` (`200`). Respect rate limits & ProPublica attribution; no SLA. |
| **IRS Exempt Organizations (`EO BMF` & `Form 990 XMLs`)** | EO BMF CSVs: `https://www.irs.gov/charities-non-profits/exempt-organizations-business-master-file-extract-eo-bmf`; Form 990 XMLs: `https://www.irs.gov/charities-non-profits/form-990-series-downloads` | None (`$0`) | Complete US tax-exempt registry (EIN, NTEE, subsection, foundation code, assets) + raw machine-readable `990-PF` XMLs (grantmaker recipients & amounts) | **Both HTTP 200 live-verified**. |
| **California Grants Portal (`grants.ca.gov` & CKAN)** | Portal: `https://www.grants.ca.gov/`; CKAN API: `https://data.ca.gov/api/3/action/package_search?q=%22California+Grants+Portal%22` | None (`$0`) | Daily-updated CSV/JSON feed of all California state grants open to nonprofits | **Both HTTP 200 live-verified**. |
| **NEA & NEH Grant Portals** | `https://www.arts.gov/grants` (`200`) & `https://www.neh.gov/grants` (`200`) | None (`$0`) | Arts & humanities institutional grant programs & guidelines | **Both HTTP 200 live-verified** (shared with Cat. 07). |
| **SAM.gov, Data.gov v4, USAspending.gov v2** | SAM.gov ALN API/Extracts (`94.006`, `94.013`, `97.008`, `45.024`, `45.149`, `45.301`, `14.218`, `14.252`, `10.766`); USAspending `spending_by_award` | None / Free key (`$0`) | Federal nonprofit programme descriptions & historical nonprofit award context | Live-verified in Cat. 01; **no scraping SAM.gov**. |

### B. Agency WAF Notes & State/Foundation Direct Sources
- **WAF / Timeout Observations on Federal Subpages:** `americorps.gov/partner/funding-opportunities` (`403`), `fema.gov/grants/preparedness/nonprofit-security` (`403`), `imls.gov/grants` (timeout). **Do not scrape** these subpages—ingest all active AmeriCorps, FEMA NSGP, and IMLS NOFOs via **Grants.gov `search2`** + **SAM.gov ALNs** and link directly to canonical portals.
- **State Grants & Arts Councils:** `https://nasaa-arts.org/` (50-state arts agency directory) + state open-data grant APIs (CA `grants.ca.gov`, state CommonGrants/CKAN/Socrata portals via `api.us.socrata.com/api/catalog/v1` — note `grants.illinois.gov` failed DNS resolution, so verify state grant URLs via `usa.gov/state-local-governments`).
- **Direct Foundation Sources (`Private Foundation` Only, Verified `robots.txt`):**
  - `https://www.fordfoundation.org/robots.txt` (`200`, `Disallow:` empty, `sitemap_index.xml`)
  - `https://www.wkkf.org/robots.txt` (`200`, `Disallow:` empty, `sitemap_index.xml`)
  - `https://www.rwjf.org/robots.txt` (`200`, respects disallowed internal/DAM/search paths)
  - `https://www.mellon.org/robots.txt` (`200`, `Allow: /`, `Disallow: /search` — *also note `GPTBot`/`ChatGPT-User`/`Google-Extended` disallowed*, so follow non-AI-training crawling rules strictly).

---

## 3. What Data to Display (Standard + Category 11 Fields)

### Standard Fields + Category 11 `categorySpecificData` Contract

```ts
export interface NonprofitNgoSpecificData {
  subsection:
    | 'federal_state_nonprofit_grants'
    | 'community_development_capacity'
    | 'charitable_social_impact'
    | 'arts_humanities_science_research'
    | 'foundation_direct_opportunities';
  fundingSourceOrigin: 'federal_government' | 'state_local_government' | 'private_foundation' | 'community_foundation';
  assistanceListingNumber?: string; // e.g. "94.006", "97.008", "45.024", "45.149", "45.301", "14.218"
  eligibleOrgStatuses: Array<
    | '501c3_public_charity'
    | 'non_501c3_nonprofit'
    | 'faith_based_organization'
    | 'fiscally_sponsored_project'
    | 'tribal_nonprofit'
    | 'museum_or_library'
  >;
  nteeFocusAreas?: string[];        // Aligned with IRS NTEE codes (e.g. A=Arts, B=Education, E=Health, L=Housing, P=Human Services)
  grantTerms?: {
    awardFloorUsd?: number;
    awardCeilingUsd?: number;
    requiresMatchOrCostShare?: boolean;
    matchPercent?: number;
    allowsGeneralOperatingSupport?: boolean; // Critical for nonprofits! (project-restricted vs. unrestricted operating)
    requiresLetterOfInquiry?: boolean;       // Common for Private Foundations (LOI -> Full Proposal)
    indirectCostRateNote?: string;           // e.g. 15% federal de minimis indirect rate (2 CFR 200)
  };
  complianceRequirements?: {
    requiresSamUei?: boolean;                // Federal grants
    requiresIrs990History?: boolean;
    requiresStateCharityRegistration?: boolean;
    submittedViaStatePassThrough?: boolean;  // e.g. FEMA NSGP & non-entitlement CDBG go through State SAA
  };
  funderProfile990Ref?: {                    // Enriched from IRS EO BMF / ProPublica 990-PF
    funderEin?: string;
    totalAssetsUsd?: number;
    typicalAnnualGivingUsd?: number;
  };
  crossCategoryRef?: {
    category: string;                        // e.g. "02" (CoC/ESG), "07" (Individual Fellowships), "14" (EPA)
    note: string;
  };
}
```

### Standard Required Documents Checklist Patterns (Category 11)
- **Federal & State Nonprofit Grants (`Grants.gov`, `FEMA NSGP`, `AmeriCorps`, `NEA/NEH/IMLS`):** IRS `501(c)(3)` Determination Letter (or fiscal sponsorship agreement if permitted), active **`SAM.gov` UEI** & `EIN`, most recent IRS `Form 990` / `990-EZ`, audited financial statements (if above threshold), board of directors roster, `SF-424` budget & project narrative, state charity registration good-standing proof, vulnerability assessment (mandatory for FEMA NSGP!).
- **Private Foundation Grants (`LOI` / Direct Portal):** `501(c)(3)` Determination Letter, Form 990, operating budget & board list, Letter of Inquiry (`LOI`) or concept note, diversity/impact metrics.

---

## 4. Where & How to Display It

### A. Category 11 Hub & Listing Cards
- **Location:** `/categories/nonprofit-and-ngo-funding` and Category 11 results in `/explore`.
- **Card Anatomy (Strict Government vs. Foundation Separation):**
  1. **Top Badge Row:** `EntityType` + **Prominent Source Origin Badge** (`Official Federal Gov` / `Official State/Local Gov` vs. distinct `Private Foundation` / `Community Foundation`) + `Status` (`Open`, `Forecasted`, `LOI Window`, `Ongoing`).
  2. **Header:** Grant / Foundation Opportunity Name + Funder Name + Geography Scope (`National`, `Statewide`, `Regional/County`).
  3. **Nonprofit Snapshot Strip:** Award Range (`$10k–$250k`), Eligible Org Pill (`501(c)(3) Only` vs. `Fiscal Sponsor / Non-501(c)(3) Eligible`), Support Type (`General Operating` vs. `Project-Restricted`), and `State SAA Pass-Through` or `LOI Required` tag.
  4. **Footer:** `Last Verified: YYYY-MM-DD` + Actions (`Save`, `Compare`, `Track`, `Official Portal ↗`).

### B. Category 11 Filter Controls
1. **Source Type Segmented Toggle (Mandatory Clear Separation):** `All Sources`, `Official Government Only (Federal/State/Local)`, `Private & Community Foundations Only`.
2. **Location Cascade:** Country (`US`) → State (`All 50 + DC`) → County / City.
3. **Subsection & NTEE Mission Filter:** `Arts & Humanities`, `Community Development`, `Human Services`, `Youth & Education`, `Health`, `Security (NSGP)`, `Capacity Building`.
4. **Org & Grant Terms Filter:** `General Operating Support`, `Allows Non-501(c)(3) / Fiscal Sponsorship`, `No Match Required`, `No LOI / Open RFP`, `Hide Closed`.

### C. Opportunity / Funder Detail Page (`/opportunities/[slug]`)
1. **Hero & Source Classification Banner:** Clearly identifies whether the funder is an **Official Government Agency** or a **Private Foundation** (with `990-PF` asset/giving context if a foundation), `Last Verified` date, and **"Apply on Official Portal ↗"** CTA. *(Strictly NO paid grant-writer / RFP consultant lead forms.)*
2. **Pass-Through & Indirect Cost Card:** Flags state-pass-through workflows (e.g., FEMA NSGP goes through the state SAA, not directly to FEMA) and indirect cost rules (`2 CFR 200`).
3. **IRS 990 Funder Context Panel:** For private foundations, displays public IRS `990-PF` asset size, EIN, and NTEE focus from ProPublica/IRS EO BMF (`$0` transparency).
4. **Interactive Required-Documents Checklist & Cross-Links:** Interactive checkable nonprofit docs (`501(c)(3)` letter, `SAM UEI`, `Form 990`, board list) + cross-links to **Cat. 02** (CoC/ESG), **Cat. 07** (individual fellowships), and **Cat. 14** (EPA environmental grants).
