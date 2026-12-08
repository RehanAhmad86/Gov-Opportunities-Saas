import { type NextRequest } from "next/server";
import { handleGatedCategoryOpportunitiesRequest } from "@/lib/auth/category-gate";
import { parseCat04OpportunitiesQuery } from "@/lib/validation/cat04-query-params";
import { queryCat04Opportunities } from "@/services/cat04/childcare-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryOpportunitiesRequest({
    request,
    parseFilters: parseCat04OpportunitiesQuery,
    queryFn: queryCat04Opportunities,
    errorLabel: "Category 04 opportunities",
  });
}
