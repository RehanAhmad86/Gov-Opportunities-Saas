import { NextRequest, NextResponse } from "next/server";
import { parseCat09OpportunitiesQuery } from "@/lib/validation/cat09-query-params";
import { queryCat09Opportunities } from "@/services/cat09/legal-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const raw: Record<string, string | undefined> = {};
    sp.forEach((value, key) => {
      raw[key] = value;
    });

    const filters = parseCat09OpportunitiesQuery(raw);
    const result = await queryCat09Opportunities(filters);

    return NextResponse.json({
      ok: true,
      filters,
      ...result,
    });
  } catch (err) {
    console.error("[GET /api/cat-09/opportunities]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 09 legal assistance programmes." },
      { status: 500 }
    );
  }
}
