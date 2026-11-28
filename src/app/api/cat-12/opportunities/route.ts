import { NextRequest, NextResponse } from "next/server";
import { parseCat12OpportunitiesQuery } from "@/lib/validation/cat12-query-params";
import { queryCat12Opportunities } from "@/services/cat12/employment-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const raw: Record<string, string | undefined> = {};
    sp.forEach((value, key) => {
      raw[key] = value;
    });

    const filters = parseCat12OpportunitiesQuery(raw);
    const result = await queryCat12Opportunities(filters);

    return NextResponse.json({
      ok: true,
      filters,
      ...result,
    });
  } catch (err) {
    console.error("[GET /api/cat-12/opportunities]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 12 employment & UI programmes." },
      { status: 500 }
    );
  }
}
