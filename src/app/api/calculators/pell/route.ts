import { NextRequest, NextResponse } from "next/server";
import {
  attachCalculatorCookieIfNeeded,
  buildCalculatorLimitResponse,
  checkAndConsumeCalculatorRun,
} from "@/lib/auth/calculator-gate";
import { PellCalculatorSchema } from "@/lib/validation/calculators-params";
import { evaluate2026Pell } from "@/services/calculators/calculators.service";
import { lookupCollegeScorecard } from "@/services/cat07/scorecard-lookup.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const parsed = PellCalculatorSchema.parse({
      state: sp.get("state") ?? "CA",
      householdSize: sp.get("householdSize") ?? 3,
      familyAgiUsd: sp.get("familyAgiUsd") ?? 38000,
      isSingleParent: sp.get("isSingleParent") ?? "false",
      enrollmentIntensity: sp.get("enrollmentIntensity") ?? "full_time",
    });
    const includeScorecard = sp.get("includeScorecard") === "1";
    const schoolQuery = sp.get("q") ?? "";

    const gate = await checkAndConsumeCalculatorRun(request);
    if (!gate.allowed) {
      return buildCalculatorLimitResponse(gate, request);
    }

    const [result, scorecard] = await Promise.all([
      evaluate2026Pell(parsed),
      includeScorecard
        ? lookupCollegeScorecard({
            state: parsed.state,
            q: schoolQuery,
          }).catch(() => null)
        : Promise.resolve(null),
    ]);

    const res = NextResponse.json({
      ok: true,
      ...result,
      ...(scorecard && scorecard.ok ? { schools: scorecard.schools } : {}),
      calculatorRuns: gate.status,
    });
    return attachCalculatorCookieIfNeeded(res, gate, request);
  } catch (err) {
    console.error("[GET /api/calculators/pell]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to estimate 2026-2027 Pell Grant eligibility." },
      { status: 500 }
    );
  }
}
