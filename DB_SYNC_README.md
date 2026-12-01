# FindGovAid — Database Update & Sync Guide (Categories 01–17)

Give this file to any developer or AI agent whenever you want to refresh MongoDB Atlas with fresh, up-to-date public benefits, grants, disasters, providers, and policy alerts across all **17 categories**.

---

## Rules Before Running Anything

1. **Do NOT manually scrape paid sites or bypass protections:** All 17 category pipelines use official free `$0` government/public APIs (Grants.gov, SAM.gov, USAspending, Federal Register, OpenFEMA, Data.gov, HUD/NREL/VA GIDS/College Scorecard/Socrata).
2. **Safe to re-run anytime (Idempotent):** Every connector hashes upstream payloads in `raw_ingestions` (SHA-256) and upserts by `canonicalKey`. Unchanged rows are skipped; new or changed rows are inserted/updated without creating duplicates or breaking existing URL `slug`s.
3. **Never leak secrets:** Read `.env.local` only inside scripts; never print `MONGODB_URI`, API keys, or `INGESTION_ADMIN_SECRET` into logs or chat.
4. **Preserve category isolation:** Each category owns its `primaryCategory` (`"01"` through `"17"`). Never reassign existing records across categories.

---

## 1. Required Environment Variables (`.env.local`)

Make sure `.env.local` in the project root defines:
- `MONGODB_URI` — MongoDB Atlas connection string
- `MONGODB_DB_NAME` — Target database name (e.g., `gov_opportunities_saas`)
- `DATA_GOV_API_KEY` — Free Data.gov / NREL / Scorecard / GSA key (used by relevant connectors)
- `SAM_GOV_API_KEY` — Free SAM.gov public API key (used by `sam_csv_*` / SAM connectors)
- `INGESTION_ADMIN_SECRET` — Required only if triggering syncs via HTTP `POST /api/ingestion/cat-*`

---

## 2. How to Refresh the Database (CLI)

Every category has its own CLI command registered in `package.json`: `sync:cat01` through `sync:cat17`.

### Optional Flags Supported by Every Sync Script
- `-- --dry-run` — Fetch and validate everything without writing to MongoDB
- `-- --batch=1` (or `2`, `3`, `4`) — Run a specific connector batch only
- `-- --source=<sourceKey>` — Run a single connector (e.g., `--source=openfema_disasters_cat17`)

### Refresh a Single Category
```powershell
# Preview first (no DB writes)
npm run sync:cat17 -- --dry-run

# Persist updates to MongoDB Atlas
npm run sync:cat17
```

### Refresh All 17 Categories (`01`–`17`)

**Windows PowerShell:**
```powershell
1..17 | ForEach-Object {
  $n = "{0:D2}" -f $_
  Write-Host "=== Syncing Category $n ==="
  npm run "sync:cat$n"
  if ($LASTEXITCODE -ne 0) { throw "Category $n sync failed" }
}
```

**macOS / Linux Bash:**
```bash
for n in $(seq -w 1 17); do
  echo "=== Syncing Category $n ==="
  npm run "sync:cat$n"
done
```

### Alternative: Remote Trigger via HTTP API
Every category exposes an authenticated admin endpoint `/api/ingestion/cat-01` through `/api/ingestion/cat-17`:
```bash
curl -X POST "https://YOUR_DOMAIN/api/ingestion/cat-17" \
  -H "Authorization: Bearer $INGESTION_ADMIN_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"dryRun":false}'
```
*(You can also pass `"batch": 1` through `4` or `"source": "..."` inside the JSON body to keep individual HTTP requests short.)*

---

## 3. Recommended Update Schedule

| Frequency | What to Sync / Check |
|---|---|
| **Daily** | Live federal grants (`Grants.gov`), `OpenFEMA` disasters, `Federal Register` notices, `USAspending` |
| **Weekly** | All 17 categories (`sync:cat01`–`sync:cat17`) including state directories, Socrata 311, libraries & providers |
| **Annually (Jan & Oct)** | Review hardcoded statutory caps in `curated_*` and `src/config/` files (FPL poverty guidelines, Social Security COLA, Medicare Part B/IRMAA, SSDI SGA limits, ABLE caps, FEMA IHP fiscal-year maximums) |

---

## 4. Mandatory Agent Verification Checklist After Syncing

After running a sync, the agent MUST verify both MongoDB Atlas health and API isolation before reporting completion:

1. **Check category counts & zero quarantined records in Atlas:**
```powershell
$code = @'
import fs from "node:fs";
import { MongoClient } from "mongodb";
for (const line of fs.readFileSync(".env.local", "utf8").split(/\r?\n/)) {
  const i = line.indexOf("=");
  if (i > 0 && !line.trimStart().startsWith("#") && !process.env[line.slice(0, i).trim()]) {
    process.env[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^(["'])(.*)\1$/, "$2");
  }
}
const c = new MongoClient(process.env.MONGODB_URI);
await c.connect();
const db = c.db(process.env.MONGODB_DB_NAME);
const byCat = await db.collection("opportunities").aggregate([
  { $group: { _id: "$primaryCategory", count: { $sum: 1 } } },
  { $sort: { _id: 1 } }
]).toArray();
const providers = await db.collection("service_providers").countDocuments({});
const alerts = await db.collection("policy_change_alerts").countDocuments({});
const quarantined = await db.collection("quarantined_records").countDocuments({});
const expiredOpen = await db.collection("opportunities").countDocuments({
  status: "open",
  "dates.isOngoing": false,
  "dates.closeDate": { $lt: new Date() }
});
console.log(JSON.stringify({ byCat, providers, alerts, quarantined, expiredOpen }, null, 2));
await c.close();
'@
$code | node --input-type=module -
```

2. **Check `expiredOpen`:** If `expiredOpen > 0`, close expired non-ongoing listings whose `closeDate` has passed (only after verifying those programs are genuinely closed upstream).
3. **Note on Live UI:** All category pages read directly from MongoDB on request, so updated records appear immediately on page reload with no rebuild required unless code files changed.

---

## 5. Quick Category Reference

| Script | Topic | URL Route |
|---|---|---|
| `sync:cat01` | Financial Assistance | `/categories/financial-assistance` |
| `sync:cat02` | Housing & Shelter | `/categories/housing-assistance` |
| `sync:cat03` | Healthcare & Medical | `/categories/healthcare-and-medical-support` |
| `sync:cat04` | Childcare & Family | `/categories/childcare-and-family-support` |
| `sync:cat05` | Energy & Utilities | `/categories/energy-and-utility-assistance` |
| `sync:cat06` | EV & Transportation | `/categories/ev-and-transportation-incentives` |
| `sync:cat07` | Education & Scholarships | `/categories/education-and-scholarships` |
| `sync:cat08` | Training & Skills | `/categories/free-training-and-skill-dev` |
| `sync:cat09` | Legal Aid | `/categories/legal-assistance` |
| `sync:cat10` | Business Grants | `/categories/business-grants-and-funding` |
| `sync:cat11` | Nonprofit & NGOs | `/categories/nonprofit-and-ngo-funding` |
| `sync:cat12` | Employment & UI | `/categories/employment-and-unemployment` |
| `sync:cat13` | Agriculture & Rural | `/categories/agriculture-and-rural-dev` |
| `sync:cat14` | Environment & Climate | `/categories/environment-and-sustainability` |
| `sync:cat15` | Seniors & Retirement | `/categories/senior-citizens-and-retirement` |
| `sync:cat16` | Disability & Veterans | `/categories/disability-and-veterans-support` |
| `sync:cat17` | Disaster, 211 & Community | `/categories/other-government-community` |
