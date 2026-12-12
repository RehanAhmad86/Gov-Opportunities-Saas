import { NextRequest, NextResponse } from "next/server";
import { Cat06AlertsQuerySchema } from "@/lib/validation/cat06-query-params";
import { queryCat06AlertsAndFunding } from "@/services/cat06/transportation-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const parsed = Cat06AlertsQuerySchema.parse({
      agencySlug: sp.get("agencySlug") ?? "",
      q: sp.get("q") ?? "",
      page: sp.get("page") ?? 1,
      limit: sp.get("limit") ?? 12,
    });

    const result = await queryCat06AlertsAndFunding(parsed);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[GET /api/cat-06/alerts]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 06 alerts and funding." },
      { status: 500 }
    );
  }
}
