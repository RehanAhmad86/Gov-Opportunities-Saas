import { STATE_ENV_PORTALS } from "@/config/geography/state-env-portals";
import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { sanitizeHtmlToText, smartTitleCase } from "@/lib/validation/sanitize-html";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertServiceProvider } from "@/services/ingestion/lib/upsert-provider";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "cat14_providers";

const WATERSHED_PWS_STATES = ["CA", "TX", "AZ", "CO", "NV", "UT", "NY", "FL", "WA", "OR"];

interface EnvirofactsPwsRow {
  pwsid?: string;
  pws_name?: string;
  city_name?: string;
  state_code?: string;
  zip_code?: string;
  address_line1?: string;
  phone_number?: string;
  population_served_count?: number;
  org_name?: string;
}

function formatUsPhone(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  let digits = raw.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("1")) digits = digits.slice(1);
  if (digits.length < 10) return undefined;
  digits = digits.slice(0, 10);
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
}

export async function syncCat14Providers(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const records: Array<{
    canonicalKey: string;
    externalId: string;
    parentCanonicalKeys: string[];
    name: string;
    providerType: string;
    sourceClassification: "government" | "nonprofit_community";
    state: string;
    city?: string;
    zip?: string;
    address?: string;
    phone?: string;
    notes: string;
    officialUrl: string;
  }> = [
    ...STATE_ENV_PORTALS.map((st) => ({
      canonicalKey: `cat14:provider:state-env:${st.state}`,
      externalId: `cat14-state-env-${st.state.toLowerCase()}`,
      parentCanonicalKeys: [
        `cat14:state-env:${st.state}`,
        "cat14:federal:epa-brownfields-66.818",
      ],
      name: st.agencyName,
      providerType: "state_env_srf_agency",
      sourceClassification: "government" as const,
      state: st.state,
      city: st.city,
      phone: st.phone,
      notes: `Administers ${st.stateName} Clean/Drinking Water SRF (66.458/66.468), Brownfields cleanup, and state sustainability grants${st.hasStateGreenBank ? " + State Green Bank financing" : ""}.`,
      officialUrl: st.envPortalUrl,
    })),
    {
      canonicalKey: "cat14:provider:nfwf-hq",
      externalId: "cat14-nfwf-hq",
      parentCanonicalKeys: ["cat14:nonprofit:nfwf-conservation-rfps"],
      name: "National Fish and Wildlife Foundation (NFWF) — National Grantmaking Office",
      providerType: "conservation_funder_hub",
      sourceClassification: "nonprofit_community",
      state: "DC",
      city: "Washington",
      phone: "202-857-0166",
      notes: "Administers Coastal Resilience Fund, Urban Waters, and watershed restoration grant RFPs.",
      officialUrl: "https://www.nfwf.org/programs",
    },
    {
      canonicalKey: "cat14:provider:usbr-watersmart-hub",
      externalId: "cat14-usbr-watersmart-hub",
      parentCanonicalKeys: ["cat14:federal:usbr-watersmart-15.507"],
      name: "U.S. Bureau of Reclamation — WaterSMART Western Region Hub",
      providerType: "conservation_funder_hub",
      sourceClassification: "government",
      state: "CO",
      city: "Denver",
      phone: "303-445-3000",
      notes: "17 Western Reclamation states Water & Energy Efficiency Grants (ALN 15.507).",
      officialUrl: "https://www.usbr.gov/watersmart/",
    },
  ];

  // Fetch active Public Community Water Systems (CWS) from EPA Envirofacts API
  const seenPwsids = new Set<string>();
  for (const st of WATERSHED_PWS_STATES) {
    try {
      const url = `https://data.epa.gov/efservice/WATER_SYSTEM/STATE_CODE/${st}/PWS_TYPE_CODE/CWS/PWS_ACTIVITY_CODE/A/ROWS/0:7/JSON`;
      const rows = await fetchJsonWithRetry<EnvirofactsPwsRow[]>(url, {
        timeoutMs: 12000,
        retries: 1,
        delayAfterMs: 150,
      });

      for (const row of rows ?? []) {
        const pwsid = row.pwsid?.trim();
        const rawName = sanitizeHtmlToText(row.pws_name)?.trim();
        if (!pwsid || !rawName || seenPwsids.has(pwsid)) continue;
        seenPwsids.add(pwsid);

        const city = row.city_name ? smartTitleCase(row.city_name.trim()) : undefined;
        const pop =
          typeof row.population_served_count === "number" &&
          row.population_served_count > 0
            ? ` · Serves ~${row.population_served_count.toLocaleString("en-US")}`
            : "";

        records.push({
          canonicalKey: `cat14:provider:pws:${pwsid}`,
          externalId: `cat14-pws-${pwsid}`,
          parentCanonicalKeys: [
            "cat14:federal:epa-watersense-rebate-finder",
            `cat14:state-env:${st}`,
          ],
          name: `${smartTitleCase(rawName)} (${pwsid})`,
          providerType: "public_water_utility",
          sourceClassification: "government",
          state: st,
          city,
          zip: row.zip_code?.trim().slice(0, 10) || undefined,
          address: row.address_line1 ? smartTitleCase(row.address_line1.trim()) : undefined,
          phone: formatUsPhone(row.phone_number),
          notes: `EPA Envirofacts active Community Water System (PWSID ${pwsid}${pop}). Check WaterSense Rebate Finder for local toilet/turf/irrigation rebates.`,
          officialUrl: "https://lookforwatersense.epa.gov/rebates/",
        });
      }
    } catch {
      // resilient skip if EPA Envirofacts throttles one state
    }
  }

  for (const rec of records) {
    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId: rec.externalId,
      payload: rec,
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const resUpsert = await upsertServiceProvider(
      {
        canonicalKey: rec.canonicalKey,
        sourceKey: SOURCE_KEY,
        externalId: rec.externalId,
        parentCanonicalKeys: rec.parentCanonicalKeys,
        primaryCategory: "14",
        name: rec.name,
        providerType: rec.providerType,
        sourceClassification: rec.sourceClassification,
        status: "open",
        geography: {
          state: rec.state,
          city: rec.city,
          zip: rec.zip,
          address: rec.address,
        },
        phone: rec.phone,
        notes: rec.notes,
        officialUrl: rec.officialUrl,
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
    fetchedCount: records.length,
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors: errors.slice(0, 20),
    durationMs: Date.now() - startedAt,
  };
}
