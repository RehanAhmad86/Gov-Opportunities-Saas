import { NextRequest, NextResponse } from "next/server";
import { Cat12AlertsQuerySchema } from "@/lib/validation/cat12-query-params";
import { queryCat12AlertsAndFunding } from "@/services/cat12/employment-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const parsed = Cat12AlertsQuerySchema.parse({
      agencySlug: sp.get("agencySlug") ?? "",
      q: sp.get("q") ?? "",
      page: sp.get("page") ?? 1,
      limit: sp.get("limit") ?? 12,
    });

    const result = await queryCat12AlertsAndFunding(parsed);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[GET /api/cat-12/alerts]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 12 alerts and funding." },
      { status: 500 }
    );
  }
}
