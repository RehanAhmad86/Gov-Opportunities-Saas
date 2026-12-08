import { type NextRequest } from "next/server";
import { handleGatedCategoryProvidersRequest } from "@/lib/auth/category-gate";
import { Cat17ProvidersQuerySchema } from "@/lib/validation/cat17-query-params";
import { queryCat17Providers } from "@/services/cat17/community-query.service";

export async function GET(request: NextRequest) {
  return handleGatedCategoryProvidersRequest({
    request,
    parseQuery: (raw) => Cat17ProvidersQuerySchema.parse(raw),
    queryFn: queryCat17Providers,
    errorLabel: "Category 17 providers",
  });
}
