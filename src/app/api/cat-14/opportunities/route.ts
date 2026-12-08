import { type NextRequest } from "next/server";
import { handleGatedCategoryOpportunitiesRequest } from "@/lib/auth/category-gate";
import { parseCat14OpportunitiesQuery } from "@/lib/validation/cat14-query-params";
import { queryCat14Opportunities } from "@/services/cat14/environment-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryOpportunitiesRequest({
    request,
    parseFilters: parseCat14OpportunitiesQuery,
    queryFn: queryCat14Opportunities,
    errorLabel: "Category 14 opportunities",
  });
}
