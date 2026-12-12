import { NextRequest, NextResponse } from "next/server";
import { Cat07AlertsQuerySchema } from "@/lib/validation/cat07-query-params";
import { queryCat07AlertsAndFunding } from "@/services/cat07/education-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const parsed = Cat07AlertsQuerySchema.parse({
      agencySlug: sp.get("agencySlug") ?? "",
      q: sp.get("q") ?? "",
      page: sp.get("page") ?? 1,
      limit: sp.get("limit") ?? 12,
    });

    const result = await queryCat07AlertsAndFunding(parsed);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[GET /api/cat-07/alerts]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 07 alerts and funding." },
      { status: 500 }
    );
  }
}
