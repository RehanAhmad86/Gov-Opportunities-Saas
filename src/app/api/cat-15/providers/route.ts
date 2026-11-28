import { NextRequest, NextResponse } from "next/server";
import { Cat15ProvidersQuerySchema } from "@/lib/validation/cat15-query-params";
import { queryCat15Providers } from "@/services/cat15/senior-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const parsed = Cat15ProvidersQuerySchema.parse({
      state: sp.get("state") ?? "",
      providerType: sp.get("providerType") ?? "",
      q: sp.get("q") ?? "",
      page: sp.get("page") ?? 1,
      limit: sp.get("limit") ?? 18,
    });

    const result = await queryCat15Providers(parsed);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[GET /api/cat-15/providers]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 15 aging & home health providers." },
      { status: 500 }
    );
  }
}
