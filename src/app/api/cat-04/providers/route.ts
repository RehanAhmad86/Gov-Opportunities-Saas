import { NextResponse, type NextRequest } from "next/server";
import { Cat04ProvidersQuerySchema } from "@/lib/validation/cat04-query-params";
import { queryCat04Providers } from "@/services/cat04/childcare-query.service";

export async function GET(request: NextRequest) {
  const raw = Object.fromEntries(request.nextUrl.searchParams.entries());

  try {
    const parsed = Cat04ProvidersQuerySchema.parse(raw);
    const data = await queryCat04Providers(parsed);
    return NextResponse.json({ ok: true, ...data });
  } catch (error) {
    console.error("[GET /api/cat-04/providers]", error);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 04 childcare centers and meal sites." },
      { status: 500 }
    );
  }
}
