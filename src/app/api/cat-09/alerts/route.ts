import { NextRequest, NextResponse } from "next/server";
import { Cat09AlertsQuerySchema } from "@/lib/validation/cat09-query-params";
import { queryCat09AlertsAndFunding } from "@/services/cat09/legal-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const parsed = Cat09AlertsQuerySchema.parse({
      agencySlug: sp.get("agencySlug") ?? "",
      q: sp.get("q") ?? "",
      page: sp.get("page") ?? 1,
      limit: sp.get("limit") ?? 12,
    });

    const result = await queryCat09AlertsAndFunding(parsed);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[GET /api/cat-09/alerts]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 09 alerts and funding." },
      { status: 500 }
    );
  }
}
