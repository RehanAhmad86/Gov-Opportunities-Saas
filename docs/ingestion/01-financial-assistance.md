# Category 01 Ingestion & Source Tracking: Financial Assistance

> **Ingestion Tracking Specification** | Category: `01` (`financial-assistance`) | Source Spec: [01-financial-assistance.md](file:///C:/Users/PMLS/Documents/gov-opportunities-saas/docs/categories/01-financial-assistance.md)  
> **Verification Date:** `2026-11-27` (all 16 free `$0` sources, live HTTP/API tests, rate-limit caps, WAF blocks, and production traps verified live).  
> **Non-Negotiable Rule:** Zero paid APIs, zero prohibited scraping (`SAM.gov`, `fns.usda.gov`, `acf.hhs.gov`, `211.org`, `benefitscal.com`), zero `>16 MB` monolithic documents in `raw_ingestions`.

---

## 1. 3-Stage Ingestion & Normalization Pipeline (Category 01)

Every Category 01 source passes through this identical three-stage pipeline before appearing in the UI:

```text
Stage 1: Raw Staging (raw_ingestions)
  └─ Save per-item record: { sourceKey, externalId, sha256, fetchedAt, rawPayload }
  └─ Stream bulk files (77 MB Grants.gov XML / CSVs) into per-item docs (never 1 giant doc)
  └─ Short-circuit Stage 2 whenever sha256 matches previous verified sync

Stage 2: Source-Specific Adapters & Universal Normalization
  ├─ Canonical Listings (MongoDB: opportunities & service_providers)
  │    └─ Normalizes into Core Envelope + geography.states + categorySpecificData
  │    └─ Pre-computes display primitives: keyFacts[], structuredTables[], notices[], summary
  │    └─ Strips raw/double-encoded HTML, scrubs "N/A"/"TBD"/"-1", enforces Anti-Wipe Guard
  └─ Reference / Enrichment Collections (Non-Listing Utility Data)
       ├─ fpl_guidelines (HHS ASPE 100% baseline thresholds)
       ├─ policy_change_alerts (Federal Register early notices)
       └─ aln_funding_history (USAspending obligations by ALN)

Stage 3: Idempotent Upsert
  ├─ Dynamic Opportunities: unique index on (sourceKey, externalId)
  ├─ Ongoing Programmes: unique index on (aln, geography.level, geography.states, entityType)
  └─ Auto-Expiry Sweeper: sets status='closed' if closeDate < now && !isOngoing
```

---

## 2. Category 01 Source Ledger (All 16 Free `$0` Sources Tracked)

Track what is fetched from where, live status verified on `2026-11-27`, destination collection, and exact ingestion status.

### Group A: Verified Public Federal APIs & Bulk Feeds (7 Sources)

| # | Source Name (`sourceKey`) | Verified Endpoint / URL | Auth & Limits | Target Collection(s) | Live Check & Verified Production Rules | Sync Status |
|---|---|---|---|---|---|---|
| **01** | **HHS ASPE Poverty Guidelines (`aspe_fpl`)** | `GET https://aspe.hhs.gov/topics/poverty-economic-mobility/poverty-guidelines/api/{year}/{state}/{size}` (`year` `1983–2026`; `state`: `us\|ak\|hi`; `size`: `1–8`) | None (`$0`) | `fpl_guidelines` *(rebuilds SNAP/WIC/LIHEAP `structuredTables[]` in `opportunities`)* | **HTTP `200` verified.** Loop `3` states × `8` sizes = `24` calls annually. | `[ ] Pending` |
| **02** | **Federal Register v1 (`federal_register`)** | `GET https://www.federalregister.gov/api/v1/documents.json` & `/agencies.json` | None (`$0`) | `policy_change_alerts` | **HTTP `200` verified** (`22` FNS 2026 notices). Always pass `conditions[publication_date][gte]` and strip HTML from `abstract`. | `[ ] Pending` |
| **03** | **OpenFEMA v2 & v1 (`openfema_ihp`)** | `GET https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries` (`$filter=ihProgramDeclared eq true`) & `v1/FemaWebDisasterSummaries` | None (`$0`) | `opportunities` *(live disaster `IHP` & `D-SNAP` triggers)* | **HTTP `200` verified.** OData `$top` up to `1000–5000` paged via `$skip`. Join summaries on `disasterNumber`. | `[ ] Pending` |
| **04** | **Grants.gov API & Nightly XML (`grants_gov`)** | `POST https://api.grants.gov/v1/api/search2`, `POST .../fetchOpportunity`, & `https://prod-grants-gov-chatbot.s3.amazonaws.com/extracts/GrantsDBExtract{YYYYMMDD}v2.zip` | None (`$0`) | `opportunities` *(CSBG `93.569`, EFSP `97.024`, VITA/TCE)* | **HTTP `200` verified** (API + `GrantsDBExtract20261126v2.zip` + `grants.gov/search-results-detail/{id}`). **TRAP:** `search2` ignores `"aln"` in POST JSON (`1,375` hits for both `93.569` and `93.569\|97.024`)—fetch posted/forecasted once (or stream S3 XML) and filter locally by `opp.cfdaList`. Scrub `"none"`/`"0"` strings. | `[ ] Pending` |
| **05** | **Data.gov Catalog API v4 (`datagov_v4`)** | `GET https://api.gsa.gov/technology/datagov/v4/search` | Free `api.data.gov` key (`X-Api-Key`) | Meta-discovery → CSV/XLSX bulk downloads | **TRAP:** `DEMO_KEY` hits **`HTTP 429`** (`X-Ratelimit-Limit: 10`). Legacy `catalog.data.gov/api/3/action/*` is retired (`404`). Require free registered `DATA_GOV_API_KEY`. | `[ ] Pending` |
| **06** | **USAspending.gov v2 (`usaspending`)** | `POST https://api.usaspending.gov/api/v2/search/spending_by_category/cfda/` & `/spending_by_award/` | None (`$0`) | `aln_funding_history` | **HTTP `200` verified** (`$84.54B` SNAP). `spending_by_award/` returns **`400`** unless both `filters.award_type_codes` (`["02".."05"]` or `["06","10"]`) and `fields[]` are provided. | `[ ] Pending` |
| **07** | **SAM.gov Assistance Listings (`sam_aln`)** | `GET https://api.sam.gov/assistance-listings/v1/search?api_key={key}&limit=1000&offset=0` & Data.gov CC0 extract / `sam.gov/data-services` | Free `SAM_GOV_API_KEY` | `opportunities` *(canonical `Ongoing` federal `Programme` records)* | **`HTTP 200` verified** with `api_key` + `limit` (`104 KB` payload). *(Caught `400` on `status=Active&pageSize=`—use `limit` & `offset`.)* **Strict ToS: No scraping.** Personal keys cap at **`10` req/day**. Target ALNs: `10.551`, `10.557`, `10.569`, `10.646`, `93.558`, `93.568`, `93.569`, `97.024`, `97.048`, `97.049`, `97.050`. | `[ ] Pending` |

---

### Group B: Official Federal Portals & Reference Sources (4 Sources)

| # | Source Name (`sourceKey`) | Verified URLs | Ingestion & Policy Method | Target Collection | Live Status & Rules Verified | Sync Status |
|---|---|---|---|---|---|---|
| **08** | **USA.gov & `GSA/px-benefit-finder` (`usagov_ref`)** | `usa.gov/welfare-and-financial-assistance`, `/food-assistance`, `/help-with-utility-bills`, `/state-social-services`, `/state-local-governments`, `/benefit-finder`; `github.com/GSA/px-benefit-finder` | Light HTML fetch (`Crawl-delay: 10` per `robots.txt`) + GitHub schema reference | `opportunities` (curated federal/state links) | **HTTP `200` verified.** GitHub API confirms `px-benefit-finder` **`archived: true`** (`2026-02-05T22:27:46Z`)—use for schema ideas only, never live thresholds. | `[ ] Pending` |
| **09** | **USDA FNS (`usda_fns_curated`)** | `fns.usda.gov/snap/recipient/eligibility`, `/snap/state-directory`, `/snap/allotment/COLA`, `/wic/wic-eligibility-requirements`, `/tefap/state-local-agency`, `/sebt/summer-ebt-implementing-agency-resources`, `/contacts` (+ `/pd/*`, `/snap/retailer-locator-historical-data`) | **NO SCRAPING.** Ingest bulk CSV/XLSX via Data.gov v4 (`#05`); store URLs as verified `officialSourceUrl` | `opportunities` (`SNAP`, `WIC`, `TEFAP`, `Summer EBT`) | **WAF `403 Forbidden`** on automated scripts—never scrape `fns.usda.gov`. | `[ ] Pending` |
| **10** | **HHS ACF (`acf_hhs_curated` & `acf_liheappm`)** | `acf.hhs.gov/ofa/help-families`, `/ofa/data/tanf-data`, `/ocs/map-state-and-territory-contact-listing`; **`liheappm.acf.gov`**, `/datawarehouse`, `/program-resources` | **NO SCRAPING `acf.hhs.gov`.** Export state LIHEAP profiles from `liheappm.acf.gov` | `opportunities` (`TANF`, `CSBG`, `LIHEAP`) | `acf.hhs.gov` returns **`202` bot-challenge**; `liheappm.acf.gov` is **HTTP `200`**. Do not use `liheapch.ncat.org` (TLS fail). | `[ ] Pending` |
| **11** | **IRS Tax Credits & VITA (`irs_tax_credits`)** | `irs.gov/.../earned-income-tax-credit-eitc`, `/earned-income-and-earned-income-tax-credit-eitc-tables`, `/states-and-local-governments-with-earned-income-tax-credit`, `/child-tax-credit`, `irs.gov/individuals/free-tax-return-preparation-for-qualifying-taxpayers` | Light annual HTML table extraction (`irs.gov/robots.txt` `200`) + direct VITA locator link | `opportunities` (`EITC`, `CTC`, State EITC tables) & `service_providers` | **HTTP `200` verified.** No public VITA REST API/CSV—link cleanly to official IRS VITA tool. | `[ ] Pending` |

---

### Group C: State, County & City Open Data & Directories (4 Sources)

| # | Source Name (`sourceKey`) | Verified Endpoint / URL Pattern | Ingestion & Policy Method | Target Collection | Live Status & Rules Verified | Sync Status |
|---|---|---|---|---|---|---|
| **12** | **Socrata Discovery + SODA JSON (`socrata_municipal`)** | `GET https://api.us.socrata.com/api/catalog/v1` & `https://{domain}/resource/{4x4}.json` | Direct JSON / SoQL (`$0`, optional `X-App-Token`) | `opportunities` & `service_providers` | **HTTP `200` verified.** **TRAP:** `data.cityofnewyork.us/resource/9jbx-hna8.json` is historical monthly caseload counts (`2007–2022`), not programmes—always check `updatedAt` & column schema first. | `[ ] Pending` |
| **13** | **State CKAN / DKAN APIs (`state_ckan`)** | e.g., `https://data.ca.gov/api/3/action/package_search`, `package_show`, `datastore_search` | Direct CKAN Action v3 JSON (`$0`) | `opportunities` & `service_providers` | **HTTP `200` verified** (`CalFresh` search). Paginate `package_search`; query tabular rows when `datastore_active: true`. | `[ ] Pending` |
| **14** | **50-State Official Agency Directories (`state_dir_seed`)** | Seeded from `usa.gov/state-social-services`, IRS State EITC page, & State Dept. of Revenue portals (15 states + DC CTCs) | Versioned TypeScript/JSON seed + weekly automated HTTP link verifier | `opportunities` (`50-state` `Programme` records) | **`200` on seed hubs.** Covers state TANF, SNAP, WIC, General Assistance, State EITC, and State CTCs. | `[ ] Pending` |
| **15** | **County & City GA / Crisis Portals (`local_ga_seed`)** | Discovery: `usa.gov/state-local-governments`; Portals: `benefitscal.com`, `otda.ny.gov`, `nj.gov/humanservices/`, `dhs.state.il.us` | Curated outbound `officialApplicationUrl` links + selective county directory seeds | `service_providers` & `opportunities` | **`nj.gov/humanservices/` `200`**; **`benefitscal.com` `403` WAF**; **`otda.ny.gov` & `dhs.state.il.us` `000` (TLS/bot timeout)**—never blindly scrape; link directly. | `[ ] Pending` |

---

### Group D: Supplementary Non-Governmental Directory (1 Source)

| # | Source Name (`sourceKey`) | Verified Portal / Auth | Governance & Display Rule | Target Collection | Live Check Verified | Sync Status |
|---|---|---|---|---|---|---|
| **16** | **211 National Data Platform (`unitedway_211`)** | Portal: `https://apiportal.211.org` · Signup: `https://apiportal.211.org/signup` *(signup unavailable — deferred for later)* | Never scrape `211.org` (`robots.txt` `404`). Exclude for now until API signup works. **Mandatory badge: `sourceClassification: 'nonprofit_community'`** | `service_providers` & supplementary crisis `opportunities` | **`apiportal.211.org` `200`, signup unavailable on `2026-11-27`.** | `[ ] Excluded for now` |

---

## 3. Upsert Keys & Category 01 Milestone Tracker

- **MongoDB Cluster:** Configured in `.env.local` (`cluster0.nilln6t.mongodb.net`, database `gov_opportunities_saas`).
- **Implementation Order for Category 01:**
  1. `[ ]` Build shared Mongoose schemas (`RawIngestion`, `Opportunity`, `ServiceProvider`, `SourceRegistry`, `FplGuideline`, `PolicyChangeAlert`, `AlnFundingHistory`) in `src/models/`
  2. `[ ]` Implement `aspe_fpl` (`24` calls) + `sam_aln` / `grants_gov` / `openfema_ihp` Stage 1–3 connectors in `src/services/ingestion/connectors/cat-01/`
  3. `[ ]` Implement curated 50-state SNAP/TANF/WIC/LIHEAP/EITC/CTC verified seed + `socrata_municipal` active office lookup
  4. `[ ]` Verify MongoDB Atlas indexes, record counts, and display output on `/` & `/explore`
