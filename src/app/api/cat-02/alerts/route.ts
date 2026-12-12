import { NextResponse, type NextRequest } from "next/server";
import { Cat02AlertsQuerySchema } from "@/lib/validation/cat02-query-params";
import { queryCat02AlertsAndFunding } from "@/services/cat02/housing-query.service";

export async function GET(request: NextRequest) {
  const raw = Object.fromEntries(request.nextUrl.searchParams.entries());

  try {
    const parsed = Cat02AlertsQuerySchema.parse(raw);
    const data = await queryCat02AlertsAndFunding(parsed);
    return NextResponse.json({ ok: true, ...data });
  } catch (error) {
    console.error("[GET /api/cat-02/alerts]", error);
    return NextResponse.json(
      { ok: false, error: "Failed to load Category 02 policy alerts and funding history." },
      { status: 500 }
    );
  }
}
