import { type NextRequest } from "next/server";
import { handleGatedCategoryProvidersRequest } from "@/lib/auth/category-gate";
import { Cat16ProvidersQuerySchema } from "@/lib/validation/cat16-query-params";
import { queryCat16Providers } from "@/services/cat16/disability-veterans-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryProvidersRequest({
    request,
    parseQuery: (raw) => Cat16ProvidersQuerySchema.parse(raw),
    queryFn: queryCat16Providers,
    errorLabel: "Category 16 providers",
  });
}
