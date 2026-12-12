import { type NextRequest } from "next/server";
import { handleGatedCategoryProvidersRequest } from "@/lib/auth/category-gate";
import { Cat12ProvidersQuerySchema } from "@/lib/validation/cat12-query-params";
import { queryCat12Providers } from "@/services/cat12/employment-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryProvidersRequest({
    request,
    parseQuery: (raw) => Cat12ProvidersQuerySchema.parse(raw),
    queryFn: queryCat12Providers,
    errorLabel: "Category 12 providers",
  });
}
