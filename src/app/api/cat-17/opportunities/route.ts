import { type NextRequest } from "next/server";
import { handleGatedCategoryOpportunitiesRequest } from "@/lib/auth/category-gate";
import { parseCat17OpportunitiesQuery } from "@/lib/validation/cat17-query-params";
import { queryCat17Opportunities } from "@/services/cat17/community-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryOpportunitiesRequest({
    request,
    parseFilters: parseCat17OpportunitiesQuery,
    queryFn: queryCat17Opportunities,
    errorLabel: "Category 17 opportunities",
  });
}
