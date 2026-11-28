import { NextRequest, NextResponse } from "next/server";
import { Cat06ProvidersQuerySchema } from "@/lib/validation/cat06-query-params";
import { queryCat06Providers } from "@/services/cat06/transportation-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const parsed = Cat06ProvidersQuerySchema.parse({
      state: sp.get("state") ?? "",
      providerType: sp.get("providerType") ?? "",
      q: sp.get("q") ?? "",
      page: sp.get("page") ?? 1,
      limit: sp.get("limit") ?? 18,
    });

    const result = await queryCat06Providers(parsed);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[GET /api/cat-06/providers]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 06 EV stations." },
      { status: 500 }
    );
  }
}
