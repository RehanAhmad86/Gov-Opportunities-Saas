import { NextResponse, type NextRequest } from "next/server";
import {
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { AuthError, requireUser } from "@/lib/auth/session";
import { CreateFinderPresetSchema } from "@/lib/validation/workspace-schemas";
import {
  deleteFinderPreset,
  saveFinderPreset,
} from "@/services/workspace/preferences.service";

export async function POST(request: NextRequest) {
  const csrfRejection = rejectCrossOriginMutation(request);
  if (csrfRejection) return csrfRejection;

  try {
    const { user } = await requireUser(request);
    const body = await request.json();
    const parsed = CreateFinderPresetSchema.parse(body);

    const preference = await saveFinderPreset(user, parsed);
    return NextResponse.json({ ok: true, preference }, { status: 201 });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}

export async function DELETE(request: NextRequest) {
  const csrfRejection = rejectCrossOriginMutation(request);
  if (csrfRejection) return csrfRejection;

  try {
    const { user } = await requireUser(request);
    const id = request.nextUrl.searchParams.get("id")?.trim();
    if (!id) {
      throw new AuthError("Preset id is required.", 400);
    }

    const preference = await deleteFinderPreset(user.id, id);
    return NextResponse.json({ ok: true, preference });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
