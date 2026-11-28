import { US_STATES_AND_DC } from "@/config/geography/us-states";
import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { sanitizeHtmlToText, smartTitleCase, toSlug } from "@/lib/validation/sanitize-html";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertServiceProvider } from "@/services/ingestion/lib/upsert-provider";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 2;
const SOURCE_KEY = "cat05_providers";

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

function normalizeUrl(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim().replace(/\s+/g, "");
  if (!trimmed) return undefined;
  const withProto =
    trimmed.startsWith("https://") || trimmed.startsWith("http://")
      ? trimmed
      : /^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)
        ? `https://${trimmed}`
        : undefined;
  if (!withProto) return undefined;
  try {
    const parsed = new URL(withProto);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function socrataOrderedUrl(baseUrl: string, limit = 100): string {
  return `${baseUrl}?${encodeURIComponent("$limit")}=${limit}&${encodeURIComponent("$order")}=${encodeURIComponent(":id")}`;
}

export async function syncCat05Providers(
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

  // 1. New York Weatherization Assistance Program Providers (data.ny.gov)
  const nyRows = await fetchJsonWithRetry<Array<Record<string, unknown>>>(
    socrataOrderedUrl("https://data.ny.gov/resource/u7ah-kmax.json"),
    { timeoutMs: 20000 }
  );
  fetchedCount += nyRows.length;

  for (let idx = 0; idx < nyRows.length; idx += 1) {
    const r = nyRows[idx];
    const rawName = sanitizeHtmlToText(String(r.provider ?? ""));
    const county = sanitizeHtmlToText(String(r.county ?? "")) || undefined;
    const state = normalizeStateCode(r.state) ?? "NY";
    const address = sanitizeHtmlToText(String(r.street_address ?? "")) || undefined;
    const city = sanitizeHtmlToText(String(r.city ?? "")) || undefined;
    const zip = String(r.zip_code ?? "").trim().slice(0, 10) || undefined;
    if (!rawName || (!address && !city && !county && !zip)) continue;

    const infoUrlObj = r.wap_services_and_provider_information as
      | { url?: string }
      | undefined;
    const officialUrl =
      normalizeUrl(infoUrlObj?.url) ?? "https://www.nyserda.ny.gov/";
    const svcArea = sanitizeHtmlToText(String(r.service_area ?? ""));

    const extId = `ny-wap:${toSlug(rawName).slice(0, 32)}-${toSlug(county ?? city ?? "ny").slice(0, 16)}-${idx}`;
    await upsertRow(extId, r, {
      canonicalKey: `cat05:provider:${extId}`,
      sourceKey: SOURCE_KEY,
      externalId: extId,
      parentCanonicalKeys: ["cat05:federal:81.042", "cat05:state:NY:energy-portal"],
      primaryCategory: "05",
      name: smartTitleCase(rawName),
      providerType: "WAP Weatherization Subgrantee",
      sourceClassification: "government",
      status: "open",
      geography: { country: "US", state, county, city, zip, address },
      phone: normalizePhone(r.provider_business_phone),
      officialUrl,
      notes: [svcArea ? `Service Area: ${svcArea}` : null, county ? `${county} County NY WAP` : null]
        .filter(Boolean)
        .join(" · "),
      lastVerifiedAt: new Date(),
    });
  }

  // 2. Pennsylvania County Assistance Offices / LIHEAP Intake (data.pa.gov)
  const paRows = await fetchJsonWithRetry<Array<Record<string, unknown>>>(
    socrataOrderedUrl("https://data.pa.gov/resource/ytxr-yigf.json"),
    { timeoutMs: 20000 }
  );
  fetchedCount += paRows.length;

  for (let idx = 0; idx < paRows.length; idx += 1) {
    const r = paRows[idx];
    const rawName = sanitizeHtmlToText(String(r.inname ?? r.indistname ?? ""));
    const state = normalizeStateCode(r.instate) ?? "PA";
    const address = sanitizeHtmlToText(String(r.inadr1 ?? "")) || undefined;
    const city = sanitizeHtmlToText(String(r.incity ?? "")) || undefined;
    const zip = String(r.inzip ?? "").trim().replace(/-0000$/, "").slice(0, 10) || undefined;
    if (!rawName || (!address && !city && !zip)) continue;

    const extId = `pa-cao:${toSlug(rawName).slice(0, 32)}-${toSlug(city ?? "pa").slice(0, 16)}-${idx}`;
    await upsertRow(extId, r, {
      canonicalKey: `cat05:provider:${extId}`,
      sourceKey: SOURCE_KEY,
      externalId: extId,
      parentCanonicalKeys: ["cat05:federal:93.568-seasonal", "cat05:state:PA:energy-portal"],
      primaryCategory: "05",
      name: smartTitleCase(rawName),
      providerType: "LIHEAP & County Assistance Office",
      sourceClassification: "government",
      status: "open",
      geography: { country: "US", state, city, zip, address },
      phone: normalizePhone(r.phone_1),
      officialUrl: "https://www.pa.gov/agencies/dhs/resources/liheap.html",
      notes: r.fax_1
        ? `Pennsylvania DHS LIHEAP & Energy Assistance Office · Fax: ${String(r.fax_1)}`
        : "Pennsylvania DHS LIHEAP & Energy Assistance Office",
      lastVerifiedAt: new Date(),
    });
  }

  // 3. Missouri Community Action Agencies (LIHEAP / WAP) (data.mo.gov)
  const moRows = await fetchJsonWithRetry<Array<Record<string, unknown>>>(
    socrataOrderedUrl("https://data.mo.gov/resource/wn56-7gv3.json"),
    { timeoutMs: 20000 }
  );
  fetchedCount += moRows.length;

  for (let idx = 0; idx < moRows.length; idx += 1) {
    const r = moRows[idx];
    const rawName = sanitizeHtmlToText(String(r.community_action_agency ?? ""));
    let locObj: { address?: string; city?: string; state?: string; zip?: string } = {};
    const loc1 = r.location_1 as { human_address?: string } | undefined;
    if (loc1?.human_address) {
      try {
        locObj = JSON.parse(loc1.human_address) as typeof locObj;
      } catch {
        // ignore parse failure
      }
    }
    const state = normalizeStateCode(locObj.state) ?? "MO";
    const address = sanitizeHtmlToText(String(locObj.address ?? "")) || undefined;
    const city = sanitizeHtmlToText(String(locObj.city ?? "")) || undefined;
    const zip = String(locObj.zip ?? "").trim().slice(0, 10) || undefined;
    const counties = sanitizeHtmlToText(String(r.serving_counties ?? ""));
    if (!rawName || (!address && !city && !zip && !counties)) continue;

    const services = sanitizeHtmlToText(String(r.services_provided ?? ""));
    const officialUrl =
      normalizeUrl(r.website_link) ?? "https://dnr.mo.gov/energy";

    const extId = `mo-caa:${toSlug(rawName).slice(0, 48)}-${idx}`;
    await upsertRow(extId, r, {
      canonicalKey: `cat05:provider:${extId}`,
      sourceKey: SOURCE_KEY,
      externalId: extId,
      parentCanonicalKeys: ["cat05:federal:81.042", "cat05:state:MO:energy-portal"],
      primaryCategory: "05",
      name: smartTitleCase(rawName),
      providerType: "Community Action Agency (LIHEAP / WAP)",
      sourceClassification: "nonprofit_community",
      status: "open",
      geography: { country: "US", state, county: counties || undefined, city, zip, address },
      officialUrl,
      notes: [
        counties ? `Serving: ${counties}` : null,
        services ? `Services: ${services.slice(0, 120)}` : null,
      ]
        .filter(Boolean)
        .join(" · "),
      lastVerifiedAt: new Date(),
    });
  }

  // 4. Chicago Cooling & Warming Centers (data.cityofchicago.org)
  const ilRows = await fetchJsonWithRetry<Array<Record<string, unknown>>>(
    socrataOrderedUrl("https://data.cityofchicago.org/resource/msrk-w9ih.json"),
    { timeoutMs: 20000 }
  );
  fetchedCount += ilRows.length;

  for (let idx = 0; idx < ilRows.length; idx += 1) {
    const r = ilRows[idx];
    const rawName = sanitizeHtmlToText(String(r.site_name ?? ""));
    const state = normalizeStateCode(r.state) ?? "IL";
    const address = sanitizeHtmlToText(String(r.address ?? "")) || undefined;
    const city = sanitizeHtmlToText(String(r.city ?? "")) || "Chicago";
    const zip = String(r.zip ?? "").trim().slice(0, 10) || undefined;
    if (!rawName || (!address && !zip)) continue;

    const hours = sanitizeHtmlToText(String(r.hours_of_operation ?? ""));
    const siteType = sanitizeHtmlToText(String(r.site_type ?? ""));

    const extId = `il-cool:${toSlug(rawName).slice(0, 32)}-${toSlug(address ?? "chi").slice(0, 16)}-${idx}`;
    await upsertRow(extId, r, {
      canonicalKey: `cat05:provider:${extId}`,
      sourceKey: SOURCE_KEY,
      externalId: extId,
      parentCanonicalKeys: ["cat05:federal:liheap-cooling-season", "cat05:state:IL:energy-portal"],
      primaryCategory: "05",
      name: smartTitleCase(rawName),
      providerType: "Cooling & Warming Center",
      sourceClassification: "government",
      status: "open",
      geography: { country: "US", state, city, zip, address },
      phone: normalizePhone(r.phone),
      officialUrl:
        "https://www.chicago.gov/city/en/depts/fss/provdrs/serv/svcs/cooling_centers_in_chicago.html",
      notes: [siteType, hours].filter(Boolean).join(" · ").slice(0, 220),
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
