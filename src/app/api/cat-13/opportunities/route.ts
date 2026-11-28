import { NextRequest, NextResponse } from "next/server";
import { parseCat13OpportunitiesQuery } from "@/lib/validation/cat13-query-params";
import { queryCat13Opportunities } from "@/services/cat13/agriculture-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const raw: Record<string, string | undefined> = {};
    sp.forEach((value, key) => {
      raw[key] = value;
    });

    const filters = parseCat13OpportunitiesQuery(raw);
    const result = await queryCat13Opportunities(filters);

    return NextResponse.json({
      ok: true,
      filters,
      ...result,
    });
  } catch (err) {
    console.error("[GET /api/cat-13/opportunities]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 13 agriculture & rural listings." },
      { status: 500 }
    );
  }
}
