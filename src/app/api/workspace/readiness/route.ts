import { NextResponse, type NextRequest } from "next/server";
import {
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { requireUser } from "@/lib/auth/session";
import { ReadinessCreateSchema } from "@/lib/validation/phase4-schemas";
import {
  createReadinessItem,
  listAndSeedReadinessItems,
} from "@/services/workspace/readiness.service";

export async function GET(request: NextRequest) {
  try {
    const { user } = await requireUser(request);
    const data = await listAndSeedReadinessItems(user);
    return NextResponse.json(
      { ok: true, ...data },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleAuthRouteError(error);
  }
}

export async function POST(request: NextRequest) {
  const csrfRejection = rejectCrossOriginMutation(request);
  if (csrfRejection) return csrfRejection;

  try {
    const { user } = await requireUser(request);
    const body = await request.json();
    const parsed = ReadinessCreateSchema.parse(body);

    const item = await createReadinessItem(user, parsed);
    return NextResponse.json({ ok: true, item }, { status: 201 });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
