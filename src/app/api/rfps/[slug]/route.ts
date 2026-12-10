import { NextResponse, type NextRequest } from "next/server";
import { getRfpBySlug } from "@/services/rfps/rfp-query.service";

export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/rfps/[slug]">
) {
  try {
    const { slug } = await ctx.params;
    const trimmed = slug.trim();
    if (!trimmed || trimmed.length > 140) {
      return NextResponse.json(
        { ok: false, error: "Invalid RFP slug." },
        { status: 400 }
      );
    }

    const item = await getRfpBySlug(trimmed);
    if (!item) {
      return NextResponse.json(
        { ok: false, error: "RFP not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { ok: true, item },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=900",
        },
      }
    );
  } catch (error) {
    console.error("[GET /api/rfps/[slug]]", error);
    return NextResponse.json(
      { ok: false, error: "Failed to load RFP details." },
      { status: 500 }
    );
  }
}
