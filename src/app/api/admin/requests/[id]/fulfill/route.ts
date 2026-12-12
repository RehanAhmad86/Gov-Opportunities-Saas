import { NextResponse, type NextRequest } from "next/server";
import {
  getClientIpHash,
  getUserAgentSummary,
} from "@/lib/auth/csrf-and-ratelimit";
import {
  handleAuthRouteError,
  rejectCrossOriginMutation,
} from "@/lib/auth/route-helpers";
import { requireAdmin } from "@/lib/auth/session";
import { AdminFulfillRequestSchema } from "@/lib/validation/phase6-schemas";
import { adminFulfillMissingGrantRequest } from "@/services/concierge/missing-grant-request.service";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originRejection = rejectCrossOriginMutation(request);
  if (originRejection) return originRejection;

  try {
    const { user: adminUser } = await requireAdmin(request);
    const { id } = await context.params;
    const body = (await request.json()) as unknown;
    const parsed = AdminFulfillRequestSchema.parse(body);

    const updated = await adminFulfillMissingGrantRequest({
      adminUser,
      requestId: id,
      input: parsed,
      ipHash: getClientIpHash(request),
      userAgentSummary: getUserAgentSummary(request),
    });

    return NextResponse.json({ ok: true, request: updated });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
