import { NextRequest, NextResponse } from "next/server";
import { AlertsHubQuerySchema } from "@/lib/validation/platform-query-params";
import { queryAllAlertsDeadlinesAndFunding } from "@/services/platform/discovery-hub.service";

export async function GET(request: NextRequest) {
  try {
    const raw = Object.fromEntries(request.nextUrl.searchParams.entries());
    const parsed = AlertsHubQuerySchema.parse(raw);
    const data = await queryAllAlertsDeadlinesAndFunding(parsed);
    return NextResponse.json({ ok: true, ...data });
  } catch (err) {
    console.error("[GET /api/alerts/overview]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to load deadlines and Federal Register notices." },
      { status: 500 }
    );
  }
}
