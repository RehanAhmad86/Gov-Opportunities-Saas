import { type NextRequest } from "next/server";
import { handleGatedCategoryOpportunitiesRequest } from "@/lib/auth/category-gate";
import { parseOpportunitiesQuery } from "@/lib/validation/cat01-query-params";
import { queryCat01Opportunities } from "@/services/cat01/opportunity-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryOpportunitiesRequest({
    request,
    parseFilters: parseOpportunitiesQuery,
    queryFn: queryCat01Opportunities,
    errorLabel: "Category 01 opportunities",
  });
}
