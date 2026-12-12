import { type NextRequest } from "next/server";
import { handleGatedCategoryOpportunitiesRequest } from "@/lib/auth/category-gate";
import { parseCat12OpportunitiesQuery } from "@/lib/validation/cat12-query-params";
import { queryCat12Opportunities } from "@/services/cat12/employment-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryOpportunitiesRequest({
    request,
    parseFilters: parseCat12OpportunitiesQuery,
    queryFn: queryCat12Opportunities,
    errorLabel: "Category 12 opportunities",
  });
}
