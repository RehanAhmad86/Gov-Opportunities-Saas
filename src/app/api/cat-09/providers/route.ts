import { type NextRequest } from "next/server";
import { handleGatedCategoryProvidersRequest } from "@/lib/auth/category-gate";
import { Cat09ProvidersQuerySchema } from "@/lib/validation/cat09-query-params";
import { queryCat09Providers } from "@/services/cat09/legal-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryProvidersRequest({
    request,
    parseQuery: (raw) => Cat09ProvidersQuerySchema.parse(raw),
    queryFn: queryCat09Providers,
    errorLabel: "Category 09 providers",
  });
}
