import { NextRequest, NextResponse } from "next/server";
import { Cat15AlertsQuerySchema } from "@/lib/validation/cat15-query-params";
import { queryCat15AlertsAndFunding } from "@/services/cat15/senior-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const parsed = Cat15AlertsQuerySchema.parse({
      agencySlug: sp.get("agencySlug") ?? "",
      q: sp.get("q") ?? "",
      page: sp.get("page") ?? 1,
      limit: sp.get("limit") ?? 12,
    });

    const result = await queryCat15AlertsAndFunding(parsed);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[GET /api/cat-15/alerts]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 15 SSA/ACL/CMS alerts and ALN funding." },
      { status: 500 }
    );
  }
}
