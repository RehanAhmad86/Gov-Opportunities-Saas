import { NextResponse, type NextRequest } from "next/server";
import { parseRfpQueryParams, queryRfps } from "@/services/rfps/rfp-query.service";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const raw: Record<string, string | undefined> = {};
    sp.forEach((value, key) => {
      raw[key] = value;
    });

    const filters = parseRfpQueryParams(raw);
    const result = await queryRfps(filters);
    return NextResponse.json(result, {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (error) {
    console.error("[GET /api/rfps]", error);
    return NextResponse.json(
      { ok: false, error: "Failed to query federal RFPs." },
      { status: 500 }
    );
  }
}
