import { NextResponse, type NextRequest } from "next/server";
import { Cat02ProvidersQuerySchema } from "@/lib/validation/cat02-query-params";
import { queryCat02Providers } from "@/services/cat02/housing-query.service";

export async function GET(request: NextRequest) {
  const raw = Object.fromEntries(request.nextUrl.searchParams.entries());

  try {
    const parsed = Cat02ProvidersQuerySchema.parse(raw);
    const data = await queryCat02Providers(parsed);
    return NextResponse.json({ ok: true, ...data });
  } catch (error) {
    console.error("[GET /api/cat-02/providers]", error);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 02 PHAs and counseling agencies." },
      { status: 500 }
    );
  }
}
