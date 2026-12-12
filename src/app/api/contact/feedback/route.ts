import { NextResponse, type NextRequest } from "next/server";
import { getClientIpHash } from "@/lib/auth/csrf-and-ratelimit";
import {
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { getCurrentUser } from "@/lib/auth/session";
import { PublicFeedbackSchema } from "@/lib/validation/phase6-schemas";
import { submitPublicFeedback } from "@/services/concierge/public-feedback.service";

export async function POST(request: NextRequest) {
  const originRejection = rejectCrossOriginMutation(request);
  if (originRejection) return originRejection;

  try {
    const body = (await request.json()) as unknown;
    const parsed = PublicFeedbackSchema.parse(body);
    const session = await getCurrentUser(request).catch(() => null);

    const res = await submitPublicFeedback({
      input: parsed,
      userId: session?.user.id ?? null,
      ipHash: getClientIpHash(request),
    });

    return NextResponse.json(
      { ok: true, referenceId: res.id },
      { status: 201 }
    );
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
