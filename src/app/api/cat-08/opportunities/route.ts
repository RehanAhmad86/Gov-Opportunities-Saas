import { NextRequest, NextResponse } from "next/server";
import { parseCat08OpportunitiesQuery } from "@/lib/validation/cat08-query-params";
import { queryCat08Opportunities } from "@/services/cat08/training-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const raw: Record<string, string | undefined> = {};
    sp.forEach((value, key) => {
      raw[key] = value;
    });

    const filters = parseCat08OpportunitiesQuery(raw);
    const result = await queryCat08Opportunities(filters);

    return NextResponse.json({
      ok: true,
      filters,
      ...result,
    });
  } catch (err) {
    console.error("[GET /api/cat-08/opportunities]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 08 training programmes." },
      { status: 500 }
    );
  }
}
