import { NextRequest, NextResponse } from "next/server";
import { fetchBlsStateUiSnapshot } from "@/services/cat12/employment-query.service";

export async function GET(request: NextRequest) {
  const state = request.nextUrl.searchParams.get("state") ?? "CA";
  try {
    const snapshot = await fetchBlsStateUiSnapshot(state);
    return NextResponse.json({ ok: true, ...snapshot });
  } catch (err) {
    console.error("[GET /api/cat-12/bls-rates]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query live BLS unemployment rate snapshot." },
      { status: 500 }
    );
  }
}
