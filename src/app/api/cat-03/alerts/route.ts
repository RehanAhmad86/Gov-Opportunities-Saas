import { NextResponse, type NextRequest } from "next/server";
import { Cat03AlertsQuerySchema } from "@/lib/validation/cat03-query-params";
import { queryCat03AlertsAndFunding } from "@/services/cat03/healthcare-query.service";

export async function GET(request: NextRequest) {
  const raw = Object.fromEntries(request.nextUrl.searchParams.entries());

  try {
    const parsed = Cat03AlertsQuerySchema.parse(raw);
    const data = await queryCat03AlertsAndFunding(parsed);
    return NextResponse.json({ ok: true, ...data });
  } catch (error) {
    console.error("[GET /api/cat-03/alerts]", error);
    return NextResponse.json(
      { ok: false, error: "Failed to load Category 03 policy alerts and funding history." },
      { status: 500 }
    );
  }
}
