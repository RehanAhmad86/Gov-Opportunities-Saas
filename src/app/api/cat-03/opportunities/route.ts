import { NextResponse, type NextRequest } from "next/server";
import { parseCat03OpportunitiesQuery } from "@/lib/validation/cat03-query-params";
import { queryCat03Opportunities } from "@/services/cat03/healthcare-query.service";

export async function GET(request: NextRequest) {
  const raw = Object.fromEntries(request.nextUrl.searchParams.entries());

  try {
    const filters = parseCat03OpportunitiesQuery(raw);
    const data = await queryCat03Opportunities(filters);
    return NextResponse.json({ ok: true, filters, ...data });
  } catch (error) {
    console.error("[GET /api/cat-03/opportunities]", error);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 03 healthcare programmes." },
      { status: 500 }
    );
  }
}
