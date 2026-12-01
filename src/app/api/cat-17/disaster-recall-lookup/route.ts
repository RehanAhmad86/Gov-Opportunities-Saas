import { NextRequest, NextResponse } from "next/server";
import { Cat17DisasterRecallLookupSchema } from "@/lib/validation/cat17-query-params";
import { lookupCat17DisasterAndRecalls } from "@/services/cat17/community-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const parsed = Cat17DisasterRecallLookupSchema.parse({
      state: sp.get("state") ?? "FL",
      county: sp.get("county") ?? "",
      recallProduct: sp.get("recallProduct") ?? "smoke",
    });

    const result = await lookupCat17DisasterAndRecalls({
      ...parsed,
      fetchLiveExternal: true,
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[GET /api/cat-17/disaster-recall-lookup]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to look up OpenFEMA declarations or CPSC recalls." },
      { status: 500 }
    );
  }
}

