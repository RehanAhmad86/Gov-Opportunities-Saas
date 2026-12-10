import { NextRequest, NextResponse } from "next/server";
import {
  attachCalculatorCookieIfNeeded,
  buildCalculatorLimitResponse,
  checkAndConsumeCalculatorRun,
} from "@/lib/auth/calculator-gate";
import { fetchBlsStateUiSnapshot } from "@/services/cat12/employment-query.service";

export async function GET(request: NextRequest) {
  const state = request.nextUrl.searchParams.get("state") ?? "CA";
  try {
    const gate = await checkAndConsumeCalculatorRun(request);
    if (!gate.allowed) {
      return buildCalculatorLimitResponse(gate, request);
    }

    const snapshot = await fetchBlsStateUiSnapshot(state);
    const res = NextResponse.json({
      ok: true,
      ...snapshot,
      calculatorRuns: gate.status,
    });
    return attachCalculatorCookieIfNeeded(res, gate, request);
  } catch (err) {
    console.error("[GET /api/cat-12/bls-rates]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query live BLS unemployment rate snapshot." },
      { status: 500 }
    );
  }
}
