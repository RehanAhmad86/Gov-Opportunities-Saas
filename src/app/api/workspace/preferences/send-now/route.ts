import { NextResponse, type NextRequest } from "next/server";
import {
  buildAuthRequestContext,
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { requireUser } from "@/lib/auth/session";
import { UpdatePreferenceSchema } from "@/lib/validation/workspace-schemas";
import {
  getAlertMatchPreview,
  sendOnDemandPreferenceDigestForUser,
} from "@/services/notifications/digest-matcher.service";
import { updateUserPreference } from "@/services/workspace/preferences.service";

export async function POST(request: NextRequest) {
  const csrfRejection = rejectCrossOriginMutation(request);
  if (csrfRejection) return csrfRejection;

  try {
    const { user } = await requireUser(request);
    const ctx = buildAuthRequestContext(request);
    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL?.trim() ||
      ctx.originUrl ||
      "http://localhost:3000";

    const rawBody = await request.json().catch(() => null);
    let savedPreference;
    if (rawBody && typeof rawBody === "object") {
      const parsed = UpdatePreferenceSchema.parse(rawBody);
      savedPreference = await updateUserPreference(user, parsed);
    }

    const result = await sendOnDemandPreferenceDigestForUser({
      user,
      baseUrl,
    });

    const preview = savedPreference
      ? await getAlertMatchPreview(savedPreference, baseUrl)
      : undefined;

    return NextResponse.json({
      ok: true,
      ...result,
      ...(savedPreference ? { preference: savedPreference } : {}),
      ...(preview ? { preview } : {}),
    });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
