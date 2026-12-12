# FindGovAid — Cross-Category Product Pages Specification (`/finder`, `/local-help`, `/alerts`, `/use-cases`)

> **Architecture Goal:** Move beyond single-category browsing by exposing unified, cross-database discovery tools querying all **17 categories (`"01"`–`"17"`)** simultaneously in MongoDB Atlas (`opportunities`, `service_providers`, `policy_change_alerts`, `aln_funding_history`), with zero mock data and zero consultancy workflows.

---

## 1. `/finder` — Cross-Category Aid & Grant Matcher (`GET /api/finder`)
- **Purpose:** Single personalized questionnaire matching across all `opportunities` (`primaryCategory: "01".."17"`).
- **Inputs:**
  - `state` (`AL`..`WY`, `DC`, or `""` nationwide)
  - `stateOnly` (`boolean`, exclude `"ALL"` nationwide entries if `true`)
  - `audience` (`""` | `individual` | `family` | `student` | `homeowner` | `business` | `nonprofit` | `senior` | `disability` | `veteran` | `farmer`)
  - `goal` (`all` | `cash_food` | `housing` | `health_care` | `education_jobs` | `business_ngo_ag` | `energy_ev` | `legal_disaster`) — maps to matching `primaryCategory` groups
  - `level` (`""` | `federal` | `state` | `county` | `city`)
  - `grantsOnly` (`boolean`, excludes `isLoanNotGrant: true` when `true`)
  - `govOnly` (`boolean`, restricts to `sourceClassification: "government"`)
  - `q` (keyword search across `title`, `summary`, `department`, `tags`)
  - `page`, `limit` (max `36`)
- **Ranking / Ordering:** Prioritizes exact state matches before national `"ALL"` entries when `state` is chosen, active `open` / `ongoing` status, and capped benefit amount / deadline proximity.

---

## 2. `/local-help` — 50-State Local Office & Emergency Provider Hub (`GET /api/local-help`)
- **Purpose:** Unified search across all `service_providers` records across Categories `01`–`17` (PHAs, Food Banks, 211 Hubs, Legal Aid Clinics, Area Agencies on Aging, State DVAs/CVSOs, State OEMs, SBDCs, Job Centers).
- **Filters:** `state`, `category` (`""` or `"01".."17"`), `sourceClassification` (`""` | `government` | `nonprofit_community`), `waitlistOpenOnly` (`boolean`, hides `waitlist_closed`/`closed`), `q` (name/city/county/ZIP), `page`, `limit`.
- **Transparency Rule:** Clearly displays `Nonprofit / Community Network` badge on `211`, Feeding America, and charity hubs vs. `Official Government` badge on state/county agencies, and explicitly shows `Waitlist Closed` when `status === "waitlist_closed"`.

---

## 3. `/alerts` — Deadlines Calendar, Federal Register Monitor & FY26 Funding (`GET /api/alerts/overview`)
- **Three Unified Views across Categories `01`–`17`:**
  1. **Upcoming Deadlines Feed:** Active non-closed opportunities with `dates.closeDate >= now` sorted soonest-first (highlighting closing within 14 / 30 days to prevent missed deadlines and renewal churn).
  2. **Federal Register Policy Notices:** Filterable across all `policy_change_alerts` by `primaryCategory`, `agencySlug`, and keyword `q`.
  3. **FY26 Federal Funding Totals (`ALNs`):** Aggregated `aln_funding_history` obligations across all categories + top funded federal ALNs.

---

## 4. `/use-cases` & `/use-cases/[role]` — 6 Real Cross-Category Life-Situation Playbooks
1. `families-and-households` (Categories `01, 02, 04, 05` + `/calculators?tool=fpl` & `eitc`)
2. `students-and-job-seekers` (Categories `07, 08, 12` + `/calculators?tool=education` & `disaster` BLS UI)
3. `seniors-and-retirees` (Categories `03, 09, 15` + `/calculators?tool=senior` IRMAA/OBBBA)
4. `veterans-and-disability` (Categories `02, 09, 16` + `/calculators?tool=disability` ABLE/SGA/GIDS)
5. `business-and-nonprofits` (Categories `10, 11, 13` — includes the verified **Track B Federal Compliance Checklist**: `SAM.gov` 12-char UEI 2–6 week lead time & annual renewal, `Login.gov` + `EBiz POC` assigning `Grants.gov` `AOR` role in 1–3 days, non-dilutive SBIR/NOFOs vs. repayable SBA loans, `<50` char clean filenames, submit 24–48h before Eastern Time cutoff)
6. `disaster-recovery` (Categories `02, 17` + `/calculators?tool=disaster` OpenFEMA IA & `211` / Feeding America safety net)
