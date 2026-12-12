import { US_STATES_AND_DC } from "@/config/geography/us-states";
import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { sanitizeHtmlToText, smartTitleCase } from "@/lib/validation/sanitize-html";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertServiceProvider } from "@/services/ingestion/lib/upsert-provider";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "cat06_providers";

const VALID_STATE_CODES = new Set(US_STATES_AND_DC.map((s) => s.code));
const TARGET_STATES = ["CA", "NY", "TX", "FL", "WA", "CO", "PA", "MA"];

interface NlrStation {
  id?: number;
  station_name?: string;
  street_address?: string;
  city?: string;
  state?: string;
  zip?: string;
  station_phone?: string;
  ev_network?: string;
  ev_dc_fast_num?: number | null;
  ev_level2_evse_num?: number | null;
  ev_connector_types?: string[];
  access_days_time?: string;
}

interface NlrStationsRes {
  fuel_stations?: NlrStation[];
}

function normalizePhone(raw: unknown): string | undefined {
  if (typeof raw !== "string" && typeof raw !== "number") return undefined;
  const digits = String(raw).replace(/\D/g, "");
  const ten = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  if (ten.length !== 10) return undefined;
  return `${ten.slice(0, 3)}-${ten.slice(3, 6)}-${ten.slice(6)}`;
}

export async function syncCat06Providers(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  const apiKey = process.env.DATA_GOV_API_KEY?.trim() || "DEMO_KEY";

  let fetchedCount = 0;
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  for (const st of TARGET_STATES) {
    const url =
      `https://developer.nlr.gov/api/alt-fuel-stations/v1.json` +
      `?api_key=${encodeURIComponent(apiKey)}&fuel_type=ELEC&access=public&status=E&ev_charging_level=dc_fast&state=${st}&limit=25`;

    const res = await fetchJsonWithRetry<NlrStationsRes>(url, {
      timeoutMs: 20000,
      delayAfterMs: 150,
    });
    const rows = (res.fuel_stations ?? []).sort(
      (a, b) => (a.id ?? 0) - (b.id ?? 0)
    );
    fetchedCount += rows.length;

    for (const s of rows) {
      const id = Number(s.id);
      const rawName = sanitizeHtmlToText(s.station_name ?? "");
      const stateCode = (s.state ?? st).trim().toUpperCase();
      if (!id || !rawName || !VALID_STATE_CODES.has(stateCode)) continue;

      const address = sanitizeHtmlToText(s.street_address ?? "") || undefined;
      const city = sanitizeHtmlToText(s.city ?? "") || undefined;
      const zip = (s.zip ?? "").trim().slice(0, 10) || undefined;
      if (!address && !city && !zip) continue;

      const network = sanitizeHtmlToText(s.ev_network ?? "") || "Public EV Network";
      const dcfcCount = Number(s.ev_dc_fast_num ?? 0);
      const l2Count = Number(s.ev_level2_evse_num ?? 0);
      const connectors = (s.ev_connector_types ?? []).join(", ");
      const notes = [
        network,
        dcfcCount > 0 ? `${dcfcCount} DC Fast ports` : null,
        l2Count > 0 ? `${l2Count} Level 2 ports` : null,
        connectors ? `Connectors: ${connectors}` : null,
      ]
        .filter(Boolean)
        .join(" · ")
        .slice(0, 240);

      const extId = `nlr-evse:${id}`;
      const stage = await checkAndStageRawPayload({
        sourceKey: SOURCE_KEY,
        externalId: extId,
        payload: {
          id,
          name: rawName,
          state: stateCode,
          city,
          zip,
          network,
          dcfcCount,
        },
        mapperVersion: MAPPER_VERSION,
        dryRun,
      });

      if (!stage.shouldProcess) {
        unchangedSkipped += 1;
        continue;
      }

      const upRes = await upsertServiceProvider(
        {
          canonicalKey: `cat06:station:${id}`,
          sourceKey: SOURCE_KEY,
          externalId: extId,
          parentCanonicalKeys: ["cat06:federal:nevi-charging"],
          primaryCategory: "06",
          name: smartTitleCase(rawName),
          providerType: "Public DC Fast Charging Station",
          sourceClassification: "government",
          status: "open",
          geography: { country: "US", state: stateCode, city, zip, address },
          phone: normalizePhone(s.station_phone),
          officialUrl: `https://afdc.energy.gov/stations/${id}`,
          notes,
          lastVerifiedAt: new Date(),
        },
        dryRun
      );

      if (upRes.action === "quarantined") errors.push(...upRes.errors);
      else if (upRes.action === "inserted") insertedCount += 1;
      else updatedCount += 1;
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
