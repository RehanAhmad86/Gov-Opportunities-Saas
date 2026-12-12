import { NextResponse, type NextRequest } from "next/server";
import {
  parseResearchQueryParams,
  queryResearchOpportunities,
} from "@/services/research/research-query.service";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const raw: Record<string, string | undefined> = {};
    sp.forEach((value, key) => {
      raw[key] = value;
    });

    const filters = parseResearchQueryParams(raw);
    const result = await queryResearchOpportunities(filters);
    return NextResponse.json(result, {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (error) {
    console.error("[GET /api/research]", error);
    return NextResponse.json(
      { ok: false, error: "Failed to query active research funding calls." },
      { status: 500 }
    );
  }
}
