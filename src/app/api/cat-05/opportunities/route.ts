import { type NextRequest } from "next/server";
import { handleGatedCategoryOpportunitiesRequest } from "@/lib/auth/category-gate";
import { parseCat05OpportunitiesQuery } from "@/lib/validation/cat05-query-params";
import { queryCat05Opportunities } from "@/services/cat05/energy-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryOpportunitiesRequest({
    request,
    parseFilters: parseCat05OpportunitiesQuery,
    queryFn: queryCat05Opportunities,
    errorLabel: "Category 05 opportunities",
  });
}
