import { NextResponse, type NextRequest } from "next/server";
import { Cat04AlertsQuerySchema } from "@/lib/validation/cat04-query-params";
import { queryCat04AlertsAndFunding } from "@/services/cat04/childcare-query.service";

export async function GET(request: NextRequest) {
  const raw = Object.fromEntries(request.nextUrl.searchParams.entries());

  try {
    const parsed = Cat04AlertsQuerySchema.parse(raw);
    const data = await queryCat04AlertsAndFunding(parsed);
    return NextResponse.json({ ok: true, ...data });
  } catch (error) {
    console.error("[GET /api/cat-04/alerts]", error);
    return NextResponse.json(
      { ok: false, error: "Failed to load Category 04 policy alerts and funding history." },
      { status: 500 }
    );
  }
}
