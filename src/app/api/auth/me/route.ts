import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";

export async function GET(request: NextRequest) {
  try {
    const session = await getCurrentUser(request);
    if (!session) {
      return NextResponse.json(
        { ok: false, authenticated: false, user: null },
        {
          status: 401,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    return NextResponse.json(
      { ok: true, authenticated: true, user: session.user },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("[GET /api/auth/me]", error);
    return NextResponse.json(
      { ok: false, authenticated: false, user: null },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
