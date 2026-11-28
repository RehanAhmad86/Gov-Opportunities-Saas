import { NextResponse, type NextRequest } from "next/server";
import { parseCat04OpportunitiesQuery } from "@/lib/validation/cat04-query-params";
import { queryCat04Opportunities } from "@/services/cat04/childcare-query.service";

export async function GET(request: NextRequest) {
  const raw = Object.fromEntries(request.nextUrl.searchParams.entries());

  try {
    const filters = parseCat04OpportunitiesQuery(raw);
    const data = await queryCat04Opportunities(filters);
    return NextResponse.json({ ok: true, filters, ...data });
  } catch (error) {
    console.error("[GET /api/cat-04/opportunities]", error);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 04 childcare and family programmes." },
      { status: 500 }
    );
  }
}
