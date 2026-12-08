import { type NextRequest } from "next/server";
import { handleGatedCategoryOpportunitiesRequest } from "@/lib/auth/category-gate";
import { parseCat11OpportunitiesQuery } from "@/lib/validation/cat11-query-params";
import { queryCat11Opportunities } from "@/services/cat11/nonprofit-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryOpportunitiesRequest({
    request,
    parseFilters: parseCat11OpportunitiesQuery,
    queryFn: queryCat11Opportunities,
    errorLabel: "Category 11 opportunities",
  });
}
