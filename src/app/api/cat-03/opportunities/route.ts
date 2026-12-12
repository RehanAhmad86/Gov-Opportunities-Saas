import { type NextRequest } from "next/server";
import { handleGatedCategoryOpportunitiesRequest } from "@/lib/auth/category-gate";
import { parseCat03OpportunitiesQuery } from "@/lib/validation/cat03-query-params";
import { queryCat03Opportunities } from "@/services/cat03/healthcare-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryOpportunitiesRequest({
    request,
    parseFilters: parseCat03OpportunitiesQuery,
    queryFn: queryCat03Opportunities,
    errorLabel: "Category 03 opportunities",
  });
}
