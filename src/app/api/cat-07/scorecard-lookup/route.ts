import { NextRequest, NextResponse } from "next/server";
import {
  attachCalculatorCookieIfNeeded,
  buildCalculatorLimitResponse,
  checkAndConsumeCalculatorRun,
} from "@/lib/auth/calculator-gate";
import { normalizeUsStateFilter } from "@/config/geography/us-states";
import { Cat07ScorecardQuerySchema } from "@/lib/validation/cat07-query-params";
import { lookupCollegeScorecard } from "@/services/cat07/scorecard-lookup.service";

export async function GET(request: NextRequest) {
  const rawState = request.nextUrl.searchParams.get("state") ?? "";
  const rawQ = request.nextUrl.searchParams.get("q") ?? "";
  try {
    const parsed = Cat07ScorecardQuerySchema.parse({ state: rawState, q: rawQ });
    const stateCode = normalizeUsStateFilter(parsed.state);
    if (!stateCode && !parsed.q) {
      return NextResponse.json(
        { ok: false, error: "Select a state or enter a college name." },
        { status: 400 }
      );
    }

    const gate = await checkAndConsumeCalculatorRun(request);
    if (!gate.allowed) {
      return buildCalculatorLimitResponse(gate, request);
    }

    const result = await lookupCollegeScorecard({ state: rawState, q: rawQ });
    if (!result.ok) {
      const errRes = NextResponse.json(
        { ok: false, error: result.error, calculatorRuns: gate.status },
        { status: result.status }
      );
      return attachCalculatorCookieIfNeeded(errRes, gate, request);
    }

    const res = NextResponse.json({
      ok: true,
      totalMatches: result.totalMatches,
      schools: result.schools,
      stateAidProgrammes: result.stateAidProgrammes,
      calculatorRuns: gate.status,
    });
    return attachCalculatorCookieIfNeeded(res, gate, request);
  } catch (err) {
    console.error("[GET /api/cat-07/scorecard-lookup]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query U.S. Dept. of Education College Scorecard." },
      { status: 500 }
    );
  }
}
