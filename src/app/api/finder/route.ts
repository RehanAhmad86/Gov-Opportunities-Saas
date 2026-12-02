import { NextRequest, NextResponse } from "next/server";
import { parseFinderQuery } from "@/lib/validation/platform-query-params";
import { queryCrossCategoryFinder } from "@/services/platform/discovery-hub.service";

export async function GET(request: NextRequest) {
  try {
    const raw = Object.fromEntries(request.nextUrl.searchParams.entries());
    const filters = parseFinderQuery(raw);
    const data = await queryCrossCategoryFinder(filters);
    return NextResponse.json({ ok: true, filters, ...data });
  } catch (err) {
    console.error("[GET /api/finder]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to run cross-category aid matcher." },
      { status: 500 }
    );
  }
}
