import { type NextRequest } from "next/server";
import { handleGatedCategoryProvidersRequest } from "@/lib/auth/category-gate";
import { Cat04ProvidersQuerySchema } from "@/lib/validation/cat04-query-params";
import { queryCat04Providers } from "@/services/cat04/childcare-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryProvidersRequest({
    request,
    parseQuery: (raw) => Cat04ProvidersQuerySchema.parse(raw),
    queryFn: queryCat04Providers,
    errorLabel: "Category 04 providers",
  });
}
