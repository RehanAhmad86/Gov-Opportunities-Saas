import { type NextRequest } from "next/server";
import { handleGatedCategoryProvidersRequest } from "@/lib/auth/category-gate";
import { Cat07ProvidersQuerySchema } from "@/lib/validation/cat07-query-params";
import { queryCat07Providers } from "@/services/cat07/education-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryProvidersRequest({
    request,
    parseQuery: (raw) => Cat07ProvidersQuerySchema.parse(raw),
    queryFn: queryCat07Providers,
    errorLabel: "Category 07 providers",
  });
}
