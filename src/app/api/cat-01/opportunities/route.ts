import { NextResponse, type NextRequest } from "next/server";
import { parseOpportunitiesQuery } from "@/lib/validation/cat01-query-params";
import { queryCat01Opportunities } from "@/services/cat01/opportunity-query.service";

export async function GET(request: NextRequest) {
  const raw = Object.fromEntries(request.nextUrl.searchParams.entries());

  try {
    const filters = parseOpportunitiesQuery(raw);
    const data = await queryCat01Opportunities(filters);
    return NextResponse.json({ ok: true, filters, ...data });
  } catch (error) {
    console.error("[GET /api/cat-01/opportunities]", error);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 01 opportunities." },
      { status: 500 }
    );
  }
}
