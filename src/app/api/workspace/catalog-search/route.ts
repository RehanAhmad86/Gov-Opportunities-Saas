import { NextResponse, type NextRequest } from "next/server";
import { LIVE_CATEGORY_CODES } from "@/config/categories/category-registry";
import { normalizeUsStateFilter } from "@/config/geography/us-states";
import { hasPaidPlanAccess } from "@/lib/auth/content-access";
import { handleAuthRouteError } from "@/lib/auth/route-helpers";
import { requireUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongodb";
import { OpportunityModel } from "@/models/Opportunity";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(request: NextRequest) {
  try {
    const { user } = await requireUser(request);
    if (!hasPaidPlanAccess(user)) {
      return NextResponse.json(
        {
          ok: false,
          code: "PLAN_UPGRADE_REQUIRED",
          error:
            "Upgrade to a paid plan to search the full catalog and view direct official application links.",
        },
        { status: 403 }
      );
    }
    await connectToDatabase();

    const sp = request.nextUrl.searchParams;
    const rawQ = (sp.get("q") || "").trim().slice(0, 80);
    const rawCat = (sp.get("category") || "all").trim();
    const rawState = normalizeUsStateFilter(sp.get("state") || "");
    const rawLimit = Number(sp.get("limit") || 12);
    const limit = Number.isFinite(rawLimit)
      ? Math.min(24, Math.max(1, Math.trunc(rawLimit)))
      : 12;

    const filter: Record<string, unknown> = {
      status: { $in: ["open", "ongoing", "upcoming", "waitlist_closed"] },
    };

    if (rawCat !== "all" && LIVE_CATEGORY_CODES.has(rawCat)) {
      filter.$or = [
        { primaryCategory: rawCat },
        { crossListedCategories: rawCat },
      ];
    }

    if (rawState && rawState !== "ALL") {
      filter["geography.states"] = { $in: [rawState, "ALL"] };
    }

    if (rawQ) {
      const rx = new RegExp(escapeRegex(rawQ), "i");
      const searchClauses = [
        { title: rx },
        { department: rx },
        { summary: rx },
        { tags: rx },
      ];
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchClauses }];
        delete filter.$or;
      } else {
        filter.$or = searchClauses;
      }
    }

    const docs = await OpportunityModel.find(filter)
      .select(
        "_id slug title department primaryCategory assistanceType isLoanNotGrant officialApplicationUrl officialSourceUrl benefitAmount dates status geography.states geography.level"
      )
      .sort({ "dates.closeDate": 1, lastVerifiedAt: -1 })
      .limit(limit)
      .lean();

    const items = docs.map((d) => ({
      id: String(d._id),
      slug: d.slug,
      title: d.title,
      department: d.department,
      primaryCategory: d.primaryCategory,
      assistanceType: d.assistanceType,
      isLoanNotGrant: Boolean(d.isLoanNotGrant),
      officialUrl: d.officialApplicationUrl || d.officialSourceUrl,
      benefitDisplayText: d.benefitAmount?.displayText || null,
      estimatedAwardUsd:
        d.benefitAmount?.maxAmount ?? d.benefitAmount?.minAmount ?? null,
      closeDate: d.dates?.closeDate
        ? new Date(d.dates.closeDate).toISOString()
        : null,
      isOngoing: Boolean(d.dates?.isOngoing),
      status: d.status,
      states: d.geography?.states ?? [],
      level: d.geography?.level || "federal",
    }));

    return NextResponse.json({ ok: true, items });
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
