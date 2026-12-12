import { type NextRequest } from "next/server";
import { handleGatedCategoryProvidersRequest } from "@/lib/auth/category-gate";
import { Cat05ProvidersQuerySchema } from "@/lib/validation/cat05-query-params";
import { queryCat05Providers } from "@/services/cat05/energy-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryProvidersRequest({
    request,
    parseQuery: (raw) => Cat05ProvidersQuerySchema.parse(raw),
    queryFn: queryCat05Providers,
    errorLabel: "Category 05 providers",
  });
}
