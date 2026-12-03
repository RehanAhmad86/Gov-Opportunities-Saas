import { NextResponse, type NextRequest } from "next/server";
import { handleAuthRouteError } from "@/lib/auth/route-helpers";
import { requireUser } from "@/lib/auth/session";
import { getMemberMissingGrantRequest } from "@/services/concierge/missing-grant-request.service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await requireUser(request);
    const { id } = await context.params;
    const reqDoc = await getMemberMissingGrantRequest(user.id, id);
    return NextResponse.json({ ok: true, request: reqDoc });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
