import { NextRequest, NextResponse } from "next/server";
import { Cat14AlertsQuerySchema } from "@/lib/validation/cat14-query-params";
import { queryCat14AlertsAndFunding } from "@/services/cat14/environment-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const parsed = Cat14AlertsQuerySchema.parse({
      agencySlug: sp.get("agencySlug") ?? "",
      q: sp.get("q") ?? "",
      page: sp.get("page") ?? 1,
      limit: sp.get("limit") ?? 12,
    });

    const result = await queryCat14AlertsAndFunding(parsed);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[GET /api/cat-14/alerts]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 14 alerts and funding." },
      { status: 500 }
    );
  }
}
