import { NextRequest, NextResponse } from "next/server";
import { Cat08ProvidersQuerySchema } from "@/lib/validation/cat08-query-params";
import { queryCat08Providers } from "@/services/cat08/training-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const parsed = Cat08ProvidersQuerySchema.parse({
      state: sp.get("state") ?? "",
      providerType: sp.get("providerType") ?? "",
      q: sp.get("q") ?? "",
      page: sp.get("page") ?? 1,
      limit: sp.get("limit") ?? 18,
    });

    const result = await queryCat08Providers(parsed);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[GET /api/cat-08/providers]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 08 training providers and AJCs." },
      { status: 500 }
    );
  }
}
