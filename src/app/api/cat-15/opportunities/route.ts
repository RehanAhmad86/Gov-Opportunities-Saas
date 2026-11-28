import { NextRequest, NextResponse } from "next/server";
import { parseCat15OpportunitiesQuery } from "@/lib/validation/cat15-query-params";
import { queryCat15Opportunities } from "@/services/cat15/senior-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const raw: Record<string, string | undefined> = {};
    sp.forEach((value, key) => {
      raw[key] = value;
    });

    const filters = parseCat15OpportunitiesQuery(raw);
    const result = await queryCat15Opportunities(filters);

    return NextResponse.json({
      ok: true,
      filters,
      ...result,
    });
  } catch (err) {
    console.error("[GET /api/cat-15/opportunities]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 15 senior & retirement programmes." },
      { status: 500 }
    );
  }
}
