import { type NextRequest } from "next/server";
import { handleGatedCategoryOpportunitiesRequest } from "@/lib/auth/category-gate";
import { parseCat09OpportunitiesQuery } from "@/lib/validation/cat09-query-params";
import { queryCat09Opportunities } from "@/services/cat09/legal-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryOpportunitiesRequest({
    request,
    parseFilters: parseCat09OpportunitiesQuery,
    queryFn: queryCat09Opportunities,
    errorLabel: "Category 09 opportunities",
  });
}
