import { type NextRequest } from "next/server";
import { handleGatedCategoryProvidersRequest } from "@/lib/auth/category-gate";
import { Cat15ProvidersQuerySchema } from "@/lib/validation/cat15-query-params";
import { queryCat15Providers } from "@/services/cat15/senior-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryProvidersRequest({
    request,
    parseQuery: (raw) => Cat15ProvidersQuerySchema.parse(raw),
    queryFn: queryCat15Providers,
    errorLabel: "Category 15 providers",
  });
}
