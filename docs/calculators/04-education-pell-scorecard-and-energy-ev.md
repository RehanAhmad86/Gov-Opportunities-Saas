# Spec 04: College Cost & 2026–27 Pell Estimator + Energy / EV Lookup

> **Verified Official Sources:**
> - **U.S. Dept. of Education `GEN-26-01` (2026–2027 Federal Pell Grant Schedule):** `https://fsapartners.ed.gov/`
> - **College Scorecard API (`api.data.gov/ed/collegescorecard/v1/schools`)**
> - **NREL / NLR Utility Rates v3 & Alt-Fuel Stations v1 (`developer.nlr.gov`)**
> - **IRS OBBBA Clean Energy Credit Terminations:** `https://www.irs.gov/`

---

## Part A: 2026–2027 Federal Pell Grant Estimator & College Scorecard Lookup

### 1. Official 2026–2027 Pell Award Bounds (`GEN-26-01`, eff. July 1, 2026 – June 30, 2027)
- **Maximum Annual Pell Grant:** **`$7,395`**
- **Minimum Annual Pell Grant:** **`$740`** *(10% of max rounded to nearest `$5`)*
- **SAI / FPL Rule Reminder:**
  - Students whose parent/student Adjusted Gross Income is at or below **`175%` of 2026 FPL** (`225%` for single parents) generally qualify for **Maximum Pell (`$7,395`)** under FAFSA Simplification poverty-indexed rules (subject to official Student Aid Index / enrollment intensity calculation on `studentaid.gov`).
  - Students can enter `householdSize`, `state`, `familyAgiUsd`, and `isSingleParent` alongside `schoolName` / `state` to see **both** estimated Max-Pell FPL screening AND real College Scorecard Net Price & historical Pell recipient rates per college!

---

## Part B: ZIP Utility Rates, EV Chargers & Energy Credit Guardrails

### 1. Live ZIP Data (`/api/cat-05/utility-lookup` & `/api/cat-06/station-utility-lookup`)
- Resolves `zip` via `api.zippopotam.us/us/{zip}` -> `(state, city, lat, lon)`
- Queries `developer.nlr.gov/api/utility_rates/v3.json` for local utility company & average residential `$/kWh` rate
- Queries `developer.nlr.gov/api/alt-fuel-stations/v1/nearest.json` (`radius=25mi`, `fuel_type=ELEC`) for nearby public EV charging stations (DC Fast vs Level 2 counts)
- Matches active Category 05 (Energy) & Category 06 (EV) state programs from MongoDB Atlas.

### 2. Mandatory OBBBA Terminated Credit Guardrails (Verified on IRS.gov)
Every Energy / EV calculation MUST display these explicit statutory warnings:
- **IRS Section 25C (Home Efficiency Upgrades):** **TERMINATED** after `Dec 31, 2025` — NOT active for 2026 installations.
- **IRS Section 25D (Residential Solar / Battery / Geothermal):** **TERMINATED** after `Dec 31, 2025` — NOT active for 2026 installations.
- **IRS Section 30D (New Clean Vehicle Tax Credit):** **TERMINATED** after `Sept 30, 2025` — NOT active for 2026 acquisitions.
- Direct users instead to **active State Energy/HEAR/HOMES rebates, Weatherization (WAP), LIHEAP, and utility-level EV/charger rebates** in our database.
