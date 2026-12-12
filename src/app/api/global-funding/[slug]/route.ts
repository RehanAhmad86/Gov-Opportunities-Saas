import { NextResponse, type NextRequest } from "next/server";
import { getGlobalFundingBySlug } from "@/services/global-funding/global-funding-query.service";

export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/global-funding/[slug]">
) {
  try {
    const { slug } = await ctx.params;
    const trimmed = slug.trim();
    if (!trimmed || trimmed.length > 140) {
      return NextResponse.json(
        { ok: false, error: "Invalid global funding slug." },
        { status: 400 }
      );
    }

    const item = await getGlobalFundingBySlug(trimmed);
    if (!item) {
      return NextResponse.json(
        { ok: false, error: "Global funding notice not found." },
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
    console.error("[GET /api/global-funding/[slug]]", error);
    return NextResponse.json(
      { ok: false, error: "Failed to load global funding details." },
      { status: 500 }
    );
  }
}
