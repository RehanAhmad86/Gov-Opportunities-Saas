import { US_STATES_AND_DC } from "@/config/geography/us-states";
import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { sanitizeHtmlToText, toSlug } from "@/lib/validation/sanitize-html";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertServiceProvider } from "@/services/ingestion/lib/upsert-provider";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "cat09_providers";

const VALID_STATE_CODES = new Set(US_STATES_AND_DC.map((s) => s.code));

interface ArcGisFeature {
  attributes?: Record<string, unknown>;
}

interface ArcGisResponse {
  features?: ArcGisFeature[];
}

function cleanStr(v: unknown, maxLen = 180): string | undefined {
  if (typeof v !== "string" && typeof v !== "number") return undefined;
  const cleaned = sanitizeHtmlToText(String(v))?.trim() ?? "";
  return cleaned ? cleaned.slice(0, maxLen) : undefined;
}

function formatUsPhone(raw: unknown): string | undefined {
  if (typeof raw !== "string" && typeof raw !== "number") return undefined;
  const firstPart = String(raw).split(/ext|toll/i)[0] ?? "";
  let digits = firstPart.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("1")) digits = digits.slice(1);
  if (digits.length < 10) return undefined;
  digits = digits.slice(0, 10);
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
}

interface ProviderRowCandidate {
  externalId: string;
  canonicalKey: string;
  parentCanonicalKeys: string[];
  name: string;
  providerType: string;
  sourceClassification: "government" | "nonprofit_community";
  state: string;
  city?: string;
  zip?: string;
  address?: string;
  phone?: string;
  notes?: string;
  officialUrl: string;
}

export async function syncCat09Providers(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let fetchedCount = 0;
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const candidates: ProviderRowCandidate[] = [];
  const seenKeys = new Set<string>();

  const pushUnique = (rec: ProviderRowCandidate) => {
    if (
      seenKeys.has(rec.canonicalKey) ||
      rec.name.length < 2 ||
      !VALID_STATE_CODES.has(rec.state) ||
      !(rec.address || rec.city || rec.zip)
    ) {
      return;
    }
    seenKeys.add(rec.canonicalKey);
    candidates.push(rec);
  };

  // 1. HUD Fair Housing Assistance Program (FHAP) Grantees (ArcGIS official feature service)
  const fhapUrl =
    "https://services.arcgis.com/VTyQ9soqVukalItT/arcgis/rest/services/" +
    "Fair_Housing_Assistance_Program_Grantees/FeatureServer/0/query" +
    "?where=1%3D1&outFields=FID,TEAPOTS_ID,FHAP_NAME,STATE_LOCA,ADDRESS,CITY,STATE,ZIP,AWARD_AMT" +
    "&orderByFields=FID%20DESC&resultRecordCount=1000&f=json";

  const fhapRes = await fetchJsonWithRetry<ArcGisResponse>(fhapUrl, {
    timeoutMs: 25000,
    retries: 2,
  });

  const seenFhapOrg = new Set<string>();
  for (const feat of fhapRes.features ?? []) {
    const a = feat.attributes ?? {};
    const name = cleanStr(a.FHAP_NAME, 190);
    const state = cleanStr(a.STATE, 2)?.toUpperCase();
    const city = cleanStr(a.CITY, 80);
    const address = cleanStr(a.ADDRESS, 140);
    const zip = cleanStr(a.ZIP, 10);
    if (!name || !state || !VALID_STATE_CODES.has(state)) continue;

    const dedup = `${name.toLowerCase()}|${state}`;
    if (seenFhapOrg.has(dedup)) continue;
    seenFhapOrg.add(dedup);

    const slugId = toSlug(`${name}-${state}`).slice(0, 75);
    const levelLabel = cleanStr(a.STATE_LOCA, 30) ?? "State/Local";
    pushUnique({
      externalId: `fhap-${slugId}`,
      canonicalKey: `cat09:provider:fhap:${state.toLowerCase()}:${slugId}`,
      parentCanonicalKeys: ["cat09:federal:hud-fhap-14.401"],
      name,
      providerType: "fhap_enforcement_agency",
      sourceClassification: "government",
      state,
      city,
      zip,
      address,
      notes: `HUD Certified FHAP Fair Housing Enforcement Agency (${levelLabel})`,
      officialUrl: "https://www.hud.gov/program_offices/fair_housing_equal_opp/partners/FHAP",
    });
  }

  // 2. HUD Fair Housing Initiatives Program (FHIP) Grantees (ArcGIS official feature service)
  const fhipUrl =
    "https://services.arcgis.com/VTyQ9soqVukalItT/arcgis/rest/services/" +
    "Fair_Housing_Initiatives_Program_Grantees/FeatureServer/0/query" +
    "?where=1%3D1&outFields=OBJECTID,RECIPIENT,ADDRESS,CITY,STATE,ZIP,COMPONENT,AWARD_AMT" +
    "&orderByFields=OBJECTID%20DESC&resultRecordCount=1000&f=json";

  const fhipRes = await fetchJsonWithRetry<ArcGisResponse>(fhipUrl, {
    timeoutMs: 25000,
    retries: 2,
  });

  const seenFhipOrg = new Set<string>();
  for (const feat of fhipRes.features ?? []) {
    const a = feat.attributes ?? {};
    const name = cleanStr(a.RECIPIENT, 190);
    const state = cleanStr(a.STATE, 2)?.toUpperCase();
    const city = cleanStr(a.CITY, 80);
    const address = cleanStr(a.ADDRESS, 140);
    const zip = cleanStr(a.ZIP, 10);
    if (!name || !state || !VALID_STATE_CODES.has(state)) continue;

    const dedup = `${name.toLowerCase()}|${state}`;
    if (seenFhipOrg.has(dedup)) continue;
    seenFhipOrg.add(dedup);

    const slugId = toSlug(`${name}-${state}`).slice(0, 75);
    pushUnique({
      externalId: `fhip-${slugId}`,
      canonicalKey: `cat09:provider:fhip:${state.toLowerCase()}:${slugId}`,
      parentCanonicalKeys: ["cat09:federal:hud-fhip-14.400"],
      name,
      providerType: "fhip_fair_housing_legal",
      sourceClassification: "nonprofit_community",
      state,
      city,
      zip,
      address,
      notes: "HUD FHIP Nonprofit Fair Housing Legal & Discrimination Advocacy Grantee",
      officialUrl: "https://www.hud.gov/program_offices/fair_housing_equal_opp/partners/FHIP",
    });
  }

  // 3. LA Housing & Community Investment Tenant Rights / Legal Aid Desks (Socrata)
  const laRes = await fetchJsonWithRetry<Array<Record<string, unknown>>>(
    "https://data.lacity.org/resource/29cn-rph9.json?$limit=45&$order=:id",
    { timeoutMs: 15000, retries: 2 }
  );
  laRes.forEach((r, idx) => {
    const name = cleanStr(r.facility_title, 190);
    if (!name) return;
    const loc = (r.location_1 ?? {}) as { human_address?: string };
    let parsedAddr: Record<string, string> = {};
    if (typeof loc.human_address === "string") {
      try {
        parsedAddr = JSON.parse(loc.human_address) as Record<string, string>;
      } catch {
        parsedAddr = {};
      }
    }
    const address = cleanStr(parsedAddr.address, 140);
    const city = cleanStr(parsedAddr.city, 80) ?? "Los Angeles";
    const zip = cleanStr(parsedAddr.zip, 10);
    const svcType = cleanStr(r.location_type, 50) ?? "Housing Center";
    const hours = cleanStr(r.hours_open, 120);
    const idSlug = `${toSlug(name).slice(0, 60)}-${idx}`;
    pushUnique({
      externalId: `la-hcid-${idSlug}`,
      canonicalKey: `cat09:provider:municipal:ca-la:${idSlug}`,
      parentCanonicalKeys: ["cat09:federal:hud-eviction-protection-14.537"],
      name,
      providerType: "municipal_housing_legal_office",
      sourceClassification: svcType.includes("NON-PROFIT") ? "nonprofit_community" : "government",
      state: "CA",
      city,
      zip,
      address,
      phone: formatUsPhone(r.phone),
      notes: `${svcType}${hours ? ` · Hours: ${hours}` : ""} — Tenant Rights & Family Legal Support`,
      officialUrl: "https://housing.lacity.gov/",
    });
  });

  fetchedCount = candidates.length;

  for (const p of candidates) {
    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId: p.externalId,
      payload: p,
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const resUpsert = await upsertServiceProvider(
      {
        canonicalKey: p.canonicalKey,
        sourceKey: SOURCE_KEY,
        externalId: p.externalId,
        parentCanonicalKeys: p.parentCanonicalKeys,
        primaryCategory: "09",
        name: p.name,
        providerType: p.providerType,
        sourceClassification: p.sourceClassification,
        status: "open",
        geography: {
          state: p.state,
          city: p.city,
          zip: p.zip,
          address: p.address,
        },
        phone: p.phone,
        notes: p.notes?.slice(0, 500),
        officialUrl: p.officialUrl,
        lastVerifiedAt: new Date(),
      },
      dryRun
    );

    if (resUpsert.action === "quarantined") errors.push(...resUpsert.errors);
    else if (resUpsert.action === "inserted") insertedCount += 1;
    else updatedCount += 1;
  }

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status: errors.length > 0 && insertedCount + updatedCount === 0 ? "failed" : "completed",
    fetchedCount,
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors: errors.slice(0, 20),
    durationMs: Date.now() - startedAt,
  };
}
