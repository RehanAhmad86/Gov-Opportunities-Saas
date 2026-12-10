import { NextRequest, NextResponse } from "next/server";
import { hasPaidPlanAccess } from "@/lib/auth/content-access";
import { getSearchTrialStatus } from "@/lib/auth/search-gate";
import { getCurrentUser } from "@/lib/auth/session";
import { LocalHelpQuerySchema } from "@/lib/validation/platform-query-params";
import { queryAllServiceProviders } from "@/services/platform/discovery-hub.service";

export async function GET(request: NextRequest) {
  try {
    const user = (await getCurrentUser(request))?.user ?? null;
    const isPaid = hasPaidPlanAccess(user);
    const raw = Object.fromEntries(request.nextUrl.searchParams.entries());
    const parsed = LocalHelpQuerySchema.parse(raw);

    const searchTrial = await getSearchTrialStatus();

    const data = await queryAllServiceProviders(parsed);

    return NextResponse.json({
      ok: true,
      filters: parsed,
      items: data.items,
      pagination: {
        ...data.pagination,
        isLockedPreview: false,
      },
      facets: data.facets,
      isLockedPreview: false,
      isPaid,
      searchTrial,
    });
  } catch (err) {
    console.error("[GET /api/local-help]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to query local help & community providers." },
      { status: 500 }
    );
  }
}
