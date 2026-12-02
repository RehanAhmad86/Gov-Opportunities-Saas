import { NextRequest, NextResponse } from "next/server";
import { LocalHelpQuerySchema } from "@/lib/validation/platform-query-params";
import { queryAllServiceProviders } from "@/services/platform/discovery-hub.service";

export async function GET(request: NextRequest) {
  try {
    const raw = Object.fromEntries(request.nextUrl.searchParams.entries());
    const parsed = LocalHelpQuerySchema.parse(raw);
    const data = await queryAllServiceProviders(parsed);
    return NextResponse.json({ ok: true, ...data });
  } catch (err) {
    console.error("[GET /api/local-help]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query local help & service providers." },
      { status: 500 }
    );
  }
}
