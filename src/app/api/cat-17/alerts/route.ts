import { NextRequest, NextResponse } from "next/server";
import { Cat17AlertsQuerySchema } from "@/lib/validation/cat17-query-params";
import { queryCat17AlertsAndFunding } from "@/services/cat17/community-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const parsed = Cat17AlertsQuerySchema.parse({
      agencySlug: sp.get("agencySlug") ?? "",
      q: sp.get("q") ?? "",
      page: sp.get("page") ?? 1,
      limit: sp.get("limit") ?? 12,
    });

    const result = await queryCat17AlertsAndFunding(parsed);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[GET /api/cat-17/alerts]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 17 FEMA/FCC/CPSC alerts and ALNs." },
      { status: 500 }
    );
  }
}

