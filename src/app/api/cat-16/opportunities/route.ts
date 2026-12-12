import { type NextRequest } from "next/server";
import { handleGatedCategoryOpportunitiesRequest } from "@/lib/auth/category-gate";
import { parseCat16OpportunitiesQuery } from "@/lib/validation/cat16-query-params";
import { queryCat16Opportunities } from "@/services/cat16/disability-veterans-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryOpportunitiesRequest({
    request,
    parseFilters: parseCat16OpportunitiesQuery,
    queryFn: queryCat16Opportunities,
    errorLabel: "Category 16 opportunities",
  });
}
