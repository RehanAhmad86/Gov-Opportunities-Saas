import { NextRequest, NextResponse } from "next/server";
import {
  buildGuestAwarePagination,
  resolveDiscoveryWindow,
} from "@/lib/auth/guest-limits";
import { getCurrentUser } from "@/lib/auth/session";
import { LocalHelpQuerySchema } from "@/lib/validation/platform-query-params";
import { queryAllServiceProviders } from "@/services/platform/discovery-hub.service";

export async function GET(request: NextRequest) {
  try {
    const raw = Object.fromEntries(request.nextUrl.searchParams.entries());
    const parsed = LocalHelpQuerySchema.parse(raw);
    const session = await getCurrentUser(request);

    const { isGuest, effectiveLimit, effectivePage } = resolveDiscoveryWindow(
      session?.user ?? null,
      "localHelp",
      parsed.page,
      parsed.limit
    );

    const data = await queryAllServiceProviders({
      ...parsed,
      page: effectivePage,
      limit: effectiveLimit,
    });
    const gated = buildGuestAwarePagination(
      data.pagination,
      isGuest,
      data.items.length
    );

    return NextResponse.json(
      {
        ok: true,
        items: data.items,
        pagination: gated.pagination,
        facets: data.facets,
        guestLimited: gated.guestLimited,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[GET /api/local-help]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query local help & service providers." },
      { status: 500 }
    );
  }
}
