import { NextRequest, NextResponse } from "next/server";
import { Cat13ProvidersQuerySchema } from "@/lib/validation/cat13-query-params";
import { queryCat13Providers } from "@/services/cat13/agriculture-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const parsed = Cat13ProvidersQuerySchema.parse({
      state: sp.get("state") ?? "",
      providerType: sp.get("providerType") ?? "",
      q: sp.get("q") ?? "",
      page: sp.get("page") ?? 1,
      limit: sp.get("limit") ?? 18,
    });

    const result = await queryCat13Providers(parsed);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[GET /api/cat-13/providers]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 13 USDA & state ag offices." },
      { status: 500 }
    );
  }
}
