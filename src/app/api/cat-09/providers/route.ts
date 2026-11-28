import { NextRequest, NextResponse } from "next/server";
import { Cat09ProvidersQuerySchema } from "@/lib/validation/cat09-query-params";
import { queryCat09Providers } from "@/services/cat09/legal-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const parsed = Cat09ProvidersQuerySchema.parse({
      state: sp.get("state") ?? "",
      providerType: sp.get("providerType") ?? "",
      q: sp.get("q") ?? "",
      page: sp.get("page") ?? 1,
      limit: sp.get("limit") ?? 18,
    });

    const result = await queryCat09Providers(parsed);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[GET /api/cat-09/providers]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 09 legal providers." },
      { status: 500 }
    );
  }
}
