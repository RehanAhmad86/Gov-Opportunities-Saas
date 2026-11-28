import { NextRequest, NextResponse } from "next/server";
import { Cat11ProvidersQuerySchema } from "@/lib/validation/cat11-query-params";
import { queryCat11Providers } from "@/services/cat11/nonprofit-query.service";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  try {
    const parsed = Cat11ProvidersQuerySchema.parse({
      state: sp.get("state") ?? "",
      providerType: sp.get("providerType") ?? "",
      q: sp.get("q") ?? "",
      page: sp.get("page") ?? 1,
      limit: sp.get("limit") ?? 18,
    });

    const result = await queryCat11Providers(parsed);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[GET /api/cat-11/providers]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 11 990 foundation funders." },
      { status: 500 }
    );
  }
}
