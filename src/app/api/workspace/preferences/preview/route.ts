import { NextResponse, type NextRequest } from "next/server";
import {
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { requireUser } from "@/lib/auth/session";
import { UpdatePreferenceSchema } from "@/lib/validation/workspace-schemas";
import { getAlertMatchPreview } from "@/services/notifications/digest-matcher.service";
import type { UserPreferenceDTO } from "@/types/preferences";

export async function POST(request: NextRequest) {
  const csrfRejection = rejectCrossOriginMutation(request);
  if (csrfRejection) return csrfRejection;

  try {
    const { user } = await requireUser(request);
    const body = await request.json();
    const parsed = UpdatePreferenceSchema.parse(body);

    const synthetic: UserPreferenceDTO = {
      userId: user.id,
      ...parsed,
      savedFinderPresets: [],
      lastDigestSentAt: null,
      updatedAt: new Date().toISOString(),
    };

    const preview = await getAlertMatchPreview(synthetic);
    return NextResponse.json({ ok: true, preview });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
