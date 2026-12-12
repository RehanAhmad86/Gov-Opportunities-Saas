import { NextResponse, type NextRequest } from "next/server";
import {
  parseGlobalFundingQueryParams,
  queryGlobalFundingOpportunities,
} from "@/services/global-funding/global-funding-query.service";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const raw: Record<string, string | undefined> = {};
    sp.forEach((value, key) => {
      raw[key] = value;
    });

    const filters = parseGlobalFundingQueryParams(raw);
    const result = await queryGlobalFundingOpportunities(filters);
    return NextResponse.json(result, {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (error) {
    console.error("[GET /api/global-funding]", error);
    return NextResponse.json(
      { ok: false, error: "Failed to query active global funding notices." },
      { status: 500 }
    );
  }
}
