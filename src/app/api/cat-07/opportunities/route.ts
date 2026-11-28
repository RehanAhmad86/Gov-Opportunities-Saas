import { NextRequest, NextResponse } from "next/server";
import { parseCat07OpportunitiesQuery } from "@/lib/validation/cat07-query-params";
import { queryCat07Opportunities } from "@/services/cat07/education-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const raw: Record<string, string | undefined> = {};
    sp.forEach((value, key) => {
      raw[key] = value;
    });

    const filters = parseCat07OpportunitiesQuery(raw);
    const result = await queryCat07Opportunities(filters);

    return NextResponse.json({
      ok: true,
      filters,
      ...result,
    });
  } catch (err) {
    console.error("[GET /api/cat-07/opportunities]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 07 education programmes." },
      { status: 500 }
    );
  }
}
