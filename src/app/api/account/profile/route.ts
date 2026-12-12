import { NextResponse, type NextRequest } from "next/server";
import {
  buildAuthRequestContext,
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { requireUser } from "@/lib/auth/session";
import { UpdateProfileSchema } from "@/lib/validation/account-profile-schema";
import { updateUserProfile } from "@/services/auth/profile.service";

export async function PATCH(request: NextRequest) {
  const csrfRejection = rejectCrossOriginMutation(request);
  if (csrfRejection) return csrfRejection;

  try {
    const { user } = await requireUser(request);
    const body = await request.json();
    const parsed = UpdateProfileSchema.parse(body);
    const ctx = buildAuthRequestContext(request);
    const updatedUser = await updateUserProfile(user.id, parsed, ctx);

    return NextResponse.json({
      ok: true,
      user: updatedUser,
    });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
