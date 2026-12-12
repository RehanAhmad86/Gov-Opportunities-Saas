import { NextRequest, NextResponse } from "next/server";
import { Cat10AlertsQuerySchema } from "@/lib/validation/cat10-query-params";
import { queryCat10AlertsAndFunding } from "@/services/cat10/business-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const parsed = Cat10AlertsQuerySchema.parse({
      agencySlug: sp.get("agencySlug") ?? "",
      q: sp.get("q") ?? "",
      page: sp.get("page") ?? 1,
      limit: sp.get("limit") ?? 12,
    });

    const result = await queryCat10AlertsAndFunding(parsed);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[GET /api/cat-10/alerts]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 10 alerts and funding." },
      { status: 500 }
    );
  }
}
