import { NextResponse, type NextRequest } from "next/server";
import {
  hasPaidPlanAccess,
  redactOpportunityDetail,
} from "@/lib/auth/content-access";
import { getCurrentUser } from "@/lib/auth/session";
import { getCat01OpportunityBySlug } from "@/services/cat01/opportunity-query.service";

export async function GET(
  request: NextRequest,
  ctx: RouteContext<"/api/cat-01/opportunities/[slug]">
) {
  try {
    const { slug } = await ctx.params;
    const trimmed = slug.trim();
    if (!trimmed || trimmed.length > 160) {
      return NextResponse.json(
        { ok: false, error: "Invalid opportunity slug." },
        { status: 400 }
      );
    }

    const detail = await getCat01OpportunityBySlug(trimmed);
    if (!detail) {
      return NextResponse.json(
        { ok: false, error: "Listing not found." },
        { status: 404 }
      );
    }

    const user = (await getCurrentUser(request))?.user ?? null;
    const isPaid = hasPaidPlanAccess(user);
    return NextResponse.json({
      ok: true,
      item: redactOpportunityDetail(detail),
      isLockedPreview: false,
      isPaid,
    });
  } catch (error) {
    console.error("[GET /api/cat-01/opportunities/[slug]]", error);
    return NextResponse.json(
      { ok: false, error: "Failed to load opportunity details." },
      { status: 500 }
    );
  }
}
