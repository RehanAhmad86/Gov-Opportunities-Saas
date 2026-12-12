import { type NextRequest } from "next/server";
import { handleGatedCategoryProvidersRequest } from "@/lib/auth/category-gate";
import { Cat08ProvidersQuerySchema } from "@/lib/validation/cat08-query-params";
import { queryCat08Providers } from "@/services/cat08/training-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryProvidersRequest({
    request,
    parseQuery: (raw) => Cat08ProvidersQuerySchema.parse(raw),
    queryFn: queryCat08Providers,
    errorLabel: "Category 08 providers",
  });
}
