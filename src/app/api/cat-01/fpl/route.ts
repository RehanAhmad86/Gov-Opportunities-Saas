import { NextResponse, type NextRequest } from "next/server";
import {
  attachCalculatorCookieIfNeeded,
  buildCalculatorLimitResponse,
  checkAndConsumeCalculatorRun,
} from "@/lib/auth/calculator-gate";
import { FplQuerySchema } from "@/lib/validation/cat01-query-params";
import { calculateCat01Fpl } from "@/services/cat01/support-data.service";

export async function GET(request: NextRequest) {
  const raw = Object.fromEntries(request.nextUrl.searchParams.entries());

  try {
    const parsed = FplQuerySchema.parse(raw);
    const gate = await checkAndConsumeCalculatorRun(request);
    if (!gate.allowed) {
      return buildCalculatorLimitResponse(gate, request);
    }

    const result = await calculateCat01Fpl({
      state: parsed.state,
      householdSize: parsed.householdSize,
      annualIncomeUsd: parsed.incomeUsd ?? null,
    });
    const res = NextResponse.json({
      ok: true,
      ...result,
      calculatorRuns: gate.status,
    });
    return attachCalculatorCookieIfNeeded(res, gate, request);
  } catch (error) {
    console.error("[GET /api/cat-01/fpl]", error);
    return NextResponse.json(
      { ok: false, error: "Failed to compute 2026 FPL thresholds." },
      { status: 500 }
    );
  }
}
