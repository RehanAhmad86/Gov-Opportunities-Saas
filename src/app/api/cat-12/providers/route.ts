import { NextRequest, NextResponse } from "next/server";
import { Cat12ProvidersQuerySchema } from "@/lib/validation/cat12-query-params";
import { queryCat12Providers } from "@/services/cat12/employment-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const parsed = Cat12ProvidersQuerySchema.parse({
      state: sp.get("state") ?? "",
      providerType: sp.get("providerType") ?? "",
      q: sp.get("q") ?? "",
      page: sp.get("page") ?? 1,
      limit: sp.get("limit") ?? 18,
    });

    const result = await queryCat12Providers(parsed);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[GET /api/cat-12/providers]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 12 UI agencies & bonding coordinators." },
      { status: 500 }
    );
  }
}
