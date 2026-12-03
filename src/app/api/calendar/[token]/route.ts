import { NextResponse, type NextRequest } from "next/server";
import {
  buildAuthRequestContext,
  handleAuthRouteError,
} from "@/lib/auth/route-helpers";
import { generateUserCalendarIcsFeed } from "@/services/exports/ics-feed.service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const cleanToken = decodeURIComponent(token || "").replace(/\.ics$/i, "");
    const ctx = buildAuthRequestContext(request);
    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL?.trim() ||
      ctx.originUrl ||
      "http://localhost:3000";

    const ics = await generateUserCalendarIcsFeed(cleanToken, baseUrl);

    return new NextResponse(ics, {
      status: 200,
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": 'inline; filename="findgovaid-deadlines.ics"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
