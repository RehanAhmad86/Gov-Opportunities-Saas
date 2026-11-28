import { US_STATES_AND_DC } from "@/config/geography/us-states";
import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { sanitizeHtmlToText, smartTitleCase, toSlug } from "@/lib/validation/sanitize-html";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertServiceProvider } from "@/services/ingestion/lib/upsert-provider";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "cat03_providers";
const HRSA_BASE =
  "https://gisportal.hrsa.gov/server/rest/services/HealthCareFacilities/HealthCareFacilities/MapServer";

const VALID_STATE_CODES = new Set(US_STATES_AND_DC.map((s) => s.code));

function normalizeStateCode(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw.trim().toUpperCase();
  return VALID_STATE_CODES.has(cleaned) ? cleaned : null;
}

function normalizePhone(raw: unknown): string | undefined {
  if (typeof raw !== "string" && typeof raw !== "number") return undefined;
  const digits = String(raw).replace(/\D/g, "");
  const ten = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  if (ten.length !== 10) return undefined;
  return `${ten.slice(0, 3)}-${ten.slice(3, 6)}-${ten.slice(6)}`;
}

function normalizeSafeUrl(raw: unknown, fallback: string): string {
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
      try {
        new URL(trimmed);
        return trimmed;
      } catch {
        return fallback;
      }
    }
  }
  return fallback;
}

interface ArcFeature {
  attributes?: Record<string, unknown>;
}
interface ArcRes {
  features?: ArcFeature[];
}

interface FindTreatmentRow {
  _irow?: number;
  name1?: string;
  name2?: string;
  street1?: string;
  city?: string;
  state?: string;
  zip?: string;
  phone?: string;
  website?: string;
}
interface FindTreatmentRes {
  rows?: FindTreatmentRow[];
}

export async function syncCat03Providers(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let fetchedCount = 0;
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const upsertRow = async (
    externalId: string,
    payload: unknown,
    candidate: Record<string, unknown>
  ) => {
    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId,
      payload,
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });
    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      return;
    }
    const res = await upsertServiceProvider(candidate, dryRun);
    if (res.action === "quarantined") errors.push(...res.errors);
    else if (res.action === "inserted") insertedCount += 1;
    else updatedCount += 1;
  };

  // 1. HRSA Primary Care / FQHC Facilities (Layer 3)
  const fqhcUrl =
    `${HRSA_BASE}/3/query?where=${encodeURIComponent("CMS_PROVIDER_STATE_ABBR NOT IN ('PR','VI','GU','AS','MP') AND CMS_PROVIDER_STATE_ABBR IS NOT NULL")}` +
    `&outFields=${encodeURIComponent("OBJECTID,CMS_PROVIDER_NUM,FACILITY_NM,CMS_PROVIDER_ADDRESS,CMS_PROVIDER_CITY,CMS_PROVIDER_STATE_ABBR,CMS_PROVIDER_ZIP_CD,PHONE_NUM,CMS_PROVIDER_CAT_DESC")}` +
    `&orderByFields=OBJECTID+ASC&resultRecordCount=100&f=json`;

  const fqhcData = await fetchJsonWithRetry<ArcRes>(fqhcUrl, { timeoutMs: 20000 });
  const fqhcRows = fqhcData.features ?? [];
  fetchedCount += fqhcRows.length;

  for (const f of fqhcRows) {
    const a = f.attributes ?? {};
    const state = normalizeStateCode(a.CMS_PROVIDER_STATE_ABBR);
    const id = String(a.CMS_PROVIDER_NUM ?? a.OBJECTID ?? "").trim();
    const rawName = sanitizeHtmlToText(String(a.FACILITY_NM ?? ""));
    if (!state || !id || !rawName) continue;

    const city = sanitizeHtmlToText(String(a.CMS_PROVIDER_CITY ?? "")) || undefined;
    const address = sanitizeHtmlToText(String(a.CMS_PROVIDER_ADDRESS ?? "")) || undefined;
    const zip = String(a.CMS_PROVIDER_ZIP_CD ?? "").trim().slice(0, 10) || undefined;
    if (!address && !city && !zip) continue;

    const desc = sanitizeHtmlToText(String(a.CMS_PROVIDER_CAT_DESC ?? ""));
    await upsertRow(`fqhc:${id}`, a, {
      canonicalKey: `cat03:provider:fqhc:${toSlug(id)}-${toSlug(rawName).slice(0, 48)}`,
      sourceKey: SOURCE_KEY,
      externalId: `fqhc:${id}`,
      parentCanonicalKeys: ["cat03:federal:93.224", "cat03:federal:93.778"],
      primaryCategory: "03",
      name: smartTitleCase(rawName),
      providerType: "FQHC / Community Health Center",
      sourceClassification: "government",
      status: "open",
      geography: { state, city, zip, address },
      phone: normalizePhone(a.PHONE_NUM),
      notes: `${desc ? desc + " · " : ""}Accepts uninsured & Medicaid; sliding-fee scale based on income.`,
      officialUrl: "https://findahealthcenter.hrsa.gov/",
      lastVerifiedAt: new Date(),
    });
  }

  // 2. HRSA NHSC Sliding-Fee Dental Sites (Layer 25)
  const dentalUrl =
    `${HRSA_BASE}/25/query?where=${encodeURIComponent("SITE_STATE_ABBR NOT IN ('PR','VI','GU','AS','MP') AND SITE_STATE_ABBR IS NOT NULL")}` +
    `&outFields=${encodeURIComponent("OBJECTID,SITE_ID,SITE_NM,SITE_ADDRESS,SITE_CITY,SITE_STATE_ABBR,SITE_ZIP_CD,SITE_PHONE_NUM,COUNTY_NM")}` +
    `&orderByFields=OBJECTID+ASC&resultRecordCount=100&f=json`;

  const dentalData = await fetchJsonWithRetry<ArcRes>(dentalUrl, { timeoutMs: 20000 });
  const dentalRows = dentalData.features ?? [];
  fetchedCount += dentalRows.length;

  for (const f of dentalRows) {
    const a = f.attributes ?? {};
    const state = normalizeStateCode(a.SITE_STATE_ABBR);
    const id = String(a.SITE_ID ?? a.OBJECTID ?? "").trim();
    const rawName = sanitizeHtmlToText(String(a.SITE_NM ?? ""));
    if (!state || !id || !rawName) continue;

    const city = sanitizeHtmlToText(String(a.SITE_CITY ?? "")) || undefined;
    const county = sanitizeHtmlToText(String(a.COUNTY_NM ?? "")) || undefined;
    const address = sanitizeHtmlToText(String(a.SITE_ADDRESS ?? "")) || undefined;
    const zip = String(a.SITE_ZIP_CD ?? "").trim().slice(0, 10) || undefined;
    if (!address && !city && !zip && !county) continue;

    await upsertRow(`nhsc-dental:${id}`, a, {
      canonicalKey: `cat03:provider:nhsc-dental:${toSlug(id)}-${toSlug(rawName).slice(0, 48)}`,
      sourceKey: SOURCE_KEY,
      externalId: `nhsc-dental:${id}`,
      parentCanonicalKeys: ["cat03:federal:93.224"],
      primaryCategory: "03",
      name: smartTitleCase(rawName),
      providerType: "NHSC Sliding-Fee Dental Site",
      sourceClassification: "government",
      status: "open",
      geography: { state, county, city, zip, address },
      phone: normalizePhone(a.SITE_PHONE_NUM),
      notes: "NHSC dental site · Sliding-fee scale for low-income and uninsured patients.",
      officialUrl: "https://findahealthcenter.hrsa.gov/",
      lastVerifiedAt: new Date(),
    });
  }

  // 3. HRSA Hill-Burton Free & Reduced-Cost Care Obligated Facilities (Layer 41)
  const hbUrl =
    `${HRSA_BASE}/41/query?where=${encodeURIComponent("HBP_SITES_STATE_ABBR NOT IN ('PR','VI','GU','AS','MP') AND HBP_SITES_STATE_ABBR IS NOT NULL")}` +
    `&outFields=${encodeURIComponent("OBJECTID,HBP_SITES_FACILITY_ID,HBP_SITES_FACILITY_NM,HBP_SITES_FACILITY_TYP,HBP_SITES_PHYSICAL_ADDR,HBP_SITES_CITY_NM,HBP_SITES_STATE_ABBR,HBP_SITES_ZIP_CD,HBP_SITES_CONTACT_NUM,HBP_SITES_COMPLIANCE_STATUS")}` +
    `&orderByFields=OBJECTID+ASC&resultRecordCount=100&f=json`;

  const hbData = await fetchJsonWithRetry<ArcRes>(hbUrl, { timeoutMs: 20000 });
  const hbRows = hbData.features ?? [];
  fetchedCount += hbRows.length;

  for (const f of hbRows) {
    const a = f.attributes ?? {};
    const state = normalizeStateCode(a.HBP_SITES_STATE_ABBR);
    const id = String(a.HBP_SITES_FACILITY_ID ?? a.OBJECTID ?? "").trim();
    const rawName = sanitizeHtmlToText(String(a.HBP_SITES_FACILITY_NM ?? ""));
    if (!state || !id || !rawName) continue;

    const city = sanitizeHtmlToText(String(a.HBP_SITES_CITY_NM ?? "")) || undefined;
    const address = sanitizeHtmlToText(String(a.HBP_SITES_PHYSICAL_ADDR ?? "")) || undefined;
    const zip = String(a.HBP_SITES_ZIP_CD ?? "").trim().slice(0, 10) || undefined;
    if (!address && !city && !zip) continue;

    const typ = sanitizeHtmlToText(String(a.HBP_SITES_FACILITY_TYP ?? ""));
    await upsertRow(`hill-burton:${id}`, a, {
      canonicalKey: `cat03:provider:hill-burton:${toSlug(id)}-${toSlug(rawName).slice(0, 48)}`,
      sourceKey: SOURCE_KEY,
      externalId: `hill-burton:${id}`,
      parentCanonicalKeys: ["cat03:federal:hrsa-hill-burton"],
      primaryCategory: "03",
      name: smartTitleCase(rawName),
      providerType: "Hill-Burton Free/Reduced-Care Facility",
      sourceClassification: "government",
      status: "open",
      geography: { state, city, zip, address },
      phone: normalizePhone(a.HBP_SITES_CONTACT_NUM),
      notes: `${typ ? typ + " · " : ""}Hill-Burton charity care obligated facility (free ≤100% FPL, reduced ≤200% FPL).`,
      officialUrl: "https://www.hrsa.gov/get-health-care/affordable/hill-burton",
      lastVerifiedAt: new Date(),
    });
  }

  // 4. SAMHSA FindTreatment Behavioral Health & SUD Clinics (4 major metros × 25 = 100)
  const metros = ["10001", "60601", "75201", "90001"];
  const seenFt = new Set<string>();
  for (const zipSeed of metros) {
    const ftUrl = `https://findtreatment.gov/locator/exportsAsJson/v2?sAddr=${zipSeed}&limitType=2&limitValue=16093&pageSize=25&page=1`;
    const ftData = await fetchJsonWithRetry<FindTreatmentRes>(ftUrl, {
      timeoutMs: 15000,
      delayAfterMs: 250,
    });
    const rows = ftData.rows ?? [];
    for (const row of rows) {
      const state = normalizeStateCode(row.state);
      const rawName = sanitizeHtmlToText(`${row.name1 ?? ""} ${row.name2 ?? ""}`.trim());
      if (!state || !rawName) continue;
      const address = sanitizeHtmlToText(row.street1 ?? "") || undefined;
      const city = sanitizeHtmlToText(row.city ?? "") || undefined;
      const zip = (row.zip ?? "").trim().slice(0, 10) || undefined;
      if (!address && !city && !zip) continue;

      const dedupeKey = toSlug(`${rawName}-${state}-${zip ?? city ?? ""}`).slice(0, 80);
      if (seenFt.has(dedupeKey)) continue;
      seenFt.add(dedupeKey);
      fetchedCount += 1;

      await upsertRow(`findtreatment:${dedupeKey}`, row, {
        canonicalKey: `cat03:provider:findtreatment:${dedupeKey}`,
        sourceKey: SOURCE_KEY,
        externalId: `findtreatment:${dedupeKey}`,
        parentCanonicalKeys: ["cat03:federal:93.958"],
        primaryCategory: "03",
        name: smartTitleCase(rawName),
        providerType: "Behavioral Health / Substance Use Clinic",
        sourceClassification: "nonprofit_community",
        status: "open",
        geography: { state, city, zip, address },
        phone: normalizePhone(row.phone),
        notes: "Listed in SAMHSA FindTreatment.gov · Call or dial 988 for immediate crisis support.",
        officialUrl: normalizeSafeUrl(row.website, "https://findtreatment.gov/"),
        lastVerifiedAt: new Date(),
      });
    }
  }

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status: "completed",
    fetchedCount,
    unchangedSkipped,
    insertedCount,
    updatedCount,
    needsReviewCount: 0,
    quarantinedCount: errors.length,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
