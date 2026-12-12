import { type NextRequest } from "next/server";
import { handleGatedCategoryOpportunitiesRequest } from "@/lib/auth/category-gate";
import { parseCat06OpportunitiesQuery } from "@/lib/validation/cat06-query-params";
import { queryCat06Opportunities } from "@/services/cat06/transportation-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryOpportunitiesRequest({
    request,
    parseFilters: parseCat06OpportunitiesQuery,
    queryFn: queryCat06Opportunities,
    errorLabel: "Category 06 opportunities",
  });
}
