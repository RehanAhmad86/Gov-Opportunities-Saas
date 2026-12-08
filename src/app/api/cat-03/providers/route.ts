import { type NextRequest } from "next/server";
import { handleGatedCategoryProvidersRequest } from "@/lib/auth/category-gate";
import { Cat03ProvidersQuerySchema } from "@/lib/validation/cat03-query-params";
import { queryCat03Providers } from "@/services/cat03/healthcare-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryProvidersRequest({
    request,
    parseQuery: (raw) => Cat03ProvidersQuerySchema.parse(raw),
    queryFn: queryCat03Providers,
    errorLabel: "Category 03 providers",
  });
}
