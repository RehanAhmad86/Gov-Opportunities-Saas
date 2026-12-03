import { NextResponse, type NextRequest } from "next/server";
import { getUserEntitlementSummary } from "@/lib/auth/entitlements";
import {
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { requireUser } from "@/lib/auth/session";
import { UpdatePreferenceSchema } from "@/lib/validation/workspace-schemas";
import { getAlertMatchPreview } from "@/services/notifications/digest-matcher.service";
import {
  getOrInitUserPreference,
  updateUserPreference,
} from "@/services/workspace/preferences.service";

export async function GET(request: NextRequest) {
  try {
    const { user } = await requireUser(request);
    const preference = await getOrInitUserPreference(user);
    const preview = await getAlertMatchPreview(preference);
    const { tier, entitlements } = getUserEntitlementSummary(user);

    return NextResponse.json(
      {
        ok: true,
        preference,
        preview,
        effectiveTier: tier,
        entitlements,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleAuthRouteError(error);
  }
}

export async function PUT(request: NextRequest) {
  const csrfRejection = rejectCrossOriginMutation(request);
  if (csrfRejection) return csrfRejection;

  try {
    const { user } = await requireUser(request);
    const body = await request.json();
    const parsed = UpdatePreferenceSchema.parse(body);

    const preference = await updateUserPreference(user, parsed);
    const preview = await getAlertMatchPreview(preference);

    return NextResponse.json({ ok: true, preference, preview });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
