import { NextResponse, type NextRequest } from "next/server";
import { ProvidersQuerySchema } from "@/lib/validation/cat01-query-params";
import { queryCat01Providers } from "@/services/cat01/support-data.service";

export async function GET(request: NextRequest) {
  const raw = Object.fromEntries(request.nextUrl.searchParams.entries());

  try {
    const parsed = ProvidersQuerySchema.parse(raw);
    const data = await queryCat01Providers(parsed);
    return NextResponse.json({ ok: true, ...data });
  } catch (error) {
    console.error("[GET /api/cat-01/providers]", error);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 01 service providers." },
      { status: 500 }
    );
  }
}
