import { type NextRequest } from "next/server";
import { handleGatedCategoryOpportunitiesRequest } from "@/lib/auth/category-gate";
import { parseCat07OpportunitiesQuery } from "@/lib/validation/cat07-query-params";
import { queryCat07Opportunities } from "@/services/cat07/education-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryOpportunitiesRequest({
    request,
    parseFilters: parseCat07OpportunitiesQuery,
    queryFn: queryCat07Opportunities,
    errorLabel: "Category 07 opportunities",
  });
}
