import { type NextRequest } from "next/server";
import { handleGatedCategoryOpportunitiesRequest } from "@/lib/auth/category-gate";
import { parseCat02OpportunitiesQuery } from "@/lib/validation/cat02-query-params";
import { queryCat02Opportunities } from "@/services/cat02/housing-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryOpportunitiesRequest({
    request,
    parseFilters: parseCat02OpportunitiesQuery,
    queryFn: queryCat02Opportunities,
    errorLabel: "Category 02 opportunities",
  });
}
