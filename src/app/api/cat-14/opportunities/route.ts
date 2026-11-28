import { NextRequest, NextResponse } from "next/server";
import { parseCat14OpportunitiesQuery } from "@/lib/validation/cat14-query-params";
import { queryCat14Opportunities } from "@/services/cat14/environment-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const raw: Record<string, string | undefined> = {};
    sp.forEach((value, key) => {
      raw[key] = value;
    });

    const filters = parseCat14OpportunitiesQuery(raw);
    const result = await queryCat14Opportunities(filters);

    return NextResponse.json({
      ok: true,
      filters,
      ...result,
    });
  } catch (err) {
    console.error("[GET /api/cat-14/opportunities]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 14 environmental listings." },
      { status: 500 }
    );
  }
}
