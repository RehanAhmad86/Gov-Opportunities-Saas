import { NextRequest, NextResponse } from "next/server";
import { parseCat16OpportunitiesQuery } from "@/lib/validation/cat16-query-params";
import { queryCat16Opportunities } from "@/services/cat16/disability-veterans-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const raw: Record<string, string | undefined> = {};
    sp.forEach((value, key) => {
      raw[key] = value;
    });

    const filters = parseCat16OpportunitiesQuery(raw);
    const result = await queryCat16Opportunities(filters);

    return NextResponse.json({
      ok: true,
      filters,
      ...result,
    });
  } catch (err) {
    console.error("[GET /api/cat-16/opportunities]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 16 disability & veteran programmes." },
      { status: 500 }
    );
  }
}
