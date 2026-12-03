import { NextResponse, type NextRequest } from "next/server";
import { handleAuthRouteError } from "@/lib/auth/route-helpers";
import { processOneClickUnsubscribe } from "@/services/workspace/preferences.service";

export async function GET(request: NextRequest) {
  try {
    const token = request.nextUrl.searchParams.get("token")?.trim() || "";
    await processOneClickUnsubscribe(token);

    return new NextResponse(
      `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Unsubscribed — FindGovAid</title></head><body style="font-family:system-ui,sans-serif;background:#f3ede2;color:#1f140e;padding:48px 16px;"><div style="max-width:480px;margin:0 auto;background:#fff;border:1px solid #e4d8c8;border-radius:16px;padding:28px;"><h1 style="margin:0 0 10px;font-size:20px;">You are unsubscribed from grant alerts</h1><p style="margin:0 0 18px;font-size:14px;line-height:1.5;color:#594436;">Your email digest preference has been paused. You can re-enable or customize categories anytime from your FindGovAid Alert Preferences page.</p><a href="/dashboard/preferences" style="display:inline-block;background:#b3743c;color:#fff;text-decoration:none;padding:10px 18px;border-radius:999px;font-size:13px;font-weight:600;">Manage Alert Preferences</a></div></body></html>`,
      {
        status: 200,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    return handleAuthRouteError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const tokenFromQuery = request.nextUrl.searchParams.get("token")?.trim();
    let token = tokenFromQuery || "";
    if (!token) {
      const body = (await request.json().catch(() => ({}))) as {
        token?: string;
      };
      token = typeof body.token === "string" ? body.token.trim() : "";
    }

    await processOneClickUnsubscribe(token);
    return NextResponse.json({
      ok: true,
      message: "Email alerts paused successfully.",
    });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
