# Category 14: Environment & Sustainability

> **Phase 1 Specification** | Slug: `environment-and-sustainability` | Launch Market: **USA (Federal, State, County/City & Water Districts)**  
> **Verification Date:** `2026-11-27` (all endpoints, Grants.gov `ENV|NR` `hitCount=83`, Socrata municipal rebate datasets, `robots.txt` rules, and 2025–2026 OBBBA statutory status changes below were verified live).  
> **Non-Negotiable Boundaries:** Discovery, verified environmental/water/clean-tech eligibility, document checklists, local water-utility & EPA grant locators, and direct links to official portals only. Zero consultancy/grant-writer routing, zero application submission on users' behalf, zero paid data providers.  
> **Critical 2026 Accuracy Rule:** Federal EPA **Greenhouse Gas Reduction Fund (`GGRF`, including Solar for All/NCIF/CCIA)** and **Community Change Grants (`CCG`)** were repealed/terminated under 2025 OBBBA legislation and agency closeout actions (subject to ongoing litigation) and **must be marked `closed`**—never shown as open for new applications.

---

## 1. Subsections & 3-Level Coverage (Federal, State, County/City & Water District)

Category 14 covers EPA & federal environmental grants, commercial/community renewable & climate funding, wildlife/watershed/urban-forestry conservation, municipal water & recycling rebates, and clean-technology/green-business tax incentives across **5 subsections** and all **3 US government levels**.

| Code | Subsection | Level 1 — Federal Coverage | Level 2 — State Coverage (All 50 States + DC) | Level 3 — County, City & Water District Coverage |
|---|---|---|---|---|
| `14.1` | **Environmental Grants (`EPA` & `NOAA`)** | **EPA Grants:** Brownfields (`66.818`), Pollution Prevention (`P2` `66.708`), Diesel Emissions Reduction (`DERA` `66.039`/`66.040`), Solid Waste Infrastructure for Recycling (`SWIFR` `66.920`), Environmental Education (`66.951`), Clean/Drinking Water State Revolving Funds (`CWSRF 66.458` / `DWSRF 66.468`); **NOAA** Coastal Zone & Habitat Restoration (`11.463`/`11.473`); *(Closed Historical: **GGRF** & **Community Change Grants**)* | State Departments of Environment / Ecology administering `CWSRF`/`DWSRF`, state Brownfields cleanup grants, & state air/water quality grants | Municipal brownfields RLFs, county air-quality district clean-equipment grants, watershed council restoration subgrants |
| `14.2` | **Renewable Energy & Climate Funding** | **DOE** commercial/utility-scale & industrial decarbonization grants (`ARPA-E 81.135`, `GRIP` grid resilience, geothermal/hydro/microgrids); **IRS §45Y & §48E** Tech-Neutral Clean Electricity Credits *(2026 OBBBA cutoff: wind/solar placed in service after **Dec 31, 2027** cut off unless construction began by **July 4, 2026**; strict Prohibited Foreign Entity rules apply)* | State Green Banks (e.g., NY Green Bank, CT Green Bank, CA IBank), state community-solar & industrial clean-energy grants *(Residential solar/WAP/HOMES/HEAR live in Cat. 05)* | Municipal climate-action grants, county Community Choice Aggregation (`CCA`) clean-power rebates |
| `14.3` | **Conservation Programmes (Wildlife, Watershed & Urban Forestry)** | **DOI USFWS** Partners for Fish and Wildlife (`15.631` private-land habitat restoration), **NAWCA** (`15.623` wetlands); **USDA USFS** Urban & Community Forestry (`10.675`) & Landscape Scale Restoration (`10.664`); **NFWF** (`nfwf.org` federal-private conservation partnerships) | State Wildlife Action Plan landowner incentives, state forestry/tree-canopy & land-trust easement tax credits | County/city urban tree-planting & heat-island canopy grants, local land trusts & watershed restoration districts |
| `14.4` | **Water & Recycling Rebates** | **US Bureau of Reclamation `WaterSMART` (`15.507`)** (Western water/irrigation districts, cities, tribes); **EPA WaterSense** Rebate Finder (`lookforwatersense.epa.gov/rebates/`) connecting residents & businesses to local water-district rebates; **EPA `SWIFR` (`66.920`)** | State water-efficiency & drought-resiliency turf/appliances rebates (e.g., CA Save Our Water, UT/CO/AZ state turf programs), state circular-economy/recycling market grants | **Municipal & Water-District Rebates** (WaterSense toilets, smart irrigation, rainwater barrels, **turf replacement / xeriscaping**, greywater, commercial water audits — e.g., Austin Water, SoCal WaterSmart, SNWA, Denver Water), city composting & e-waste recycling programs |
| `14.5` | **Clean Technology & Green Business Incentives** | **IRS §45V** Clean Hydrogen *(OBBBA construction deadline moved to **Jan 1, 2028**)*, **IRS §45Z** Clean Fuel Production *(2026 GREET/PFE rules)*, **IRS §45Q** Carbon Oxide Sequestration; **EPA `P2` (`66.708`)** source-reduction grants; **SBIR/STTR** green-tech solicitations *(Cat. 10.2)* | State green-business certification & zero-waste equipment grants, state clean-hydrogen / SAF / battery-manufacturing tax credits | Municipal green-business stipends, local commercial recycling/composting bin & haulage rebates |

### Three-Entity Data Integrity Mapping (Category 14)
1. **`Programme`:** Ongoing schemes (e.g., *EPA WaterSense Local Utility Rebate Network*, *USFWS Partners for Fish & Wildlife*, *CWSRF / DWSRF*, *IRS §45Q / §45Z / §45Y / §48E [with statutory sunset/PFE rules]*, *State Green Bank Financing*, *Closed Historical: EPA GGRF / CCG*).
2. **`Opportunity`:** Time-bound NOFOs & rebate cycles (e.g., *83 live Grants.gov `ENV|NR` NOFOs*, *EPA Brownfields / SWIFR / P2 / DERA Cycles*, *USBR WaterSMART Grant Windows*, *NFWF Seasonal Conservation RFPs*, *City Water-Conservation Rebate Allocations*).
3. **`Service Provider`:** Local water districts & administering agencies (e.g., *Local Water Utilities* from EPA Envirofacts `WATER_SYSTEM` + WaterSense Rebate Finder, *State Environmental/SRF Agencies*, *NFWF*).

### Cross-Category Deduplication Rules
- **Residential Solar, Heat Pumps, Insulation & LIHEAP/WAP (Cat. 14 vs. Cat. 05):** Owned by **Category 05**; Category 14 covers commercial/community/industrial clean tech, water/recycling rebates, conservation, and EPA grants.
- **EVs, Charging & Clean School Bus / Heavy-Duty Fleets (Cat. 14 vs. Cat. 06):** Owned by **Category 06**; EPA `DERA` non-road/port/industrial diesel or cross-cutting EPA grants link cleanly without duplicate listings.
- **Farm Conservation (`NRCS EQIP`/`CSP`/`CRP`) & Rural Energy (`REAP`) (Cat. 14 vs. Cat. 13 & Cat. 10):** Farm conservation lives in **Cat. 13.4** and `REAP` in **Cat. 10.6 / 13.1**; non-farm wildlife/urban forestry/watershed/recycling live in **Cat. 14**.

---

## 2. Exact Free (\$0) Data Sources (Verified Live)

All sources below cost **\$0** for data acquisition. Live checks from `2026-11-27` are documented below.

### A. Verified Public Federal APIs, Datasets & Portals

| Source Name | Live-Verified Endpoint / URL | Auth & Cost | Data Provided for Cat. 14 | Live Check & `robots.txt` / Policy Notes |
|---|---|---|---|---|
| **Grants.gov Public API (`ENV\|NR`)** | `POST https://api.grants.gov/v1/api/search2` with `{"fundingCategories":"ENV|NR","oppStatuses":"posted|forecasted"}` & `fetchOpportunity` | None (`$0`) | **83 active/forecasted Environment & Natural Resources NOFOs** (EPA, DOI/USFWS, USBR WaterSMART, NOAA, USFS) | **HTTP 200 live-verified** (`hitCount: 83` on `2026-11-27`). |
| **EPA WaterSense Rebate Finder** | `https://lookforwatersense.epa.gov/rebates/` (`200`) | None (`$0`) | Official national directory of local water-utility & municipal rebates for toilets, irrigation, rain barrels, & turf | **HTTP 200 live-verified**. *(Caught `404` on legacy `epa.gov/watersense/rebates-and-incentives`—use `lookforwatersense.epa.gov/rebates/`.)* |
| **EPA Envirofacts REST API (`efservice`)** | `GET https://data.epa.gov/efservice/WATER_SYSTEM/STATE_CODE/{ST}/ROWS/0:100/JSON` | None (`$0`) | Official public water systems (`pwsid`, `pws_name`, active status) for matching local water districts | **HTTP 200 live-verified**. |
| **EPA Grants Portal & `robots.txt`** | `https://www.epa.gov/grants` (`200`) & `https://www.epa.gov/robots.txt` (`200`) | None (`$0`) | Brownfields, SWIFR, P2, DERA, & SRF guidance and GGRF/CCG closeout status | **Both HTTP 200 live-verified**. |
| **US Bureau of Reclamation `WaterSMART`** | `https://www.usbr.gov/watersmart/` (`200`) | None (`$0`) | Water & Energy Efficiency Grants (`15.507`), Small-Scale Water Efficiency, & Water Recycling | **HTTP 200 live-verified**. |
| **NFWF (`nfwf.org`)** | `https://www.nfwf.org/` (`200`) & `https://www.nfwf.org/robots.txt` (`200`) | None (`$0`) | Public-private wildlife, coastal, & watershed conservation grant RFPs (`Nonprofit / Community` or `Public-Private` tagged) | **Both HTTP 200 live-verified**. |
| **SAM.gov, Data.gov v4, Federal Register v1** | SAM.gov ALN API/Extracts (`66.818`, `66.920`, `66.708`, `66.458`, `66.468`, `15.507`, `15.631`, `10.675`, `81.135`); Federal Register for IRS §45Z/§45V/§45Y/§48E rules | None / Free key (`$0`) | Authoritative federal programme metadata & IRS/EPA rule updates | Live-verified in Cat. 01; **no scraping SAM.gov**. |

### B. State, Municipal & Water-District Free Sources (50-State + Local)
1. **Socrata Discovery API (`GET https://api.us.socrata.com/api/catalog/v1`, `200`):** Discovers live municipal water-conservation & green-grant APIs (e.g., verified live: `datahub.austintexas.gov` dataset `b2rs-krjr` *Austin Water - Available Conservation Rebates* and `data.delaware.gov` dataset `nsgd-n2gb` *Green Energy Program Grants*).
2. **State Environmental / SRF / Green Bank Portals:** Seeded via `usa.gov/state-local-governments` + Data.gov v4 across all 50 states + DC.

---

## 3. What Data to Display (Standard + Category 14 Fields)

### Standard Fields + Category 14 `categorySpecificData` Contract

```ts
export interface EnvironmentSustainabilitySpecificData {
  subsection:
    | 'environmental_grants_epa'
    | 'renewable_energy_climate_funding'
    | 'conservation_programmes'
    | 'water_recycling_rebates'
    | 'clean_tech_green_business_incentives';
  environmentalDomain: Array<
    | 'water_conservation_turf_rebate'
    | 'recycling_circular_economy'
    | 'brownfields_remediation'
    | 'air_quality_diesel_reduction'
    | 'wildlife_wetlands_urban_forestry'
    | 'clean_hydrogen_fuel_carbon_tech'
    | 'industrial_or_utility_clean_energy'
  >;
  assistanceListingNumber?: string; // e.g. "66.818", "66.920", "66.708", "15.507", "15.631", "10.675"
  rebateOrGrantTerms?: {
    awardFloorUsd?: number;
    awardCeilingUsd?: number;
    rebatePerUnitNote?: string;     // e.g. "$2–$3/sq ft turf replacement", "$100–$250 WaterSense toilet"
    matchRequired?: boolean;
    matchPercent?: number;
  };
  eligibleApplicants: Array<
    | 'residential_water_customer'
    | 'commercial_or_green_business'
    | 'municipality_or_water_district'
    | 'nonprofit_or_watershed_group'
    | 'tribal_nation'
    | 'private_nonfarm_landowner'
  >;
  statutoryDeadlineAndCompliance?: { // Crucial for 2026 OBBBA clean-tech tax credits & terminated EPA funds
    isTerminatedOrRepealed?: boolean; // True for GGRF / Community Change Grants
    constructionStartDeadline?: string; // e.g. "2026-07-04" (45Y/48E safe harbor), "2028-01-01" (45V)
    placedInServiceCutoff?: string;     // e.g. "2027-12-31" (45Y/48E wind & solar)
    prohibitedForeignEntityRulesApply?: boolean;
  };
  crossCategoryRef?: {
    category: string;                   // e.g. "05" (Home Energy), "06" (EV/Bus), "10"/"13" (REAP/NRCS)
    note: string;
  };
}
```

### Standard Required Documents Checklist Patterns (Category 14)
- **Local Water & Recycling Rebates (`WaterSense`, Turf Replacement):** Water utility bill showing active service account, pre-removal/post-install photos (mandatory for most turf-replacement programs!), dated receipt with WaterSense/eligible model SKU, contractor invoice (if required).
- **EPA / USBR / USFS / NFWF Grants (`Brownfields`, `SWIFR`, `P2`, `WaterSMART`):** Active `SAM.gov` UEI & `Grants.gov` Workspace, Phase I/II ESA (for Brownfields cleanup), local match resolution, project narrative & environmental-outcome metrics (`SF-424`).
- **Clean-Tech Tax Credits (`§45Y`, `§48E`, `§45V`, `§45Z`, `§45Q`):** Construction-start/placed-in-service evidence, GREET lifecycle emissions calculation (for `45V`/`45Z`), third-party verification, Prohibited Foreign Entity (`PFE`) supply-chain compliance certification.

---

## 4. Where & How to Display It

### A. Category 14 Hub & Listing Cards
- **Location:** `/categories/environment-and-sustainability` and Category 14 results in `/explore`.
- **Card Anatomy:**
  1. **Top Badge Row:** `EntityType` + `SourceClassification` + Domain Pill (`Water Rebate`, `Recycling`, `EPA Grant`, `Conservation`, `Clean Tech Tax Credit`) + `Status` (`Open`, `Forecasted`, `Ongoing`, `Closed`).
  2. **Header:** Programme / Rebate Name + Authority (`EPA`, `USBR`, `USFWS`, `USFS`, `NFWF`, `Municipal Water Utility`) + Geography Level.
  3. **Sustainability Snapshot Strip:** Benefit summary (e.g., *"Up to \$2/sq ft turf removal"*, *"\$50k–\$2M Brownfields Cleanup"*), Eligible Applicant tags (`Homeowners/Renters`, `Cities/Water Districts`, `Nonprofits`, `Clean-Tech Businesses`), and `Match Required` / `PFE Compliance` flags.
  4. **Footer:** `Last Verified: YYYY-MM-DD` + Actions (`Save`, `Compare`, `Track`, `Official Portal ↗`).

### B. Category 14 Filter Controls
1. **Location Cascade:** Country (`US`) → State (`All 50 + DC`) → County / City / Water Utility.
2. **Subsection Chips:** `Environmental Grants (EPA)`, `Renewable & Climate`, `Conservation (Wildlife/Forests)`, `Water & Recycling Rebates`, `Clean Tech & Green Business`.
3. **Applicant Role Filter:** `Household / Property Owner`, `Green Business / Clean-Tech`, `Nonprofit / Watershed Group`, `City / County / Water District`, `Tribal Government`.
4. **Status Filter:** `Hide Closed / Repealed` (on by default—excludes terminated GGRF/CCG records from active search).

### C. Opportunity / Programme Detail Page (`/opportunities/[slug]`)
1. **Hero & Statutory Status Banner:** Clearly displays `Open` / `Ongoing` / `Closed` status (with clear legislative context if a user visits historical GGRF/CCG or OBBBA-modified tax credits), `Last Verified` date, and **"Apply on Official Portal ↗"** CTA.
2. **Rebate / Match / Compliance Matrix:** Itemizes per-unit water rebates (`$/sq ft` turf, `$/toilet`), federal cost-share percentages, or OBBBA construction/PFE deadlines.
3. **Local Water Utility & Open-Data Panel:** Surfaces local municipal water rebates (`WaterSense` / Socrata) and active water systems (`EPA Envirofacts`).
4. **Interactive Required-Documents Checklist & Cross-Links:** Interactive checkable docs + cross-links to **Cat. 05** (home solar/heat pumps), **Cat. 06** (EV/clean buses), and **Cat. 13.4** (`NRCS` farm conservation).
