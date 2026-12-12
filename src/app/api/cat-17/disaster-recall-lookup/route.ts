import { NextRequest, NextResponse } from "next/server";
import {
  attachCalculatorCookieIfNeeded,
  buildCalculatorLimitResponse,
  checkAndConsumeCalculatorRun,
} from "@/lib/auth/calculator-gate";
import { Cat17DisasterRecallLookupSchema } from "@/lib/validation/cat17-query-params";
import { fetchBlsStateUiSnapshot } from "@/services/cat12/employment-query.service";
import { lookupCat17DisasterAndRecalls } from "@/services/cat17/community-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const parsed = Cat17DisasterRecallLookupSchema.parse({
      state: sp.get("state") ?? "FL",
      county: sp.get("county") ?? "",
      recallProduct: sp.get("recallProduct") ?? "smoke",
    });
    const includeBls = sp.get("includeBls") === "1";

    const gate = await checkAndConsumeCalculatorRun(request);
    if (!gate.allowed) {
      return buildCalculatorLimitResponse(gate, request);
    }

    const [result, blsSnapshot] = await Promise.all([
      lookupCat17DisasterAndRecalls({
        ...parsed,
        fetchLiveExternal: true,
      }),
      includeBls
        ? fetchBlsStateUiSnapshot(parsed.state).catch(() => null)
        : Promise.resolve(null),
    ]);

    const res = NextResponse.json({
      ok: true,
      ...result,
      ...(blsSnapshot ? { blsSnapshot } : {}),
      calculatorRuns: gate.status,
    });
    return attachCalculatorCookieIfNeeded(res, gate, request);
  } catch (err) {
    console.error("[GET /api/cat-17/disaster-recall-lookup]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to look up OpenFEMA declarations or CPSC recalls." },
      { status: 500 }
    );
  }
}

