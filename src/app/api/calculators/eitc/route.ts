import { NextRequest, NextResponse } from "next/server";
import { EitcCalculatorSchema } from "@/lib/validation/calculators-params";
import { evaluate2026Eitc } from "@/services/calculators/calculators.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const earnedRaw = Number(sp.get("earnedIncomeUsd") ?? 22000);
    const agiRaw = sp.get("agiUsd");
    const parsed = EitcCalculatorSchema.parse({
      filingStatus: sp.get("filingStatus") ?? "single",
      qualifyingChildren: sp.get("qualifyingChildren") ?? 1,
      earnedIncomeUsd: Number.isFinite(earnedRaw) ? earnedRaw : 22000,
      agiUsd: agiRaw !== null && agiRaw !== "" ? Number(agiRaw) : undefined,
      investmentIncomeUsd: sp.get("investmentIncomeUsd") ?? 0,
    });

    const result = evaluate2026Eitc(parsed);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[GET /api/calculators/eitc]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to compute 2026 IRS EITC estimate." },
      { status: 500 }
    );
  }
}
