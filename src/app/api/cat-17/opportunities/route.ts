import { NextRequest, NextResponse } from "next/server";
import { parseCat17OpportunitiesQuery } from "@/lib/validation/cat17-query-params";
import { queryCat17Opportunities } from "@/services/cat17/community-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const raw: Record<string, string | undefined> = {};
    sp.forEach((value, key) => {
      raw[key] = value;
    });

    const filters = parseCat17OpportunitiesQuery(raw);
    const result = await queryCat17Opportunities(filters);

    return NextResponse.json({
      ok: true,
      filters,
      ...result,
    });
  } catch (err) {
    console.error("[GET /api/cat-17/opportunities]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 17 disaster, 211 & community listings." },
      { status: 500 }
    );
  }
}

