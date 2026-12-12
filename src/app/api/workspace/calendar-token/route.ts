import { NextResponse, type NextRequest } from "next/server";
import {
  buildAuthRequestContext,
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { requireUser } from "@/lib/auth/session";
import { CalendarFeedActionSchema } from "@/lib/validation/workspace-schemas";
import { updateCalendarFeedSetting } from "@/services/workspace/preferences.service";

export async function POST(request: NextRequest) {
  const csrfRejection = rejectCrossOriginMutation(request);
  if (csrfRejection) return csrfRejection;

  try {
    const { user } = await requireUser(request);
    const ctx = buildAuthRequestContext(request);
    const body = await request.json();
    const parsed = CalendarFeedActionSchema.parse(body);

    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL?.trim() ||
      ctx.originUrl ||
      "http://localhost:3000";

    const result = await updateCalendarFeedSetting({
      user,
      action: parsed.action,
      baseUrl,
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
