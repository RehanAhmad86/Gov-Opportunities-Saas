# Spec 05: County FEMA Disaster (`IHP`), CPSC Recalls, State OEM & UI Snapshot

> **Verified Official Sources:**
> - **OpenFEMA API v2 (`DisasterDeclarationsSummaries`):** `https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries`
> - **CPSC SaferProducts Recall REST API:** `https://www.saferproducts.gov/RestWebServices/Recall`
> - **BLS Public Data API (`api.bls.gov/publicAPI/v2/timeseries/data/`):** State unemployment snapshots (`/api/cat-12/bls-rates`)
> - **NAUPA / Official State Unclaimed Property & State OEM Directories:** 51 state portals (`STATE_COMMUNITY_PORTALS`)

---

## 1. County FEMA IHP & CPSC Recall Lookup (`/api/cat-17/disaster-recall-lookup`)
- **Inputs:** `state` (`AL`..`WY`, `DC`), optional `county`, optional `recallProduct` (default `"smoke"`)
- **Live OpenFEMA Output:**
  - Filters real declarations for `state` (and optional county substring)
  - Distinguishes **Individual Assistance (`IA`)** vs **Public Assistance (`PA`)** declarations
  - Computes exact statutory FEMA **IHP maximums**:
    - Declarations before Oct 1, 2026 (FY 2026): **`$44,800` Housing + `$44,800` ONA**
    - Declarations on/after Oct 1, 2026 (FY 2027): **`$46,400` Housing + `$46,400` ONA**
- **State OEM + Free NAUPA Money Portal + 211 / Library Passes:** Returns exact verified state emergency agency phone/URL and direct state treasury unclaimed-property URL (`$0` free claim).
- **Live CPSC SaferProducts Output:** Latest recall alerts matching `recallProduct` with official remedy links.

## 2. State Unemployment Insurance Rate Snapshot (`/api/cat-12/bls-rates`)
- Queries live BLS LAUS state unemployment time series and pairs it with Category 12 State Unemployment portals (`state` UI max weekly benefit notes & waiting-week data).
