import { NextRequest, NextResponse } from "next/server";
import { Cat05AlertsQuerySchema } from "@/lib/validation/cat05-query-params";
import { queryCat05AlertsAndFunding } from "@/services/cat05/energy-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const parsed = Cat05AlertsQuerySchema.parse({
      agencySlug: sp.get("agencySlug") ?? "",
      q: sp.get("q") ?? "",
      page: sp.get("page") ?? 1,
      limit: sp.get("limit") ?? 12,
    });

    const result = await queryCat05AlertsAndFunding(parsed);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[GET /api/cat-05/alerts]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 05 alerts and funding." },
      { status: 500 }
    );
  }
}
