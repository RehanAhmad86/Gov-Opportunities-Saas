import { NextResponse, type NextRequest } from "next/server";
import { Cat03ProvidersQuerySchema } from "@/lib/validation/cat03-query-params";
import { queryCat03Providers } from "@/services/cat03/healthcare-query.service";

export async function GET(request: NextRequest) {
  const raw = Object.fromEntries(request.nextUrl.searchParams.entries());

  try {
    const parsed = Cat03ProvidersQuerySchema.parse(raw);
    const data = await queryCat03Providers(parsed);
    return NextResponse.json({ ok: true, ...data });
  } catch (error) {
    console.error("[GET /api/cat-03/providers]", error);
    return NextResponse.json(
      { ok: false, error: "Failed to query Category 03 clinics and treatment centers." },
      { status: 500 }
    );
  }
}
