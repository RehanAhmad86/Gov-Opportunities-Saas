import { NextRequest, NextResponse } from "next/server";
import { Cat05ProvidersQuerySchema } from "@/lib/validation/cat05-query-params";
import { queryCat05Providers } from "@/services/cat05/energy-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const parsed = Cat05ProvidersQuerySchema.parse({
      state: sp.get("state") ?? "",
      providerType: sp.get("providerType") ?? "",
      q: sp.get("q") ?? "",
      page: sp.get("page") ?? 1,
      limit: sp.get("limit") ?? 18,
    });

    const result = await queryCat05Providers(parsed);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[GET /api/cat-05/providers]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 05 energy and utility centers." },
      { status: 500 }
    );
  }
}
