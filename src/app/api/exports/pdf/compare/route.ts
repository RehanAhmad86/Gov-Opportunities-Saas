import { NextRequest, NextResponse } from "next/server";
import {
  getClientIpHash,
  getUserAgentSummary,
} from "@/lib/auth/csrf-and-ratelimit";
import { AuthError, requireUser } from "@/lib/auth/session";
import { handleAuthRouteError } from "@/lib/auth/route-helpers";
import { ComparePdfQuerySchema } from "@/lib/validation/phase5-schemas";
import { generateAuthorizedComparePdf } from "@/services/exports/export-orchestrator.service";

export async function GET(request: NextRequest) {
  try {
    await requireUser(request);
    const idsParam = request.nextUrl.searchParams.get("ids") ?? "";
    const parsed = ComparePdfQuerySchema.safeParse({ ids: idsParam });

    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message || "Invalid comparison selection.",
        },
        { status: 400 }
      );
    }

    const result = await generateAuthorizedComparePdf({
      ids: parsed.data.ids,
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
    console.error("[api/exports/pdf/compare] error:", error);
    return NextResponse.json(
      { ok: false, error: "Unable to generate comparison PDF." },
      { status: 500 }
    );
  }
}
