import { NextRequest, NextResponse } from "next/server";
import { Cat16ProvidersQuerySchema } from "@/lib/validation/cat16-query-params";
import { queryCat16Providers } from "@/services/cat16/disability-veterans-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const parsed = Cat16ProvidersQuerySchema.parse({
      state: sp.get("state") ?? "",
      providerType: sp.get("providerType") ?? "",
      q: sp.get("q") ?? "",
      page: sp.get("page") ?? 1,
      limit: sp.get("limit") ?? 18,
    });

    const result = await queryCat16Providers(parsed);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[GET /api/cat-16/providers]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 16 veteran & disability providers." },
      { status: 500 }
    );
  }
}
