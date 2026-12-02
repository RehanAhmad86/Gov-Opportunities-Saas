import { NextRequest, NextResponse } from "next/server";
import { PellCalculatorSchema } from "@/lib/validation/calculators-params";
import { evaluate2026Pell } from "@/services/calculators/calculators.service";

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

    const result = await evaluate2026Pell(parsed);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[GET /api/calculators/pell]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to estimate 2026-2027 Pell Grant eligibility." },
      { status: 500 }
    );
  }
}
