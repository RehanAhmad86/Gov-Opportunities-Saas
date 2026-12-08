import { type NextRequest } from "next/server";
import { handleGatedCategoryOpportunitiesRequest } from "@/lib/auth/category-gate";
import { parseCat13OpportunitiesQuery } from "@/lib/validation/cat13-query-params";
import { queryCat13Opportunities } from "@/services/cat13/agriculture-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryOpportunitiesRequest({
    request,
    parseFilters: parseCat13OpportunitiesQuery,
    queryFn: queryCat13Opportunities,
    errorLabel: "Category 13 opportunities",
  });
}
