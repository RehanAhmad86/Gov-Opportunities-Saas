import { type NextRequest } from "next/server";
import { handleGatedCategoryProvidersRequest } from "@/lib/auth/category-gate";
import { Cat11ProvidersQuerySchema } from "@/lib/validation/cat11-query-params";
import { queryCat11Providers } from "@/services/cat11/nonprofit-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryProvidersRequest({
    request,
    parseQuery: (raw) => Cat11ProvidersQuerySchema.parse(raw),
    queryFn: queryCat11Providers,
    errorLabel: "Category 11 providers",
  });
}
