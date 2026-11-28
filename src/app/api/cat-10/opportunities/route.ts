import { NextRequest, NextResponse } from "next/server";
import { parseCat10OpportunitiesQuery } from "@/lib/validation/cat10-query-params";
import { queryCat10Opportunities } from "@/services/cat10/business-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const raw: Record<string, string | undefined> = {};
    sp.forEach((value, key) => {
      raw[key] = value;
    });

    const filters = parseCat10OpportunitiesQuery(raw);
    const result = await queryCat10Opportunities(filters);

    return NextResponse.json({
      ok: true,
      filters,
      ...result,
    });
  } catch (err) {
    console.error("[GET /api/cat-10/opportunities]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 10 business funding programmes." },
      { status: 500 }
    );
  }
}
