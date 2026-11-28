import { NextRequest, NextResponse } from "next/server";
import { parseCat06OpportunitiesQuery } from "@/lib/validation/cat06-query-params";
import { queryCat06Opportunities } from "@/services/cat06/transportation-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const raw: Record<string, string | undefined> = {};
    sp.forEach((value, key) => {
      raw[key] = value;
    });

    const filters = parseCat06OpportunitiesQuery(raw);
    const result = await queryCat06Opportunities(filters);

    return NextResponse.json({
      ok: true,
      filters,
      ...result,
    });
  } catch (err) {
    console.error("[GET /api/cat-06/opportunities]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 06 EV & transit incentives." },
      { status: 500 }
    );
  }
}
