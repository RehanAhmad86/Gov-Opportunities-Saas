import { NextRequest, NextResponse } from "next/server";
import {
  attachCalculatorCookieIfNeeded,
  buildCalculatorLimitResponse,
  checkAndConsumeCalculatorRun,
} from "@/lib/auth/calculator-gate";
import { Cat16GidsScreenerSchema } from "@/lib/validation/cat16-query-params";
import { evaluateCat16GidsAndScreener } from "@/services/cat16/disability-veterans-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const parsed = Cat16GidsScreenerSchema.parse({
      state: sp.get("state") ?? "TX",
      schoolQuery: sp.get("schoolQuery") ?? "university",
      track: sp.get("track") ?? "veteran",
      vaRatingPct: sp.get("vaRatingPct") ?? 50,
      disabilityOnsetAge: sp.get("disabilityOnsetAge") ?? 35,
      monthlyEarningsUsd: sp.get("monthlyEarningsUsd") ?? 1200,
      isBlind: sp.get("isBlind") ?? undefined,
    });

    const gate = await checkAndConsumeCalculatorRun(request);
    if (!gate.allowed) {
      return buildCalculatorLimitResponse(gate, request);
    }

    const result = await evaluateCat16GidsAndScreener({
      ...parsed,
      fetchLiveGids: true,
    });
    const res = NextResponse.json({
      ok: true,
      ...result,
      calculatorRuns: gate.status,
    });
    return attachCalculatorCookieIfNeeded(res, gate, request);
  } catch (err) {
    console.error("[GET /api/cat-16/gids-screener]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to evaluate Category 16 screener and VA GIDS institutions." },
      { status: 500 }
    );
  }
}
