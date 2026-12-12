import { type NextRequest } from "next/server";
import { handleGatedCategoryProvidersRequest } from "@/lib/auth/category-gate";
import { Cat10ProvidersQuerySchema } from "@/lib/validation/cat10-query-params";
import { queryCat10Providers } from "@/services/cat10/business-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryProvidersRequest({
    request,
    parseQuery: (raw) => Cat10ProvidersQuerySchema.parse(raw),
    queryFn: queryCat10Providers,
    errorLabel: "Category 10 providers",
  });
}
