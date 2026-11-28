import { NextRequest, NextResponse } from "next/server";
import { parseCat05OpportunitiesQuery } from "@/lib/validation/cat05-query-params";
import { queryCat05Opportunities } from "@/services/cat05/energy-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const raw: Record<string, string | undefined> = {};
    sp.forEach((value, key) => {
      raw[key] = value;
    });

    const filters = parseCat05OpportunitiesQuery(raw);
    const result = await queryCat05Opportunities(filters);

    return NextResponse.json({
      ok: true,
      filters,
      ...result,
    });
  } catch (err) {
    console.error("[GET /api/cat-05/opportunities]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 05 energy opportunities." },
      { status: 500 }
    );
  }
}
