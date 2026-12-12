import { US_STATES_AND_DC } from "@/config/geography/us-states";
import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import {
  buildShortSummary,
  sanitizeHtmlToText,
  toSlug,
} from "@/lib/validation/sanitize-html";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import type {
  AssistanceType,
  CanonicalListingInput,
  QuarantineError,
  SyncSourceResult,
} from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "nlr_afdc_laws_cat06";
const VALID_STATES = new Set(US_STATES_AND_DC.map((s) => s.code));

interface AfdcCategory {
  code?: string;
  title?: string;
  category_type?: string;
}

interface AfdcType {
  code?: string;
  title?: string;
}

interface AfdcReference {
  url?: string;
  description?: string;
}

interface AfdcLawRow {
  id?: number;
  state?: string;
  title?: string;
  text?: string;
  plaintext?: string;
  agency?: string;
  status?: string;
  is_recent?: boolean;
  types?: AfdcType[];
  categories?: AfdcCategory[];
  references?: AfdcReference[];
}

interface AfdcLawsRes {
  result?: AfdcLawRow[];
}

function classifyAfdcRow(row: AfdcLawRow): {
  subsection: string;
  assistanceType: AssistanceType;
  incentiveFormat: string;
  modes: string[];
  level: "federal" | "state";
} {
  const titleLower = (row.title ?? "").toLowerCase();
  const catCodes = new Set((row.categories ?? []).map((c) => c.code ?? ""));
  const typeCodes = new Set((row.types ?? []).map((t) => t.code ?? ""));

  let subsection = "ev_tax_credits_state_rebates";
  if (/e-bike|ebike|bicycle|micromobility|scooter/i.test(titleLower)) {
    subsection = "vehicle_micromobility_incentives";
  } else if (
    catCodes.has("STATION") ||
    /charg|evse|supply equipment|make-ready|time-of-use|tou rate/i.test(titleLower)
  ) {
    subsection = "home_charger_charging_infrastructure";
  } else if (
    catCodes.has("TRANS") ||
    /school bus|heavy-duty|truck|fleet|drayage|transit/i.test(titleLower)
  ) {
    subsection = "clean_vehicle_fleet_incentives";
  }

  let assistanceType: AssistanceType = "rebate";
  let incentiveFormat = "point_of_sale_rebate";
  if (catCodes.has("GNT") || /\bgrant\b/i.test(titleLower)) {
    assistanceType = "grant";
    incentiveFormat = "fleet_grant_or_rebate";
  } else if (catCodes.has("LOAN") || /\bloan\b/i.test(titleLower)) {
    assistanceType = "loan";
    incentiveFormat = "fleet_grant_or_rebate";
  } else if (catCodes.has("TAX") || /tax credit|tax exemption/i.test(titleLower)) {
    assistanceType = "tax_credit";
    incentiveFormat = "state_tax_credit";
  } else if (typeCodes.has("UTILITY") || /utility|time-of-use/i.test(titleLower)) {
    assistanceType = "rebate";
    incentiveFormat =
      /time-of-use|off-peak/i.test(titleLower)
        ? "tou_charging_rate_discount"
        : "utility_evse_rebate";
  } else if (catCodes.has("EXEM") || /hov|exemption|inspection/i.test(titleLower)) {
    incentiveFormat = "registration_or_hov_exemption";
  }

  const modes: string[] = [];
  if (subsection === "home_charger_charging_infrastructure") {
    modes.push("home_level2_evse", "commercial_dcfc_evse");
  } else if (subsection === "clean_vehicle_fleet_incentives") {
    modes.push("medium_heavy_duty_fleet", "school_bus_or_transit_bus");
  } else if (subsection === "vehicle_micromobility_incentives") {
    modes.push("e_bike_or_cargo_ebike");
  } else {
    modes.push("new_bev", "used_bev", "phev");
  }

  const level = row.state === "US" ? "federal" : "state";
  return { subsection, assistanceType, incentiveFormat, modes, level };
}

export async function syncNlrAfdcLawsCat06(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  const apiKey = process.env.DATA_GOV_API_KEY?.trim() || "DEMO_KEY";

  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const url =
    `https://developer.nlr.gov/api/transportation-incentives-laws/v1.json` +
    `?api_key=${encodeURIComponent(apiKey)}&technology=ELEC&limit=250`;

  const res = await fetchJsonWithRetry<AfdcLawsRes>(url, { timeoutMs: 25000 });
  const rawRows = res.result ?? [];

  // Filter strictly to active/non-repealed incentives across valid US states (excluding expired federal tax credits 30D/25E/45W/30C handled explicitly in curated_cat06)
  const candidates = rawRows
    .filter((r) => {
      if (!r.id || !r.title) return false;
      const st = (r.state ?? "").trim().toUpperCase();
      if (st !== "US" && !VALID_STATES.has(st)) return false;
      const statusLower = (r.status ?? "").toLowerCase();
      if (statusLower === "repealed" || statusLower === "expired") return false;
      const types = new Set((r.types ?? []).map((t) => t.code ?? ""));
      const catIncentives = (r.categories ?? []).some(
        (c) => c.category_type === "incentive"
      );
      if (
        !catIncentives &&
        !types.has("STATEINC") &&
        !types.has("UTILITY") &&
        !types.has("INC")
      ) {
        return false;
      }
      if (/30D|25E|45W|30C/i.test(r.title) && st === "US") return false;
      return true;
    })
    .sort((a, b) => (a.id ?? 0) - (b.id ?? 0))
    .slice(0, 80);

  for (const row of candidates) {
    const id = Number(row.id);
    const st = (row.state ?? "US").trim().toUpperCase();
    const title = sanitizeHtmlToText(row.title ?? "") ?? `AFDC Incentive #${id}`;
    const bodyText = sanitizeHtmlToText(row.plaintext ?? row.text ?? "") ?? "";
    const department =
      sanitizeHtmlToText(row.agency ?? "") ||
      (st === "US" ? "U.S. DOE AFDC" : `${st} State / Utility EV Program`);

    const afdcUrl = `https://afdc.energy.gov/laws/${id}`;
    const refUrl = row.references?.find(
      (ref) => ref.url && ref.url.startsWith("https://")
    )?.url;

    const extId = `afdc-${id}`;
    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId: extId,
      payload: {
        id,
        state: st,
        title,
        agency: department,
        status: row.status,
        text: bodyText.slice(0, 600),
      },
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const { subsection, assistanceType, incentiveFormat, modes, level } =
      classifyAfdcRow(row);
    const isUtility = (row.types ?? []).some((t) => t.code === "UTILITY");

    const listing: CanonicalListingInput = {
      canonicalKey: `cat06:afdc:${id}`,
      slug: `${st.toLowerCase()}-${toSlug(title).slice(0, 64)}-afdc-${id}`,
      sourceKey: SOURCE_KEY,
      externalId: extId,
      fieldOwnership: "api_authoritative",
      primaryCategory: "06",
      subsection,
      tags: ["nlr-afdc", isUtility ? "utility-ev-rebate" : "state-ev-incentive", `state-${st.toLowerCase()}`],
      entityType: "programme",
      sourceClassification: "government",
      title,
      summary: buildShortSummary(bodyText) ?? `${title} (${st}).`,
      description: bodyText || undefined,
      department,
      geography: {
        country: "US",
        scope: st === "US" ? "nationwide" : isUtility ? "utility_territory" : "state",
        states: [st === "US" ? "ALL" : st],
        level,
      },
      audienceTypes:
        subsection === "clean_vehicle_fleet_incentives"
          ? ["business", "nonprofit"]
          : ["individual", "homeowner", "business"],
      assistanceType,
      isLoanNotGrant: assistanceType === "loan",
      benefitAmount: {
        displayText: isUtility
          ? "Electric utility EV / charger rebate"
          : `${st === "US" ? "Federal" : st} clean transportation incentive`,
        kind: "variable",
      },
      dates: { isOngoing: true, renewalPeriod: "ongoing" },
      status: "ongoing",
      officialApplicationUrl: refUrl ?? afdcUrl,
      officialSourceUrl: afdcUrl,
      keyFacts: [{ label: "AFDC Law ID", value: `#${id}` }],
      categorySpecificData: {
        subsection,
        incentiveFormat,
        afdcLawId: id,
        eligibleVehiclesOrModes: modes,
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    };

    const upRes = await upsertCanonicalOpportunity(listing, dryRun);
    if (upRes.action === "quarantined") errors.push(...upRes.errors);
    else if (upRes.action === "inserted") insertedCount += 1;
    else updatedCount += 1;
  }

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status: "completed",
    fetchedCount: candidates.length,
    unchangedSkipped,
    insertedCount,
    updatedCount,
    needsReviewCount: 0,
    quarantinedCount: errors.length,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
