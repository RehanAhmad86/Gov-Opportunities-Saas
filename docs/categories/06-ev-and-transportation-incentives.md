# Category 06: EV & Transportation Incentives

> **Phase 1 Specification** | Slug: `ev-and-transportation-incentives` | Launch Market: **USA (Federal, State, County/City, Utility & Transit Agency)**  
> **Verification Date:** `2026-11-27` (all APIs, 2,706 AFDC law/incentive counts, `robots.txt` checks, and 2026 federal tax-credit sunsets below were verified live).  
> **Non-Negotiable Boundaries:** Discovery, verified eligibility/income/vehicle rules, document checklists, local utility/transit subsidy links, and direct links to official portals only. Zero consultancy/lead-routing, zero application submission on users' behalf, zero paid data providers.  
> **Critical 2026 Accuracy Rule:** Federal **IRS Sections 30D, 25E, and 45W** expired for vehicles acquired after **September 30, 2025**, and **IRS Section 30C** expired for refueling property placed in service after **June 30, 2026** (P.L. 119-21). Never publish expired federal tax credits as currently open.

---

## 1. Subsections & 3-Level Coverage (Federal, State, County/City)

Category 06 covers electric & clean vehicle rebates/tax credits, e-bike/mobility incentives, home & commercial EV charging infrastructure (`EVSE`), public transit & paratransit subsidies, and clean fleet/school-bus grants across **5 subsections** and all **3 US government levels** (plus electric utilities and regional transit authorities).

| Code | Subsection | Level 1 — Federal Coverage | Level 2 — State Coverage (All 50 States + DC) | Level 3 — County, City, Utility & Transit Coverage |
|---|---|---|---|---|
| `06.1` | **EV Tax Credits & State Rebates** | *(Closed Historical)* **IRS Sec. 30D** (New EV), **25E** (Used EV), **45W** (Commercial EV) — all expired after **Sept 30, 2025** (`closed`; historical binding-contract acquisition note only) | **State EV Rebates & Tax Credits** (e.g., CO EV Tax Credit, CA Clean Cars 4 All / CVAP, NJ Charge Up, MA MOR-EV, NY Drive Clean Rebate, OR Clean Vehicle Rebate, CT CHEAPR, VT Incentive Program), state sales-tax & registration exemptions | Regional Air Quality District EV replacement/scrap grants (e.g., BAAQMD, SCAQMD), municipal/utility used-EV & point-of-sale rebates |
| `06.2` | **Vehicle & Micromobility Incentives (E-Bikes & Clean Cars)** | *No active federal e-bike tax credit* (`E-BIKE Act` un-enacted) | **State E-Bike Voucher / Rebate Programmes** (e.g., WA **WE-Bike** `$300` general / `$1,200` income-qualified lottery; CO income-qualified & point-of-sale e-bike incentives; CA/CT/RI voucher rounds) | Municipal & utility e-bike voucher programs (e.g., Denver, Portland, Austin Energy), county vehicle-scrappage & clean-mobility grants |
| `06.3` | **Home Charger & Charging Infrastructure Support (`EVSE`)** | **DOT/FHWA NEVI Formula Program** (`National Electric Vehicle Infrastructure` highway corridors) & Charging & Fueling Infrastructure (`CFI`) discretionary grants; *(Closed Historical: **IRS Sec. 30C** refueling property credit expired after **June 30, 2026**)* | State EVSE residential & workplace/multifamily charger grants and make-ready infrastructure incentives | **Electric Utility Home Charger (`EVSE`) Rebates**, panel/make-ready rebates, off-peak / Time-of-Use (TOU) EV charging rate discounts, municipal public-charging grants |
| `06.4` | **Public Transportation Subsidies** | **FTA Section 5310** (`20.513` Enhanced Mobility of Seniors & Individuals with Disabilities); **FTA Urban/Rural Formula** (`20.507` / `20.509` funding reduced fares & ADA paratransit); **IRS Qualified Transportation Fringe** (`Commuter Pre-Tax Benefits`) | State senior free/reduced transit pass programs (e.g., PA Free Transit for Older Adults), state transit-equity & rural mobility grants | **Metropolitan & County Low-Income Transit Fare Discounts** (e.g., **Fair Fares NYC** 50% discount expanding to `200% FPL` eff. Nov 30, 2026; **Bay Area Clipper START** 50% discount `≤200% FPL`; LA Metro LIFE, Seattle ORCA LIFT), student U-Pass, ADA paratransit & senior/disability half-fare cards |
| `06.5` | **Clean Vehicle & Fleet Incentives** | **EPA Clean School Bus Program** (`66.044` — electric/propane/CNG school buses & chargers); **EPA Clean Heavy-Duty Vehicles (`CHDV`)**; **FTA Low or No Emission (`Low-No`, `20.526`)** transit buses; **EPA DERA** (`Diesel Emissions Reduction Act`) | State clean truck/bus/tractor voucher pools (e.g., CA HVIP, NY TVIP, NJ ZIP) & VW Mitigation Trust clean-fleet grants | Local air-district & port drayage clean-fleet grants, municipal/school-district fleet electrification awards |

### Three-Entity Data Integrity Mapping (Category 06)
1. **`Programme`:** Ongoing schemes (e.g., *State EV/E-Bike Rebates*, *Utility Home Charger & TOU Rate Discounts*, *Regional Low-Income Transit Fare Discounts [Fair Fares, Clipper START]*, *FTA Section 5310 Mobility*, *State Senior/Disability Reduced Transit*, *Closed Historical: IRS 30D/25E/45W/30C*).
2. **`Opportunity`:** Time-bound funding & lottery rounds (e.g., *EPA Clean School Bus / CHDV Grant or Rebate Rounds*, *FTA Low-No NOFO*, *State E-Bike Lottery/Voucher Windows*, *State/Air-District EV Rebate Replenishment Cycles*, *Grants.gov DOE/DOT/EPA calls*).
3. **`Service Provider`:** Local administering utilities, transit agencies, and air districts (e.g., *Electric Utility offering EVSE Rebate* matched via NLR Utility Rates API, *Regional Transit Agency* issuing low-income/senior/ADA fare cards, *Public EV Charging Stations* from NLR Stations API as reference infrastructure).

### Cross-Category Deduplication Rules
- **DSIRE vs. AFDC (Cat. 06 vs. Cat. 05):** Solar, HVAC, insulation, and utility bill relief live in **Category 05**; vehicles, EV chargers (`EVSE`), and transportation fuel/fleet incentives live in **Category 06**, deduplicated by canonical program ID/URL when both DSIRE and AFDC list a utility EV charger rebate.
- **Senior / Disability Transit (Cat. 06 vs. Cat. 15 & 16):** Transit passes & Section 5310 mobility live primarily in **Category 06 (`06.4`)** and are cross-linked from **Category 15** (Seniors) and **Category 16** (Disability & Veterans) without creating duplicate listings.
- **Small Business / Rural Farm Fleet & Biofuel (Cat. 06 vs. Cat. 10 & 13):** Commercial/agricultural vehicles are cross-linked cleanly between Cat. 06 (`06.5`) and Cat. 10 / 13.

---

## 2. Exact Free (\$0) Data Sources (Verified Live)

All sources below cost **\$0** for data acquisition. Live DNS, HTTP, and `robots.txt` checks from `2026-11-27` are documented below.

### A. Verified Public Federal APIs & Bulk Feeds (Primary Ingestion)

| Source Name | Live-Verified Endpoint / URL | Auth & Cost | Data Provided for Cat. 06 | Live Check & Policy Notes |
|---|---|---|---|---|
| **NLR (formerly NREL) AFDC Transportation Laws & Incentives API v1** | `GET https://developer.nlr.gov/api/transportation-incentives-laws/v1.json?api_key={key}` (+ `/{id}.json`, `/category-list.json`, `/pocs.json`) | Free `api.data.gov` key (`DEMO_KEY` for light testing) | **2,706 active federal & state laws, rebates, tax credits, utility incentives, & exemptions** with `state`, `types` (`STATEINC`, `FEDINC`, `UTILITY`), `categories` (`tech`, `user`, `incentive`), and `agency` | **HTTP 200 live-verified** (`metadata.total: 2706`). Use `developer.nlr.gov` (legacy `developer.nrel.gov` failed DNS in Cat. 05 test). |
| **NLR Alternative Fuel Stations API v1** | `GET https://developer.nlr.gov/api/alt-fuel-stations/v1.json?api_key={key}&fuel_type=ELEC` (+ `/nearest.json`) | Free `api.data.gov` key | **91,880 EV charging stations (`302,300` EVSE ports)** with network, connector, and access status | **HTTP 200 live-verified** (supporting charging infrastructure context). |
| **NLR Utility Rates API v3** | `GET https://developer.nlr.gov/api/utility_rates/v3.json?api_key={key}&lat={lat}&lon={lon}` | Free `api.data.gov` key | Resolves user location to exact local electric utility (`utility_name`, `company_id`) for utility EVSE & TOU rebate matching | **HTTP 200 live-verified** (shared with Cat. 05). |
| **FuelEconomy.gov Web Services API** | `GET https://www.fueleconomy.gov/ws/rest/fuelprices` & `/vehicle/{id}` (`https://www.fueleconomy.gov/feg/ws/index.shtml`) | None (`$0`) | Official DOE/EPA vehicle attributes, EV/PHEV classifications, and average electricity/fuel prices (XML) | **HTTP 200 live-verified** (`fuelprices` XML). *(Note: `fueleconomy.gov/robots.txt` closed connection in test—use the documented `/ws/rest/*` API only.)* |
| **AFDC Laws Portal (`afdc.energy.gov`)** | `https://afdc.energy.gov/laws` | None (`$0`) | Human-readable state/utility EV, charger, and fleet incentive summaries | **HTTP 200 live-verified**. `robots.txt` (`200`). Prefer the structured NLR JSON API above. |
| **EPA Clean Transportation Portals** | `https://www.epa.gov/cleanschoolbus` (`66.044`) & `https://www.epa.gov/clean-heavy-duty-vehicles-program` | None (`$0`) | Clean School Bus rebates/grants & Clean Heavy-Duty Vehicles (CHDV) funding windows | **Both HTTP 200 live-verified**. |
| **DOT / FHWA NEVI & National Transit Database** | `https://www.fhwa.dot.gov/environment/nevi/` (`200`), `https://www.transit.dot.gov/` (`5310` `20.513`, `Low-No` `20.526`), `https://api.gsa.gov/technology/datagov/v4/search?q=National+Transit+Database+agencies` (`200`) | None / Free key (`$0`) | State NEVI charging plans & transit agency datasets | `fhwa.dot.gov/environment/nevi/` & Data.gov v4 **HTTP 200 live-verified**. *(Note: `transit.dot.gov/.../section-5310` returned `403` to bare script UA—ingest transit agency lists via Data.gov v4 / DOT open data and link directly to `transit.dot.gov`.)* |
| **SAM.gov, Grants.gov, Data.gov v4, Federal Register v1** | SAM.gov ALN API/Extracts (`66.044`, `20.513`, `20.526`, `20.507`, `20.509`); Grants.gov `search2`/`fetchOpportunity` | None / Free key (`$0`) | Active federal clean fleet, transit, & charging infrastructure grants | Live-verified in Cat. 01; **no scraping SAM.gov**. |

### B. State, Municipal, Utility & Transit Authority Free Sources (50-State + Local)
1. **State & Utility EV / EVSE Incentives:** Sourced programmatically from **NLR AFDC Transportation Laws & Incentives API v1** (filtered by `state`, `EV`, `EVSE`, `UTILITY`, `STATEINC`) + **DSIRE** (`dsireusa.org`, cross-deduplicated with Cat. 05).
2. **Public Transit Low-Income / Senior / Disability Subsidies:** Socrata Discovery API (`api.us.socrata.com/api/catalog/v1`) + Data.gov v4 National Transit Database agency registry + curated municipal/regional transit authority portals (`NYC Fair Fares`, `Clipper START`, `LA Metro LIFE`, `ORCA LIFT`, `SEPTA`, `CTA`, `MBTA`, `WMATA`, etc.).
3. **State & Local E-Bike & Scrap-and-Replace Vouchers:** Official state energy/DOT/air-quality portals (e.g., `wa.gov`, `colorado.gov`, state Clean Air Agencies) tracked with explicit lottery/window status (`open`, `upcoming`, `closed`, `waitlist_closed`).

---

## 3. What Data to Display (Standard + Category 06 Fields)

### Standard Fields + Category 06 `categorySpecificData` Contract

```ts
export interface EvTransportationSpecificData {
  subsection:
    | 'ev_tax_credits_state_rebates'
    | 'vehicle_micromobility_incentives'
    | 'home_charger_charging_infrastructure'
    | 'public_transportation_subsidies'
    | 'clean_vehicle_fleet_incentives';
  incentiveFormat:
    | 'point_of_sale_rebate'
    | 'post_purchase_rebate'
    | 'voucher_or_lottery'
    | 'state_tax_credit'
    | 'utility_evse_rebate'
    | 'tou_charging_rate_discount'
    | 'transit_fare_discount'
    | 'fleet_grant_or_rebate'
    | 'registration_or_hov_exemption';
  assistanceListingNumber?: string; // e.g. "66.044" (Clean School Bus), "20.526" (Low-No), "20.513" (5310)
  afdcLawId?: number;               // Canonical ID from NLR AFDC Laws API (for deduplication & sync)
  eligibleVehiclesOrModes?: Array<
    | 'new_bev'
    | 'used_bev'
    | 'phev'
    | 'fcev_hydrogen'
    | 'e_bike_or_cargo_ebike'
    | 'home_level2_evse'
    | 'commercial_dcfc_evse'
    | 'school_bus_or_transit_bus'
    | 'medium_heavy_duty_fleet'
    | 'public_transit_bus_rail_paratransit'
  >;
  applicantCaps?: {
    incomeLimitDescription?: string; // e.g. "≤ 200% FPL" (Fair Fares / Clipper START), "≤ 80% AMI"
    msrpCapUsd?: number;
    maxRebateUsd?: number;
    fareDiscountPercent?: number;    // e.g. 50% fare discount
  };
  fleetOrInfrastructureTerms?: {
    requiresVehicleScrappage?: boolean;
    requiresUtilityEnrollment?: boolean;
    publicOrSchoolDistrictEligible?: boolean;
  };
  federalSunsetInfo?: {              // Required for expired 30D / 25E / 45W / 30C transparency
    isExpired: boolean;
    cutoffDate?: string;             // "2025-09-30" (30D/25E/45W), "2026-06-30" (30C)
    note?: string;
  };
  crossCategoryRef?: {
    category: string;                // e.g. "05" (Energy/Utility), "15" (Seniors), "16" (Disability)
    note: string;
  };
}
```

### Standard Required Documents Checklist Patterns (Category 06)
- **State EV / E-Bike Rebates & Scrap-and-Replace:** State driver's license/ID; vehicle purchase/lease agreement or dealer point-of-sale voucher reservation; recent tax return or SNAP/Medicaid/FPL/AMI income verification (for income-qualified tiers); existing vehicle title/registration (for scrappage programs).
- **Utility Home Charger (`EVSE`) & TOU Rate Rebates:** Active electric utility account number & bill; licensed electrician invoice/permit (if hardwired); Level 2 charger (`ENERGY STAR` / `UL` listed) receipt & serial/MAC ID; Wi-Fi smart-charger enrollment agreement (for managed charging).
- **Low-Income / Senior / Disability Public Transit Subsidies:** Government photo ID; proof of residency; income proof (`≤ 200% FPL`, SNAP/Medicaid/SSI award letter) OR age 65+ / Medicare card / ADA disability certification.
- **Clean School Bus / Heavy-Duty Fleet Grants:** Organization `SAM.gov UEI`, fleet VIN/title inventory, utility interconnection letter (for depot charging), scrappage commitment (if required).

---

## 4. Where & How to Display It

### A. Category 06 Hub & Listing Cards
- **Location:** `/categories/ev-and-transportation-incentives` and Category 06 results in `/explore`.
- **Card Anatomy:**
  1. **Top Badge Row:** `EntityType` + `SourceClassification` + `Incentive Format` pill (`Point-of-Sale Rebate`, `Utility EVSE Rebate`, `50% Transit Discount`, `Fleet Grant`, `E-Bike Voucher`) + `Status` (`Open`, `Ongoing`, `Lottery Window`, `Closed`).
  2. **Header:** Programme / Rebate / Transit Discount Name + Administering Agency / Utility / Transit Authority + Geography Level pill.
  3. **Value & Eligibility Strip:** Max dollar/percentage benefit (e.g., *"\$1,200 income-qualified e-bike voucher"*, *"50% single-ride fare discount"*), Eligible Modes (`Used EV`, `Home Level 2 Charger`, `Subway/Bus/Paratransit`), and Income/MSRP tag.
  4. **Footer:** `Last Verified: YYYY-MM-DD` + Actions (`Save`, `Compare`, `Track`, `Official Portal ↗`).

### B. Category 06 Filter Controls
1. **Location & Utility Matcher:** Country (`US`) → State (`All 50 + DC`) → County / City / **ZIP Code** (matches both local electric utility via NLR Utility Rates API and local transit agency programs).
2. **Subsection Chips:** `EV Rebates & Credits`, `E-Bikes & Micromobility`, `Home Chargers & EVSE`, `Public Transit Subsidies`, `Clean Fleet & School Buses`.
3. **Target Mode Filter:** `New EV`, `Used EV`, `E-Bike`, `Home Charger (Level 2)`, `Public Transit / Paratransit`, `School Bus / Commercial Fleet`.
4. **Applicant & Status Filter:** `Individual / Household`, `Income-Qualified Bonus`, `Senior / Disability Transit`, `Business / School / Municipal Fleet`, plus `Hide Closed / Expired` (on by default—hides expired `30D`, `25E`, `45W`, `30C`).

### C. Opportunity / Programme Detail Page (`/opportunities/[slug]`)
1. **Hero & Active-Status Notice:** Clear `Open` / `Ongoing` / `Lottery` / `Closed` badge (`30D`/`25E`/`45W`/`30C` clearly marked expired if accessed via historical link), `Last Verified` date, and **"Apply on Official Portal ↗"** CTA.
2. **Stacking & Savings Breakdown:** Shows whether a state rebate stacks with a local utility EVSE/used-EV rebate or point-of-sale dealer discount, plus MSRP/income caps.
3. **Nearby Utility & Charging / Transit Context:** Displays local utility EVSE programs (via NLR Utility Rates) and nearby EV public charging coverage context (via NLR Stations API) or transit fare card pickup points.
4. **Interactive Required-Documents Checklist & Cross-Links:** Interactive checkable docs + export + cross-links to **Cat. 05** (electrical panel/home energy rebates), **Cat. 15** (senior transit), and **Cat. 16** (disability/veteran mobility).
