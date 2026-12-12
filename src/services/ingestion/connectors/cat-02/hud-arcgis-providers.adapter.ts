import { US_STATES_AND_DC } from "@/config/geography/us-states";
import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { sanitizeHtmlToText, smartTitleCase, toSlug } from "@/lib/validation/sanitize-html";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertServiceProvider } from "@/services/ingestion/lib/upsert-provider";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "hud_arcgis_providers";
const ARC_BASE =
  "https://services.arcgis.com/VTyQ9soqVukalItT/arcgis/rest/services";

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

interface ArcGisFeature {
  attributes?: Record<string, unknown>;
}

interface ArcGisResponse {
  features?: ArcGisFeature[];
}

export async function syncHudArcGisProvidersCat02(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let fetchedCount = 0;
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const upsertLayerRow = async (
    externalId: string,
    payload: Record<string, unknown>,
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
    if (res.action === "quarantined") {
      errors.push(...res.errors);
    } else if (res.action === "inserted") {
      insertedCount += 1;
    } else {
      updatedCount += 1;
    }
  };

  // 1. Public Housing Authorities (PHAs) — mainland states + DC
  const phaUrl =
    `${ARC_BASE}/Public_Housing_Authorities/FeatureServer/0/query?` +
    `where=${encodeURIComponent("STD_ST NOT IN ('PR','VI','GU','AS','MP') AND STD_ST IS NOT NULL")}` +
    `&outFields=${encodeURIComponent("OBJECTID,PARTICIPANT_CODE,FORMAL_PARTICIPANT_NAME,HA_PHN_NUM,HA_EMAIL_ADDR_TEXT,HA_PROGRAM_TYPE,TOTAL_UNITS,SECTION8_UNITS_CNT,PCT_OCCUPIED,STD_ADDR,STD_CITY,STD_ST,STD_ZIP5,CURCNTY_NM")}` +
    `&orderByFields=OBJECTID+ASC&resultRecordCount=100&f=json`;

  const phaData = await fetchJsonWithRetry<ArcGisResponse>(phaUrl, { timeoutMs: 20000 });
  const phaFeatures = phaData.features ?? [];
  fetchedCount += phaFeatures.length;

  for (const f of phaFeatures) {
    const a = f.attributes ?? {};
    const state = normalizeStateCode(a.STD_ST);
    const code = String(a.PARTICIPANT_CODE ?? a.OBJECTID ?? "").trim();
    const rawName = sanitizeHtmlToText(String(a.FORMAL_PARTICIPANT_NAME ?? ""));
    if (!state || !code || !rawName) continue;

    const city = sanitizeHtmlToText(String(a.STD_CITY ?? "")) || undefined;
    const county = sanitizeHtmlToText(String(a.CURCNTY_NM ?? "")) || undefined;
    const address = sanitizeHtmlToText(String(a.STD_ADDR ?? "")) || undefined;
    const zip = String(a.STD_ZIP5 ?? "").trim().slice(0, 10) || undefined;
    if (!address && !city && !zip && !county) continue;

    const programType = sanitizeHtmlToText(String(a.HA_PROGRAM_TYPE ?? "Section 8 / Public Housing"));
    const sec8 = typeof a.SECTION8_UNITS_CNT === "number" ? a.SECTION8_UNITS_CNT : null;
    const totalUnits = typeof a.TOTAL_UNITS === "number" ? a.TOTAL_UNITS : null;
    const email = sanitizeHtmlToText(String(a.HA_EMAIL_ADDR_TEXT ?? ""));

    const noteParts = [
      `PHA Code: ${code}`,
      `Programs: ${programType}`,
      sec8 !== null ? `Section 8 Vouchers: ${sec8}` : null,
      totalUnits !== null && totalUnits > 0 ? `Public Housing Units: ${totalUnits}` : null,
      email ? `Email: ${email}` : null,
      "Check PHA directly for local waitlist open/closed/lottery status.",
    ].filter(Boolean);

    const externalId = `pha:${code}`;
    await upsertLayerRow(externalId, a, {
      canonicalKey: `cat02:provider:pha:${toSlug(code)}-${toSlug(rawName).slice(0, 48)}`,
      sourceKey: SOURCE_KEY,
      externalId,
      parentCanonicalKeys: ["cat02:federal:14.871", "cat02:federal:14.850"],
      primaryCategory: "02",
      name: smartTitleCase(rawName),
      providerType: "Public Housing Authority (PHA)",
      sourceClassification: "government",
      status: "open",
      geography: { state, county, city, zip, address },
      phone: normalizePhone(a.HA_PHN_NUM),
      notes: noteParts.join(" · ").slice(0, 490),
      officialUrl: "https://www.hud.gov/program_offices/public_indian_housing/pha/contacts",
      lastVerifiedAt: new Date(),
    });
  }

  // 2. HUD-Approved Housing Counseling Agencies
  const hcaUrl =
    `${ARC_BASE}/Housing_Counseling_Agencies_UAUC/FeatureServer/0/query?` +
    `where=${encodeURIComponent("STD_ST NOT IN ('PR','VI','GU','AS','MP') AND STD_ST IS NOT NULL")}` +
    `&outFields=${encodeURIComponent("OBJECTID,AGC_HCS_ID,AGC_NAME,AGC_ADDRESS,AGC_CITY,AGC_STATE,AGC_ZIP_CODE,AGC_PHONE_NBR,AGC_WEB_SITE,STD_ADDR,STD_CITY,STD_ST,STD_ZIP5,CURCNTY_NM,COUNSEL_SRV_DESC,LANGUAGE_DESC")}` +
    `&orderByFields=OBJECTID+ASC&resultRecordCount=100&f=json`;

  const hcaData = await fetchJsonWithRetry<ArcGisResponse>(hcaUrl, { timeoutMs: 20000 });
  const hcaFeatures = hcaData.features ?? [];
  fetchedCount += hcaFeatures.length;

  for (const f of hcaFeatures) {
    const a = f.attributes ?? {};
    const state = normalizeStateCode(a.STD_ST) ?? normalizeStateCode(a.AGC_STATE);
    const hcsId = String(a.AGC_HCS_ID ?? a.OBJECTID ?? "").trim();
    const rawName = sanitizeHtmlToText(String(a.AGC_NAME ?? ""));
    if (!state || !hcsId || !rawName) continue;

    const city = sanitizeHtmlToText(String(a.STD_CITY ?? a.AGC_CITY ?? "")) || undefined;
    const county = sanitizeHtmlToText(String(a.CURCNTY_NM ?? "")) || undefined;
    const address = sanitizeHtmlToText(String(a.STD_ADDR ?? a.AGC_ADDRESS ?? "")) || undefined;
    const zip = String(a.STD_ZIP5 ?? a.AGC_ZIP_CODE ?? "").trim().slice(0, 10) || undefined;
    if (!address && !city && !zip && !county) continue;

    const services = sanitizeHtmlToText(String(a.COUNSEL_SRV_DESC ?? ""));
    const langs = sanitizeHtmlToText(String(a.LANGUAGE_DESC ?? ""));
    const noteParts = [
      services ? `Services: ${services}` : null,
      langs ? `Languages: ${langs}` : null,
    ].filter(Boolean);

    const externalId = `hca:${hcsId}`;
    await upsertLayerRow(externalId, a, {
      canonicalKey: `cat02:provider:hca:${toSlug(hcsId)}-${toSlug(rawName).slice(0, 48)}`,
      sourceKey: SOURCE_KEY,
      externalId,
      parentCanonicalKeys: [
        "cat02:federal:14.169",
        "cat02:federal:hud-fha-loss-mitigation",
      ],
      primaryCategory: "02",
      name: smartTitleCase(rawName),
      providerType: "HUD Housing Counseling Agency",
      sourceClassification: "nonprofit_community",
      status: "open",
      geography: { state, county, city, zip, address },
      phone: normalizePhone(a.AGC_PHONE_NBR),
      notes: noteParts.length > 0 ? noteParts.join(" · ").slice(0, 490) : undefined,
      officialUrl: normalizeSafeUrl(
        a.AGC_WEB_SITE,
        "https://hudgov-answers.force.com/housingcounseling/s/"
      ),
      lastVerifiedAt: new Date(),
    });
  }

  // 3. HUD Section 202 Elderly Supportive Housing Properties
  const s202Url =
    `${ARC_BASE}/HUD_Section_202_Properties/FeatureServer/0/query?` +
    `where=${encodeURIComponent("STD_ST NOT IN ('PR','VI','GU','AS','MP') AND STD_ST IS NOT NULL")}` +
    `&outFields=${encodeURIComponent("OBJECTID,PROPERTY_ID,PROPERTY_NAME_TEXT,ADDRESS_LINE1_TEXT,STD_ADDR,STD_CITY,STD_ST,STD_ZIP5,CURCNTY_NM,PROPERTY_ON_SITE_PHONE_NUMBER,TOTAL_ASSISTED_UNIT_COUNT,CLIENT_GROUP_NAME,RENT_PER_MONTH,MONTHS_WAITING")}` +
    `&orderByFields=OBJECTID+ASC&resultRecordCount=100&f=json`;

  const s202Data = await fetchJsonWithRetry<ArcGisResponse>(s202Url, { timeoutMs: 20000 });
  const s202Features = s202Data.features ?? [];
  fetchedCount += s202Features.length;

  for (const f of s202Features) {
    const a = f.attributes ?? {};
    const state = normalizeStateCode(a.STD_ST);
    const propId = String(a.PROPERTY_ID ?? a.OBJECTID ?? "").trim();
    const rawName = sanitizeHtmlToText(String(a.PROPERTY_NAME_TEXT ?? ""));
    if (!state || !propId || !rawName) continue;

    const city = sanitizeHtmlToText(String(a.STD_CITY ?? "")) || undefined;
    const county = sanitizeHtmlToText(String(a.CURCNTY_NM ?? "")) || undefined;
    const address = sanitizeHtmlToText(String(a.STD_ADDR ?? a.ADDRESS_LINE1_TEXT ?? "")) || undefined;
    const zip = String(a.STD_ZIP5 ?? "").trim().slice(0, 10) || undefined;
    if (!address && !city && !zip && !county) continue;

    const assisted = typeof a.TOTAL_ASSISTED_UNIT_COUNT === "number" ? a.TOTAL_ASSISTED_UNIT_COUNT : null;
    const rent = typeof a.RENT_PER_MONTH === "number" ? a.RENT_PER_MONTH : null;
    const group = sanitizeHtmlToText(String(a.CLIENT_GROUP_NAME ?? ""));
    const noteParts = [
      group || null,
      assisted !== null ? `Assisted Units: ${assisted}` : null,
      rent !== null ? `Avg Tenant Rent: $${rent}/mo` : null,
    ].filter(Boolean);

    const externalId = `sec202:${propId}`;
    await upsertLayerRow(externalId, a, {
      canonicalKey: `cat02:provider:sec202:${toSlug(propId)}-${toSlug(rawName).slice(0, 48)}`,
      sourceKey: SOURCE_KEY,
      externalId,
      parentCanonicalKeys: ["cat02:federal:hud-section-202"],
      primaryCategory: "02",
      name: smartTitleCase(rawName),
      providerType: "Section 202 Elderly Property",
      sourceClassification: "government",
      status: "open",
      geography: { state, county, city, zip, address },
      phone: normalizePhone(a.PROPERTY_ON_SITE_PHONE_NUMBER),
      notes: noteParts.length > 0 ? noteParts.join(" · ").slice(0, 490) : undefined,
      officialUrl: "https://www.hud.gov/program_offices/housing/mfh/progdesc/eld202",
      lastVerifiedAt: new Date(),
    });
  }

  // 4. USDA Rural Housing Assets
  const usdaUrl =
    `${ARC_BASE}/USDA_Rural_Housing_Assets/FeatureServer/0/query?` +
    `where=${encodeURIComponent("PRJ_ADDRESS_STATE NOT IN ('PR','VI','GU','AS','MP') AND PRJ_ADDRESS_STATE IS NOT NULL")}` +
    `&outFields=${encodeURIComponent("OBJECTID,PROJECT_NAME,PRJ_ADDRESS_LINE1,PRJ_ADDRESS_CITY,PRJ_ADDRESS_STATE,PRJ_ADDRESS_ZIP,RA_UNITS,TOTAL_UNITS,RENTAL_DESIGNATION,MGMT_AGENT_NAME,MGMT_AGENT_PH_NBR,MGMT_AGENT_WEBPAGE")}` +
    `&orderByFields=OBJECTID+ASC&resultRecordCount=100&f=json`;

  const usdaData = await fetchJsonWithRetry<ArcGisResponse>(usdaUrl, { timeoutMs: 20000 });
  const usdaFeatures = usdaData.features ?? [];
  fetchedCount += usdaFeatures.length;

  for (const f of usdaFeatures) {
    const a = f.attributes ?? {};
    const state = normalizeStateCode(a.PRJ_ADDRESS_STATE);
    const objId = String(a.OBJECTID ?? "").trim();
    const rawName = sanitizeHtmlToText(String(a.PROJECT_NAME ?? ""));
    if (!state || !objId || !rawName) continue;

    const city = sanitizeHtmlToText(String(a.PRJ_ADDRESS_CITY ?? "")) || undefined;
    const address = sanitizeHtmlToText(String(a.PRJ_ADDRESS_LINE1 ?? "")) || undefined;
    const zip = String(a.PRJ_ADDRESS_ZIP ?? "").trim().slice(0, 10) || undefined;
    if (!address && !city && !zip) continue;

    const raUnits = typeof a.RA_UNITS === "number" ? a.RA_UNITS : null;
    const totalUnits = typeof a.TOTAL_UNITS === "number" ? a.TOTAL_UNITS : null;
    const designation = sanitizeHtmlToText(String(a.RENTAL_DESIGNATION ?? ""));
    const mgmt = sanitizeHtmlToText(String(a.MGMT_AGENT_NAME ?? ""));
    const noteParts = [
      designation ? `Designation: ${designation}` : null,
      totalUnits !== null ? `Units: ${totalUnits}` : null,
      raUnits !== null ? `Rental Assistance Units: ${raUnits}` : null,
      mgmt ? `Mgmt: ${mgmt}` : null,
    ].filter(Boolean);

    const externalId = `usda-mfh:${objId}`;
    await upsertLayerRow(externalId, a, {
      canonicalKey: `cat02:provider:usda-mfh:${objId}-${toSlug(rawName).slice(0, 48)}`,
      sourceKey: SOURCE_KEY,
      externalId,
      parentCanonicalKeys: ["cat02:federal:10.415"],
      primaryCategory: "02",
      name: smartTitleCase(rawName),
      providerType: "USDA Rural Rental Property",
      sourceClassification: "government",
      status: "open",
      geography: { state, city, zip, address },
      phone: normalizePhone(a.MGMT_AGENT_PH_NBR),
      notes: noteParts.length > 0 ? noteParts.join(" · ").slice(0, 490) : undefined,
      officialUrl: normalizeSafeUrl(
        a.MGMT_AGENT_WEBPAGE,
        "https://www.sc.egov.usda.gov/data/MFH.html"
      ),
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
