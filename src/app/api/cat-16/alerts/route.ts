import { NextRequest, NextResponse } from "next/server";
import { Cat16AlertsQuerySchema } from "@/lib/validation/cat16-query-params";
import { queryCat16AlertsAndFunding } from "@/services/cat16/disability-veterans-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const parsed = Cat16AlertsQuerySchema.parse({
      agencySlug: sp.get("agencySlug") ?? "",
      q: sp.get("q") ?? "",
      page: sp.get("page") ?? 1,
      limit: sp.get("limit") ?? 12,
    });

    const result = await queryCat16AlertsAndFunding(parsed);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[GET /api/cat-16/alerts]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 16 VA/SSA notices and ALN funding." },
      { status: 500 }
    );
  }
}
