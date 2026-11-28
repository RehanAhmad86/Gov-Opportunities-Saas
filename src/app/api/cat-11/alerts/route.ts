import { NextRequest, NextResponse } from "next/server";
import { Cat11AlertsQuerySchema } from "@/lib/validation/cat11-query-params";
import { queryCat11AlertsAndFunding } from "@/services/cat11/nonprofit-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const parsed = Cat11AlertsQuerySchema.parse({
      agencySlug: sp.get("agencySlug") ?? "",
      q: sp.get("q") ?? "",
      page: sp.get("page") ?? 1,
      limit: sp.get("limit") ?? 12,
    });

    const result = await queryCat11AlertsAndFunding(parsed);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[GET /api/cat-11/alerts]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 11 alerts and funding." },
      { status: 500 }
    );
  }
}
