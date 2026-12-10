import { NextRequest, NextResponse } from "next/server";
import {
  attachCalculatorCookieIfNeeded,
  buildCalculatorLimitResponse,
  checkAndConsumeCalculatorRun,
} from "@/lib/auth/calculator-gate";
import { Cat05UtilityLookupSchema } from "@/lib/validation/cat05-query-params";
import { queryCat05Opportunities } from "@/services/cat05/energy-query.service";

interface ZippopotamPlace {
  "place name"?: string;
  state?: string;
  "state abbreviation"?: string;
  latitude?: string;
  longitude?: string;
}

interface ZippopotamResponse {
  "post code"?: string;
  places?: ZippopotamPlace[];
}

interface NlrUtilityRatesResponse {
  outputs?: {
    company_id?: string;
    utility_name?: string;
    utility_info?: Array<{ company_id?: string; utility_name?: string }>;
    residential?: number;
    commercial?: number;
    industrial?: number;
  };
  errors?: string[];
}

export async function GET(request: NextRequest) {
  const rawZip = request.nextUrl.searchParams.get("zip") ?? "";
  try {
    const parsed = Cat05UtilityLookupSchema.safeParse({ zip: rawZip });
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid U.S. ZIP code." },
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
    const nlrUrl =
      `https://developer.nlr.gov/api/utility_rates/v3.json` +
      `?api_key=${encodeURIComponent(apiKey)}&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`;

    const nlrRes = await fetch(nlrUrl, { signal: AbortSignal.timeout(10000) });
    if (!nlrRes.ok) {
      return NextResponse.json(
        { ok: false, error: "NLR Utility Rates API did not respond as expected." },
        { status: 502 }
      );
    }

    const nlrData = (await nlrRes.json()) as NlrUtilityRatesResponse;
    const stateMatches = await queryCat05Opportunities({
      state,
      stateOnly: true,
      limit: 6,
      page: 1,
    });

    return attachCalculatorCookieIfNeeded(
      NextResponse.json({
        ok: true,
        location: {
          zip: parsed.data.zip,
          city,
          state,
          stateName: place?.state ?? state,
          latitude: Number(lat),
          longitude: Number(lon),
        },
        utility: {
          companyId: nlrData.outputs?.company_id ?? null,
          utilityName: nlrData.outputs?.utility_name ?? null,
          utilities: nlrData.outputs?.utility_info ?? [],
          residentialRatePerKwh:
            typeof nlrData.outputs?.residential === "number"
              ? nlrData.outputs.residential
              : null,
          commercialRatePerKwh:
            typeof nlrData.outputs?.commercial === "number"
              ? nlrData.outputs.commercial
              : null,
        },
        stateProgrammes: stateMatches.items,
        calculatorRuns: gate.status,
      }),
      gate,
      request
    );
  } catch (err) {
    console.error("[GET /api/cat-05/utility-lookup]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to resolve local electric utility." },
      { status: 500 }
    );
  }
}
