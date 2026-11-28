import { US_STATES_AND_DC } from "@/config/geography/us-states";
import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { sanitizeHtmlToText, smartTitleCase, toSlug } from "@/lib/validation/sanitize-html";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertServiceProvider } from "@/services/ingestion/lib/upsert-provider";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "cat04_providers";

const VALID_STATE_CODES = new Set(US_STATES_AND_DC.map((s) => s.code));
const STATE_NAME_TO_CODE = new Map(
  US_STATES_AND_DC.map((s) => [s.name.toUpperCase(), s.code])
);

function normalizeStateCode(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw.trim().toUpperCase();
  if (VALID_STATE_CODES.has(cleaned)) return cleaned;
  return STATE_NAME_TO_CODE.get(cleaned) ?? null;
}

function normalizePhone(raw: unknown): string | undefined {
  if (typeof raw !== "string" && typeof raw !== "number") return undefined;
  const digits = String(raw).replace(/\D/g, "");
  const ten = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  if (ten.length !== 10) return undefined;
  return `${ten.slice(0, 3)}-${ten.slice(3, 6)}-${ten.slice(6)}`;
}

interface ArcFeature {
  attributes?: Record<string, unknown>;
}
interface ArcRes {
  features?: ArcFeature[];
}

export async function syncCat04Providers(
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

  // 1. Colorado Licensed Childcare Facilities (data.colorado.gov)
  const coUrl = `https://data.colorado.gov/resource/a9rr-k8mu.json?${encodeURIComponent("$limit")}=100`;
  const coRows = await fetchJsonWithRetry<Array<Record<string, unknown>>>(coUrl, {
    timeoutMs: 20000,
  });
  fetchedCount += coRows.length;

  for (const r of coRows) {
    const id = String(r.provider_id ?? "").trim();
    const rawName = sanitizeHtmlToText(String(r.provider_name ?? ""));
    const state = normalizeStateCode(r.state) ?? "CO";
    if (!id || !rawName) continue;

    const address = sanitizeHtmlToText(String(r.street_address ?? "")) || undefined;
    const city = sanitizeHtmlToText(String(r.city ?? "")) || undefined;
    const county = sanitizeHtmlToText(String(r.county ?? "")) || undefined;
    const zip = String(r.zip ?? "").trim().slice(0, 10) || undefined;
    if (!address && !city && !zip && !county) continue;

    const svcType = sanitizeHtmlToText(String(r.provider_service_type ?? ""));
    const ccrr = sanitizeHtmlToText(String(r.ccrr ?? ""));
    const notes = [svcType, ccrr ? `CCR&R: ${ccrr}` : null].filter(Boolean).join(" · ");

    await upsertRow(`co-cc:${id}`, r, {
      canonicalKey: `cat04:provider:co:${toSlug(id)}-${toSlug(rawName).slice(0, 48)}`,
      sourceKey: SOURCE_KEY,
      externalId: `co-cc:${id}`,
      parentCanonicalKeys: ["cat04:state:CO:ccdf", "cat04:federal:93.575"],
      primaryCategory: "04",
      name: smartTitleCase(rawName),
      providerType: "Licensed Childcare Center",
      sourceClassification: "government",
      status: "open",
      geography: { state, county, city, zip, address },
      phone: normalizePhone(r.phone),
      notes: notes ? notes.slice(0, 480) : undefined,
      officialUrl: "https://cdec.colorado.gov/",
      lastVerifiedAt: new Date(),
    });
  }

  // 2. Pennsylvania Early Learning / Child Care Providers (data.pa.gov)
  const paUrl = `https://data.pa.gov/resource/ajn5-kaxt.json?${encodeURIComponent("$limit")}=100`;
  const paRows = await fetchJsonWithRetry<Array<Record<string, unknown>>>(paUrl, {
    timeoutMs: 20000,
  });
  fetchedCount += paRows.length;

  for (const r of paRows) {
    const id = String(r.mpi_id ?? r.mpi_location_id ?? "").trim();
    const rawName = sanitizeHtmlToText(String(r.facility_name ?? ""));
    const state = normalizeStateCode(r.facility_state) ?? "PA";
    if (!id || !rawName) continue;

    const address = sanitizeHtmlToText(String(r.facility_address ?? "")) || undefined;
    const city = sanitizeHtmlToText(String(r.facility_city ?? "")) || undefined;
    const county = sanitizeHtmlToText(String(r.facility_county ?? "")) || undefined;
    const zip = String(r.facility_zip_code ?? "").trim().slice(0, 10) || undefined;
    if (!address && !city && !zip && !county) continue;

    const pType = sanitizeHtmlToText(String(r.provider_type ?? ""));
    const locId = String(r.mpi_location_id ?? "").trim();
    const externalId = `pa-cc:${id}:${locId || "0"}`;

    await upsertRow(externalId, r, {
      canonicalKey: `cat04:provider:pa:${toSlug(id)}-${toSlug(locId || rawName).slice(0, 48)}`,
      sourceKey: SOURCE_KEY,
      externalId,
      parentCanonicalKeys: ["cat04:state:PA:ccdf", "cat04:federal:93.575"],
      primaryCategory: "04",
      name: smartTitleCase(rawName),
      providerType: "Licensed Childcare Center",
      sourceClassification: "government",
      status: "open",
      geography: { state, county, city, zip, address },
      phone: normalizePhone(r.facility_phone),
      notes: `${pType ? `Program: ${pType} · ` : ""}Listed in PA Dept. of Human Services Child Care Works registry.`,
      officialUrl: "https://www.pa.gov/en/services/dhs/apply-for-child-care-assistance.html",
      lastVerifiedAt: new Date(),
    });
  }

  // 3. Delaware Licensed Child Care Providers (data.delaware.gov)
  const deUrl = `https://data.delaware.gov/resource/iuzd-3dbt.json?${encodeURIComponent("$limit")}=100`;
  const deRows = await fetchJsonWithRetry<Array<Record<string, unknown>>>(deUrl, {
    timeoutMs: 20000,
  });
  fetchedCount += deRows.length;

  for (const r of deRows) {
    const id = String(r.resource_id ?? "").trim();
    const rawName = sanitizeHtmlToText(String(r.resource_name ?? ""));
    const state = normalizeStateCode(r.site_state) ?? "DE";
    if (!id || !rawName) continue;

    const address = sanitizeHtmlToText(String(r.site_street_address ?? "")) || undefined;
    const city = sanitizeHtmlToText(String(r.site_city ?? "")) || undefined;
    const county = sanitizeHtmlToText(String(r.site_county ?? "")) || undefined;
    const zip = String(r.site_zip_code ?? "").trim().slice(0, 10) || undefined;
    if (!address && !city && !zip && !county) continue;

    const rType = sanitizeHtmlToText(String(r.resource_type ?? ""));
    await upsertRow(`de-cc:${id}`, r, {
      canonicalKey: `cat04:provider:de:${toSlug(id)}-${toSlug(rawName).slice(0, 48)}`,
      sourceKey: SOURCE_KEY,
      externalId: `de-cc:${id}`,
      parentCanonicalKeys: ["cat04:state:DE:ccdf", "cat04:federal:93.575"],
      primaryCategory: "04",
      name: smartTitleCase(rawName),
      providerType: "Licensed Childcare Center",
      sourceClassification: "government",
      status: "open",
      geography: { state, county, city, zip, address },
      phone: normalizePhone(r.phone_number),
      notes: rType ? `${rType} · Delaware Office of Child Care Licensing` : undefined,
      officialUrl: "https://dhss.delaware.gov/dss/childcare.html",
      lastVerifiedAt: new Date(),
    });
  }

  // 4. USDA Summer Meals Participating School Sites (ArcGIS FeatureServer)
  const smUrl =
    "https://services2.arcgis.com/JXM7H0xLUt6gLJKr/arcgis/rest/services/Summer_Meals_Schools/FeatureServer/0/query?" +
    `where=${encodeURIComponent("State IS NOT NULL")}&outFields=*&orderByFields=OBJECTID_1+ASC&resultRecordCount=100&f=json`;

  const smData = await fetchJsonWithRetry<ArcRes>(smUrl, { timeoutMs: 20000 });
  const smRows = smData.features ?? [];
  fetchedCount += smRows.length;

  for (const f of smRows) {
    const a = f.attributes ?? {};
    const objId = String(a.OBJECTID_1 ?? a.OBJECTID ?? "").trim();
    const rawName = sanitizeHtmlToText(String(a.Name ?? ""));
    const state = normalizeStateCode(a.State);
    if (!objId || !rawName || !state) continue;

    const address = sanitizeHtmlToText(String(a.Street ?? "")) || undefined;
    const city = sanitizeHtmlToText(String(a.City_1 ?? "")) || undefined;
    const county = sanitizeHtmlToText(String(a.County_1 ?? "")) || undefined;
    const zip = String(a.Zip_1 ?? "").trim().slice(0, 10) || undefined;
    if (!address && !city && !zip && !county) continue;

    await upsertRow(`sm-school:${objId}`, a, {
      canonicalKey: `cat04:provider:summer-meals:${objId}-${toSlug(rawName).slice(0, 48)}`,
      sourceKey: SOURCE_KEY,
      externalId: `sm-school:${objId}`,
      parentCanonicalKeys: ["cat04:federal:10.559", "cat04:federal:10.555"],
      primaryCategory: "04",
      name: smartTitleCase(rawName),
      providerType: "Summer Meals / School Meal Site",
      sourceClassification: "government",
      status: "open",
      geography: { state, county, city, zip, address },
      notes: "USDA Summer Meals school location · Free walk-in meals for children/teens ≤18 during summer.",
      officialUrl: "https://www.fns.usda.gov/summer/sitefinder",
      lastVerifiedAt: new Date(),
    });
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
