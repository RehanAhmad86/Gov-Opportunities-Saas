import { type NextRequest } from "next/server";
import { handleGatedCategoryProvidersRequest } from "@/lib/auth/category-gate";
import { Cat02ProvidersQuerySchema } from "@/lib/validation/cat02-query-params";
import { queryCat02Providers } from "@/services/cat02/housing-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryProvidersRequest({
    request,
    parseQuery: (raw) => Cat02ProvidersQuerySchema.parse(raw),
    queryFn: queryCat02Providers,
    errorLabel: "Category 02 providers",
  });
}
