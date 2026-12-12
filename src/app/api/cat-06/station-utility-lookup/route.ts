import { NextRequest, NextResponse } from "next/server";
import {
  attachCalculatorCookieIfNeeded,
  buildCalculatorLimitResponse,
  checkAndConsumeCalculatorRun,
} from "@/lib/auth/calculator-gate";
import { Cat06LocatorSchema } from "@/lib/validation/cat06-query-params";
import { queryCat06Opportunities } from "@/services/cat06/transportation-query.service";

interface ZippopotamResponse {
  places?: Array<{
    "place name"?: string;
    state?: string;
    "state abbreviation"?: string;
    latitude?: string;
    longitude?: string;
  }>;
}

interface NlrStationNearestRes {
  fuel_stations?: Array<{
    id?: number;
    station_name?: string;
    street_address?: string;
    city?: string;
    state?: string;
    zip?: string;
    ev_network?: string;
    ev_dc_fast_num?: number | null;
    ev_level2_evse_num?: number | null;
    distance?: number;
  }>;
}

interface NlrUtilityRatesRes {
  outputs?: {
    company_id?: string;
    utility_name?: string;
    residential?: number;
  };
}

export async function GET(request: NextRequest) {
  const rawZip = request.nextUrl.searchParams.get("zip") ?? "";
  try {
    const parsed = Cat06LocatorSchema.safeParse({ zip: rawZip });
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid 5-digit ZIP." },
        { status: 400 }
      );
    }

    const gate = await checkAndConsumeCalculatorRun(request);
    if (!gate.allowed) {
      return buildCalculatorLimitResponse(gate, request);
    }

    const zipRes = await fetch(
      `https://api.zippopotam.us/us/${encodeURIComponent(parsed.data.zip)}`,
      { signal: AbortSignal.timeout(8000) }
    );
    if (!zipRes.ok) {
      return NextResponse.json(
        { ok: false, error: `ZIP code ${parsed.data.zip} was not found.` },
        { status: 404 }
      );
    }

    const zipData = (await zipRes.json()) as ZippopotamResponse;
    const place = zipData.places?.[0];
    const lat = place?.latitude;
    const lon = place?.longitude;
    const state = place?.["state abbreviation"] ?? "";
    const city = place?.["place name"] ?? "";

    if (!lat || !lon || !state) {
      return NextResponse.json(
        { ok: false, error: "Could not resolve coordinates for this ZIP code." },
        { status: 422 }
      );
    }

    const apiKey = process.env.DATA_GOV_API_KEY?.trim() || "DEMO_KEY";

    const [stationsRes, utilityRes, stateMatches] = await Promise.all([
      fetch(
        `https://developer.nlr.gov/api/alt-fuel-stations/v1/nearest.json?api_key=${encodeURIComponent(
          apiKey
        )}&latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(
          lon
        )}&fuel_type=ELEC&access=public&status=E&limit=6&radius=25`,
        { signal: AbortSignal.timeout(10000) }
      ),
      fetch(
        `https://developer.nlr.gov/api/utility_rates/v3.json?api_key=${encodeURIComponent(
          apiKey
        )}&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`,
        { signal: AbortSignal.timeout(10000) }
      ),
      queryCat06Opportunities({ state, stateOnly: true, limit: 6, page: 1 }),
    ]);

    const stationsJson = stationsRes.ok
      ? ((await stationsRes.json()) as NlrStationNearestRes)
      : { fuel_stations: [] };
    const utilityJson = utilityRes.ok
      ? ((await utilityRes.json()) as NlrUtilityRatesRes)
      : { outputs: undefined };

    const res = NextResponse.json({
      ok: true,
      location: {
        zip: parsed.data.zip,
        city,
        state,
        stateName: place?.state ?? state,
      },
      utility: {
        companyId: utilityJson.outputs?.company_id ?? null,
        utilityName: utilityJson.outputs?.utility_name ?? null,
        residentialRatePerKwh:
          typeof utilityJson.outputs?.residential === "number"
            ? utilityJson.outputs.residential
            : null,
      },
      nearestStations: (stationsJson.fuel_stations ?? []).map((s) => ({
        id: s.id,
        name: s.station_name,
        address: s.street_address,
        city: s.city,
        state: s.state,
        zip: s.zip,
        network: s.ev_network ?? "Public",
        dcfcPorts: Number(s.ev_dc_fast_num ?? 0),
        level2Ports: Number(s.ev_level2_evse_num ?? 0),
        distanceMiles:
          typeof s.distance === "number" ? Number(s.distance.toFixed(1)) : null,
        url: s.id ? `https://afdc.energy.gov/stations/${s.id}` : "https://afdc.energy.gov/stations",
      })),
      stateProgrammes: stateMatches.items,
      calculatorRuns: gate.status,
    });
    return attachCalculatorCookieIfNeeded(res, gate, request);
  } catch (err) {
    console.error("[GET /api/cat-06/station-utility-lookup]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to look up nearby EV stations and utility." },
      { status: 500 }
    );
  }
}
