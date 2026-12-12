import { NextRequest, NextResponse } from "next/server";
import {
  getClientIpHash,
  getUserAgentSummary,
} from "@/lib/auth/csrf-and-ratelimit";
import { AuthError, requireUser } from "@/lib/auth/session";
import { handleAuthRouteError } from "@/lib/auth/route-helpers";
import { PipelinePdfQuerySchema } from "@/lib/validation/phase5-schemas";
import { generateAuthorizedPipelinePdf } from "@/services/exports/export-orchestrator.service";

export async function GET(request: NextRequest) {
  try {
    await requireUser(request);
    const sp = request.nextUrl.searchParams;
    const parsed = PipelinePdfQuerySchema.safeParse({
      stages: sp.get("stages") ?? undefined,
      categories: sp.get("categories") ?? undefined,
      includeNotes: sp.get("includeNotes") ?? "true",
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message || "Invalid export parameters.",
        },
        { status: 400 }
      );
    }

    const result = await generateAuthorizedPipelinePdf({
      stages: parsed.data.stages,
      categories: parsed.data.categories,
      includeNotes: parsed.data.includeNotes,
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
    console.error("[api/exports/pdf/pipeline] error:", error);
    return NextResponse.json(
      { ok: false, error: "Unable to generate pipeline PDF." },
      { status: 500 }
    );
  }
}
