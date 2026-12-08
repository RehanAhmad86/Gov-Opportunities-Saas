import { type NextRequest } from "next/server";
import { handleGatedCategoryProvidersRequest } from "@/lib/auth/category-gate";
import { ProvidersQuerySchema } from "@/lib/validation/cat01-query-params";
import { queryCat01Providers } from "@/services/cat01/support-data.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryProvidersRequest({
    request,
    parseQuery: (raw) => ProvidersQuerySchema.parse(raw),
    queryFn: queryCat01Providers,
    errorLabel: "Category 01 providers",
  });
}
