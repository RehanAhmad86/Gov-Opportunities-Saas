import { NextRequest, NextResponse } from "next/server";
import { parseCat11OpportunitiesQuery } from "@/lib/validation/cat11-query-params";
import { queryCat11Opportunities } from "@/services/cat11/nonprofit-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const raw: Record<string, string | undefined> = {};
    sp.forEach((value, key) => {
      raw[key] = value;
    });

    const filters = parseCat11OpportunitiesQuery(raw);
    const result = await queryCat11Opportunities(filters);

    return NextResponse.json({
      ok: true,
      filters,
      ...result,
    });
  } catch (err) {
    console.error("[GET /api/cat-11/opportunities]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 11 nonprofit grants." },
      { status: 500 }
    );
  }
}
