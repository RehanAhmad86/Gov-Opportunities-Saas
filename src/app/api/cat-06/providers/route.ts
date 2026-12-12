import { type NextRequest } from "next/server";
import { handleGatedCategoryProvidersRequest } from "@/lib/auth/category-gate";
import { Cat06ProvidersQuerySchema } from "@/lib/validation/cat06-query-params";
import { queryCat06Providers } from "@/services/cat06/transportation-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryProvidersRequest({
    request,
    parseQuery: (raw) => Cat06ProvidersQuerySchema.parse(raw),
    queryFn: queryCat06Providers,
    errorLabel: "Category 06 providers",
  });
}
