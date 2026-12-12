import { type NextRequest } from "next/server";
import { handleGatedCategoryOpportunitiesRequest } from "@/lib/auth/category-gate";
import { parseCat08OpportunitiesQuery } from "@/lib/validation/cat08-query-params";
import { queryCat08Opportunities } from "@/services/cat08/training-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryOpportunitiesRequest({
    request,
    parseFilters: parseCat08OpportunitiesQuery,
    queryFn: queryCat08Opportunities,
    errorLabel: "Category 08 opportunities",
  });
}
