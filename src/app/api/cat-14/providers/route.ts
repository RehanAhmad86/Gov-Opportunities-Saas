import { NextRequest, NextResponse } from "next/server";
import { Cat14ProvidersQuerySchema } from "@/lib/validation/cat14-query-params";
import { queryCat14Providers } from "@/services/cat14/environment-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const parsed = Cat14ProvidersQuerySchema.parse({
      state: sp.get("state") ?? "",
      providerType: sp.get("providerType") ?? "",
      q: sp.get("q") ?? "",
      page: sp.get("page") ?? 1,
      limit: sp.get("limit") ?? 18,
    });

    const result = await queryCat14Providers(parsed);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[GET /api/cat-14/providers]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 14 water utilities & env agencies." },
      { status: 500 }
    );
  }
}
