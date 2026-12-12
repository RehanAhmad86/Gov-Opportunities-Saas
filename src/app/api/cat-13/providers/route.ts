import { type NextRequest } from "next/server";
import { handleGatedCategoryProvidersRequest } from "@/lib/auth/category-gate";
import { Cat13ProvidersQuerySchema } from "@/lib/validation/cat13-query-params";
import { queryCat13Providers } from "@/services/cat13/agriculture-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryProvidersRequest({
    request,
    parseQuery: (raw) => Cat13ProvidersQuerySchema.parse(raw),
    queryFn: queryCat13Providers,
    errorLabel: "Category 13 providers",
  });
}
