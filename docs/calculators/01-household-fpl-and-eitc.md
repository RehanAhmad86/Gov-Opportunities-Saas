# Spec 01: 2026 Household FPL & 2026 IRS EITC Calculators

> **Verified Official Sources:**
> - **HHS ASPE 2026 Federal Poverty Guidelines** (eff. Jan 13, 2026, CPI-U `+2.63%`): `https://aspe.hhs.gov/topics/poverty-economic-mobility/poverty-guidelines`
> - **USDA FNS SNAP Eligibility Standards** (`130%` Gross / `200%` BBCE): `https://www.fns.usda.gov/snap/recipient/eligibility`
> - **IRS Revenue Procedure 2025-32 (Tax Year 2026 EITC):** `https://www.irs.gov/credits-deductions/individuals/earned-income-tax-credit-eitc`

---

## Part A: 2026 Household Federal Poverty Level (FPL) Calculator (`/api/cat-01/fpl`)

### 1. Official 2026 Base Thresholds (100% FPL Annual USD)
Stored live in MongoDB Atlas `fpl_guidelines` (`year: 2026`) and verified against HHS 2026 Federal Register Notice:

| Household Size | 48 States & DC | Alaska (`ak`) | Hawaii (`hi`) |
|---|---|---|---|
| `1` | `$15,960` | `$19,950` | `$18,360` |
| `2` | `$21,640` | `$27,050` | `$24,890` |
| `3` | `$27,320` | `$34,150` | `$31,420` |
| `4` | `$33,000` | `$41,250` | `$37,950` |
| `5` | `$38,680` | `$48,350` | `$44,480` |
| `6` | `$44,360` | `$55,450` | `$51,010` |
| `7` | `$50,040` | `$62,550` | `$57,540` |
| `8` | `$55,720` | `$69,650` | `$64,070` |
| `+1 additional person` | `+$5,680` | `+$7,100` | `+$6,530` |

### 2. Program Benchmarks to Output (`percentOfFpl` vs Statutory Thresholds)
| Benchmark | `% of FPL` | Statutory Authority Note |
|---|---|---|
| Baseline Federal Poverty Level | `100%` | HHS ASPE 2026 Baseline (also Medicare **QMB** income reference) |
| **SNAP Gross Income Standard** | `130%` | Federal SNAP gross monthly/annual limit before deductions |
| **FCC Lifeline & Medicare QI** | `135%` | USAC Lifeline phone/broadband (`$9.25/mo` · `$34.25` Tribal) & Medicare **QI** Part B relief |
| **ACA Adult Medicaid Expansion** | `138%` | `133% + 5% MAGI disregard` in Medicaid expansion states |
| **LIHEAP / Energy Crisis Floor** | `150%` | Federal LIHEAP minimum floor (many states also allow up to `60% SMI`) |
| **WIC & Reduced School Meals** | `185%` | USDA WIC (pregnant/postpartum, infants, children `<5`) |
| **SNAP Broad-Based Categorical (BBCE)** | `200%` | Upper BBCE ceiling used by participating states |

---

## Part B: 2026 IRS Earned Income Tax Credit (EITC) Estimator (`GET /api/calculators/eitc`)

### 1. Official Tax Year 2026 Parameters (IRS Rev. Proc. 2025-32)
| Qualifying Children | Max Credit (`2026`) | Earned Income Amount (Plateau Start) | Phaseout Start (Single / HoH / QSS) | Completed Phaseout `$0` (Single / HoH / QSS) | Phaseout Start (MFJ) | Completed Phaseout `$0` (MFJ) |
|---|---|---|---|---|---|---|
| `0` | `$664` | `$8,680` | `$10,860` | `$19,540` | `$18,140` | `$26,820` |
| `1` | `$4,427` | `$13,020` | `$23,890` | `$51,593` | `$31,160` | `$58,863` |
| `2` | `$7,316` | `$18,290` | `$23,890` | `$58,629` | `$31,160` | `$65,899` |
| `3+` | `$8,231` | `$18,290` | `$23,890` | `$62,974` | `$31,160` | `$70,244` |

- **2026 Disqualifying Investment Income Cap:** **`$12,200`**. If `investmentIncomeUsd > 12200`, estimated EITC = `$0` (`Disqualified: Investment Income Exceeds $12,200`).
- **Filing Status Gate:** Married Filing Separately (`mfs`) is generally excluded unless meeting IRC separated-spouse rules (show clear warning when `mfs` is selected).
- **No-Child Age Rule Notice:** Childless filers must generally be ages `25–64` at year-end with US residency > 6 months.

### 2. Computation Formula (Inputs: `filingStatus`, `qualifyingChildren (0..3)`, `earnedIncomeUsd`, `agiUsd`, `investmentIncomeUsd`)
1. `incomeForPhaseout = Math.max(earnedIncomeUsd, agiUsd)`
2. **Investment check:** if `investmentIncomeUsd > 12200` -> return `0` (`disqualifiedReason: "investment_cap"`).
3. **Zero Earned Income check:** if `earnedIncomeUsd <= 0` -> return `0`.
4. **Completed Phaseout check:** if `incomeForPhaseout >= completedPhaseoutUsd` -> return `0` (`above_income_cap`).
5. **Phase-In Credit:** `phaseInCredit = Math.min(maxCredit, Math.round(earnedIncomeUsd * (maxCredit / earnedIncomeAmount)))`
6. **Phase-Out Cap:**
   - If `incomeForPhaseout <= phaseoutStartUsd` -> `phaseOutCredit = maxCredit`
   - Else -> `phaseOutFraction = (completedPhaseoutUsd - incomeForPhaseout) / (completedPhaseoutUsd - phaseoutStartUsd)`, `phaseOutCredit = Math.max(0, Math.round(maxCredit * phaseOutFraction))`
7. **`estimatedEitcUsd = Math.min(phaseInCredit, phaseOutCredit)`**
8. Return exact phase (`Phase-In`, `Max Plateau`, `Phase-Out`, `Phased Out ($0)`, `Disqualified`), exact IRS limits table for their row, and reminder of **IRS VITA Free Tax Prep** + **State EITC** match in Category 01.
