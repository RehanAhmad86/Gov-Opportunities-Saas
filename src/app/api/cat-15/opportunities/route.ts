import { type NextRequest } from "next/server";
import { handleGatedCategoryOpportunitiesRequest } from "@/lib/auth/category-gate";
import { parseCat15OpportunitiesQuery } from "@/lib/validation/cat15-query-params";
import { queryCat15Opportunities } from "@/services/cat15/senior-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryOpportunitiesRequest({
    request,
    parseFilters: parseCat15OpportunitiesQuery,
    queryFn: queryCat15Opportunities,
    errorLabel: "Category 15 opportunities",
  });
}
