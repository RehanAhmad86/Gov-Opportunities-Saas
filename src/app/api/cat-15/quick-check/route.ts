import { NextRequest, NextResponse } from "next/server";
import {
  attachCalculatorCookieIfNeeded,
  buildCalculatorLimitResponse,
  checkAndConsumeCalculatorRun,
} from "@/lib/auth/calculator-gate";
import { Cat15QuickCheckSchema } from "@/lib/validation/cat15-query-params";
import { evaluateSeniorQuickCheck } from "@/services/cat15/senior-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const parsed = Cat15QuickCheckSchema.parse({
      state: sp.get("state") ?? "CA",
      taxYear: sp.get("taxYear") ?? 2026,
      age: sp.get("age") ?? 66,
      householdSize: sp.get("householdSize") ?? 1,
      annualMagiUsd: sp.get("annualMagiUsd") ?? 24000,
      filingStatus: sp.get("filingStatus") ?? "single",
      housingStatus: sp.get("housingStatus") ?? "homeowner",
      bothSpouses65Plus: sp.get("bothSpouses65Plus") ?? undefined,
    });

    const gate = await checkAndConsumeCalculatorRun(request);
    if (!gate.allowed) {
      return buildCalculatorLimitResponse(gate, request);
    }

    const result = await evaluateSeniorQuickCheck(parsed);
    const res = NextResponse.json({
      ok: true,
      ...result,
      calculatorRuns: gate.status,
    });
    return attachCalculatorCookieIfNeeded(res, gate, request);
  } catch (err) {
    console.error("[GET /api/cat-15/quick-check]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to compute Category 15 senior eligibility quick-check." },
      { status: 500 }
    );
  }
}
