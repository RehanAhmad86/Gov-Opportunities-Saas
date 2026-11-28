import { NextResponse, type NextRequest } from "next/server";
import { parseCat02OpportunitiesQuery } from "@/lib/validation/cat02-query-params";
import { queryCat02Opportunities } from "@/services/cat02/housing-query.service";

export async function GET(request: NextRequest) {
  const raw = Object.fromEntries(request.nextUrl.searchParams.entries());

  try {
    const filters = parseCat02OpportunitiesQuery(raw);
    const data = await queryCat02Opportunities(filters);
    return NextResponse.json({ ok: true, filters, ...data });
  } catch (error) {
    console.error("[GET /api/cat-02/opportunities]", error);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 02 housing opportunities." },
      { status: 500 }
    );
  }
}
