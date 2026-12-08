import { type NextRequest } from "next/server";
import { handleGatedCategoryProvidersRequest } from "@/lib/auth/category-gate";
import { Cat14ProvidersQuerySchema } from "@/lib/validation/cat14-query-params";
import { queryCat14Providers } from "@/services/cat14/environment-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryProvidersRequest({
    request,
    parseQuery: (raw) => Cat14ProvidersQuerySchema.parse(raw),
    queryFn: queryCat14Providers,
    errorLabel: "Category 14 providers",
  });
}
