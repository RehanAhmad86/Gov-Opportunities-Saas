import { NextRequest, NextResponse } from "next/server";
import { Cat07ProvidersQuerySchema } from "@/lib/validation/cat07-query-params";
import { queryCat07Providers } from "@/services/cat07/education-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const parsed = Cat07ProvidersQuerySchema.parse({
      state: sp.get("state") ?? "",
      providerType: sp.get("providerType") ?? "",
      q: sp.get("q") ?? "",
      page: sp.get("page") ?? 1,
      limit: sp.get("limit") ?? 18,
    });

    const result = await queryCat07Providers(parsed);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[GET /api/cat-07/providers]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 07 Title IV colleges." },
      { status: 500 }
    );
  }
}
