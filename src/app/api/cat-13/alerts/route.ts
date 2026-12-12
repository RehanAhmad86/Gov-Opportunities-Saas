import { NextRequest, NextResponse } from "next/server";
import { Cat13AlertsQuerySchema } from "@/lib/validation/cat13-query-params";
import { queryCat13AlertsAndFunding } from "@/services/cat13/agriculture-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const parsed = Cat13AlertsQuerySchema.parse({
      agencySlug: sp.get("agencySlug") ?? "",
      q: sp.get("q") ?? "",
      page: sp.get("page") ?? 1,
      limit: sp.get("limit") ?? 12,
    });

    const result = await queryCat13AlertsAndFunding(parsed);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[GET /api/cat-13/alerts]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 13 alerts and funding." },
      { status: 500 }
    );
  }
}
