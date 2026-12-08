import { type NextRequest } from "next/server";
import { handleGatedCategoryOpportunitiesRequest } from "@/lib/auth/category-gate";
import { parseCat10OpportunitiesQuery } from "@/lib/validation/cat10-query-params";
import { queryCat10Opportunities } from "@/services/cat10/business-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryOpportunitiesRequest({
    request,
    parseFilters: parseCat10OpportunitiesQuery,
    queryFn: queryCat10Opportunities,
    errorLabel: "Category 10 opportunities",
  });
}
