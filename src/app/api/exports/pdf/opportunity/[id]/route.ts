import { NextRequest, NextResponse } from "next/server";
import {
  getClientIpHash,
  getUserAgentSummary,
} from "@/lib/auth/csrf-and-ratelimit";
import { AuthError, requireUser } from "@/lib/auth/session";
import { handleAuthRouteError } from "@/lib/auth/route-helpers";
import { SingleOpportunityParamSchema } from "@/lib/validation/phase5-schemas";
import { generateAuthorizedOpportunityPdf } from "@/services/exports/export-orchestrator.service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireUser(request);
    const { id } = await context.params;
    const parsed = SingleOpportunityParamSchema.safeParse(id);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Invalid program identifier." },
        { status: 400 }
      );
    }

    const result = await generateAuthorizedOpportunityPdf({
      idOrSlug: parsed.data,
      ipHash: getClientIpHash(request),
      userAgentSummary: getUserAgentSummary(request),
    });

    return new NextResponse(new Uint8Array(result.buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${result.filename}"`,
        "Content-Length": String(result.buffer.byteLength),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return handleAuthRouteError(error);
    }
    console.error("[api/exports/pdf/opportunity] error:", error);
    return NextResponse.json(
      { ok: false, error: "Unable to generate readiness packet PDF." },
      { status: 500 }
    );
  }
}
