# Spec 03: Disability (`ABLE <46`, SGA) & Veterans (`VA Rating` / `GI Bill GIDS`)

> **Verified Official Sources:**
> - **SSA Substantial Gainful Activity (SGA) & Trial Work Period:** `https://www.ssa.gov/oact/cola/sga.html`
> - **ABLE Age Adjustment Act (Eff. Jan 1, 2026):** Age-of-onset threshold expanded from `<26` to `<46`
> - **VA GI Bill Comparison Tool API (GIDS v1):** `https://www.va.gov/gids/v1/institutions`

---

## 1. Inputs (`GET /api/cat-16/gids-screener`)
- `state` (`2`-letter US state or `DC`)
- `track` (`veteran`, `civilian_disability`, `caregiver_survivor`)
- `vaRatingPct` (`0`, `10`–`100`)
- `disabilityOnsetAge` (`0`–`100`)
- `monthlyEarningsUsd` (`0`+)
- `isBlind` (`boolean`, default `false`) — switches SGA cap cleanly between Non-Blind and Statutory Blind rules
- `schoolQuery` (optional institution filter for live VA GIDS lookup)

---

## 2. Exact Statutory Thresholds

### A. SSA Disability Work & Income Thresholds (`2026` vs. `2027`)
| Metric | `2026` Limit | `2027` Limit | Status Note |
|---|---|---|---|
| **Non-Blind Monthly SGA** | `$1,690/mo` | `$1,770/mo` | Gross countable earnings limit for SSDI/SSI |
| **Statutory Blind Monthly SGA** | `$2,830/mo` | `$2,950/mo` | Statutory blind earnings limit (`isBlind === true`) |
| **Trial Work Period (TWP) Month Trigger** | `$1,210/mo` | `$1,270/mo` | Any month at/above TWP counts toward 9-month TWP |
| **SSI Federal Benefit Rate (Single / Couple)** | `$994 / $1,491` | `$1,029 / $1,544` | Baseline monthly federal payment (`+3.6%` 2027 COLA) |

### B. §529A ABLE Account Eligibility (`Eff. Jan 1, 2026`)
- **Eligible** if `disabilityOnsetAge < 46` (expanded from `<26` under the ABLE Age Adjustment Act effective `2026-01-01`).
- Key rules surfaced: `$20,000/yr` standard contribution limit and `$100,000` SSI resource disregard.

### C. VA Disability Rating Unlock Matrix
- **`10%+`:** Chapter 31 VR&E employment/training eligibility, `$0` VA Home Loan funding fee waiver.
- **`50%+`:** VHA Priority Group 1 (`$0` copays for most care), `$6,800` HISA home improvement grant.
- **`70%+`:** PCAFC Comprehensive Family Caregiver monthly stipend eligibility.
- **`100% P&T`:** Dependents' CHAMPVA health coverage + Chapter 35 DEA education benefits + State 100% P&T Homestead Property Tax Exemption (pulled directly from `STATE_VET_DISABILITY_PORTALS`).
- **All Veterans:** Highlight FY27 `$133,042` SAH grant, active **VET TEC 2.0** (through Sept 30, 2027, 4,000/FY cap), and free accredited CVSO/VSO advocacy.
