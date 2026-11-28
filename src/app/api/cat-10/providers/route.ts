import { NextRequest, NextResponse } from "next/server";
import { Cat10ProvidersQuerySchema } from "@/lib/validation/cat10-query-params";
import { queryCat10Providers } from "@/services/cat10/business-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const parsed = Cat10ProvidersQuerySchema.parse({
      state: sp.get("state") ?? "",
      providerType: sp.get("providerType") ?? "",
      q: sp.get("q") ?? "",
      page: sp.get("page") ?? 1,
      limit: sp.get("limit") ?? 18,
    });

    const result = await queryCat10Providers(parsed);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[GET /api/cat-10/providers]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 10 business centers & disaster zones." },
      { status: 500 }
    );
  }
}
