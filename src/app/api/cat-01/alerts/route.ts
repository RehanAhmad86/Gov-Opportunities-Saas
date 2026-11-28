import { NextResponse, type NextRequest } from "next/server";
import { AlertsQuerySchema } from "@/lib/validation/cat01-query-params";
import { queryCat01AlertsAndFunding } from "@/services/cat01/support-data.service";

export async function GET(request: NextRequest) {
  const raw = Object.fromEntries(request.nextUrl.searchParams.entries());

  try {
    const parsed = AlertsQuerySchema.parse(raw);
    const data = await queryCat01AlertsAndFunding(parsed);
    return NextResponse.json({ ok: true, ...data });
  } catch (error) {
    console.error("[GET /api/cat-01/alerts]", error);
    return NextResponse.json(
      { ok: false, error: "Failed to load Category 01 policy alerts and funding history." },
      { status: 500 }
    );
  }
}
