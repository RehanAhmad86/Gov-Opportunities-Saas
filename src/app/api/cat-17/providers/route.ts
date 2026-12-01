import { NextRequest, NextResponse } from "next/server";
import { Cat17ProvidersQuerySchema } from "@/lib/validation/cat17-query-params";
import { queryCat17Providers } from "@/services/cat17/community-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const parsed = Cat17ProvidersQuerySchema.parse({
      state: sp.get("state") ?? "",
      providerType: sp.get("providerType") ?? "",
      q: sp.get("q") ?? "",
      page: sp.get("page") ?? 1,
      limit: sp.get("limit") ?? 18,
    });

    const result = await queryCat17Providers(parsed);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[GET /api/cat-17/providers]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 17 community & OEM providers." },
      { status: 500 }
    );
  }
}

