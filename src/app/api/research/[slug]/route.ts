import { NextResponse, type NextRequest } from "next/server";
import { getResearchBySlug } from "@/services/research/research-query.service";

export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/research/[slug]">
) {
  try {
    const { slug } = await ctx.params;
    const trimmed = slug.trim();
    if (!trimmed || trimmed.length > 140) {
      return NextResponse.json(
        { ok: false, error: "Invalid research opportunity slug." },
        { status: 400 }
      );
    }

    const item = await getResearchBySlug(trimmed);
    if (!item) {
      return NextResponse.json(
        { ok: false, error: "Research opportunity not found." },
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
    console.error("[GET /api/research/[slug]]", error);
    return NextResponse.json(
      { ok: false, error: "Failed to load research opportunity details." },
      { status: 500 }
    );
  }
}
