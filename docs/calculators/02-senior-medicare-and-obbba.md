# Spec 02: Senior Benefits, Medicare Part B / IRMAA & OBBBA `$6,000` Estimator

> **Verified Official Sources:**
> - **SSA 2026 & 2027 COLA / SSI Federal Benefit Rates:** `https://www.ssa.gov/oact/cola/SSI.html`
> - **CMS 2026 & 2027 Medicare Parts A & B Premiums, Deductibles & IRMAA:** `https://www.cms.gov/` / `https://www.medicare.gov/`
> - **IRS OBBBA Schedule 1-A Senior Bonus Deduction (2025–2028):** `https://www.irs.gov/`

---

## 1. Inputs (`GET /api/cat-15/quick-check`)
- `state` (`2`-letter US state or `DC`)
- `taxYear` (`2026` or `2027`, default `2026`)
- `age` (`18`–`110`)
- `householdSize` (`1`–`12`)
- `annualMagiUsd` (`0`+)
- `filingStatus` (`single`, `hoh`, `mfj`, `mfs`)
- `housingStatus` (`homeowner`, `renter`)

---

## 2. Exact Statutory Numbers Verified

### A. SSA COLA & SSI Federal Benefit Rate (Monthly Maximums)
| Year | Social Security COLA | SSI Individual | SSI Eligible Couple | SSI Essential Person |
|---|---|---|---|---|
| **2026** | `2.8%` | `$994/mo` | `$1,491/mo` | `$498/mo` |
| **2027** | `3.6%` | `$1,029/mo` | `$1,544/mo` | `$516/mo` |

### B. Medicare Parts A & B Standard Figures
| Year | Part B Standard Monthly Premium | Part B Annual Deductible | Part A Hospital Deductible |
|---|---|---|---|
| **2026** | `$202.90/mo` | `$283.00` | `$1,736` |
| **2027** | `$209.40/mo` | `$292.00` | `$1,776` |

### C. Medicare Part B IRMAA Brackets *(Based on MAGI)*

#### Tax / Benefit Year **2026**
| Single / HoH MAGI | Married Filing Jointly (MFJ) MAGI | Married Filing Separately (MFS) MAGI | Total Monthly Part B Premium |
|---|---|---|---|
| `<= $109,000` | `<= $218,000` | `<= $109,000` | **`$202.90`** *(Standard)* |
| `> $109,000 – $137,000` | `> $218,000 – $274,000` | *N/A* | **`$284.10`** |
| `> $137,000 – $171,000` | `> $274,000 – $342,000` | *N/A* | **`$405.80`** |
| `> $171,000 – $205,000` | `> $342,000 – $410,000` | *N/A* | **`$527.50`** |
| `> $205,000 – < $500,000` | `> $410,000 – < $750,000` | `> $109,000 – < $391,000` | **`$649.20`** |
| `>= $500,000` | `>= $750,000` | `>= $391,000` | **`$689.90`** |

#### Tax / Benefit Year **2027**
| Single / HoH MAGI | Married Filing Jointly (MFJ) MAGI | Married Filing Separately (MFS) MAGI | Total Monthly Part B Premium |
|---|---|---|---|
| `<= $112,000` | `<= $224,000` | `<= $112,000` | **`$209.40`** *(Standard)* |
| `> $112,000 – $141,000` | `> $224,000 – $282,000` | *N/A* | **`$293.10`** |
| `> $141,000 – $177,000` | `> $282,000 – $354,000` | *N/A* | **`$418.80`** |
| `> $177,000 – $212,000` | `> $354,000 – $424,000` | *N/A* | **`$544.40`** |
| `> $212,000 – < $500,000` | `> $424,000 – < $750,000` | `> $112,000 – < $403,000` | **`$670.10`** |
| `>= $500,000` | `>= $750,000` | `>= $403,000` | **`$711.80`** |

*(Note: Highlight clearly in UI that IRMAA uses 2-year lookback MAGI—2024 return for 2026, 2025 return for 2027—and Medicare Savings Programs `QMB 100%`, `SLMB 120%`, `QI 135% FPL` pay Part B premiums for lower-income seniors.)*

### D. OBBBA Schedule 1-A Senior Bonus Deduction (`2025–2028`)
- **Eligibility:** Age `65+` by Dec 31; **`mfs` excluded**.
- **Base Maximum:** `$6,000` (`single` / `hoh`) or `$12,000` (`mfj` assuming both spouses 65+; clarify `$6,000` if only 1 spouse 65+).
- **Phaseout:** `6%` reduction of excess MAGI above `$75,000` (`single`/`hoh`) or `$150,000` (`mfj`). Completely phased out at `$175,000` (single) / `$350,000` (MFJ `$12k`).
- **Senior Nutrition & Workforce FPL Checks:**
  - `SCSEP` (`>= 55`): `<= 125%` 2026 FPL
  - `CSFP` (`>= 60`): `<= 130%` 2026 FPL
  - `SFMNP` (`>= 60`): `<= 185%` 2026 FPL
  - `MSP Part B Relief Checks`: `QMB <= 100% FPL`, `SLMB <= 120% FPL`, `QI <= 135% FPL` *(subject to state asset rules)*.
