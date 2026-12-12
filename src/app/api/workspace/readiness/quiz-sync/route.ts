import { NextResponse, type NextRequest } from "next/server";
import {
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { requireUser } from "@/lib/auth/session";
import { ReadinessQuizSyncSchema } from "@/lib/validation/phase4-schemas";
import { syncQuizAnswersToReadiness } from "@/services/workspace/readiness.service";

export async function POST(request: NextRequest) {
  const csrfRejection = rejectCrossOriginMutation(request);
  if (csrfRejection) return csrfRejection;

  try {
    const { user } = await requireUser(request);
    const body = await request.json();
    const parsed = ReadinessQuizSyncSchema.parse(body);

    const items = await syncQuizAnswersToReadiness(user, parsed);
    return NextResponse.json({ ok: true, items }, { status: 200 });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
