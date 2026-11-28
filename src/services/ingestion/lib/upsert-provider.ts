import { stripEmptyValuesForUpdate } from "@/lib/validation/canonical-hash";
import { validateServiceProviderOrReject } from "@/lib/validation/validate-listing";
import { ServiceProviderModel } from "@/models/ServiceProvider";
import type { QuarantineError } from "@/types/ingestion";

export async function upsertServiceProvider(
  candidate: unknown,
  dryRun: boolean
): Promise<{
  action: "inserted" | "updated" | "quarantined";
  errors: QuarantineError[];
}> {
  const validation = validateServiceProviderOrReject(candidate);
  if (!validation.ok) {
    return { action: "quarantined", errors: validation.errors };
  }

  const input = validation.data;
  const existing = await ServiceProviderModel.findOne(
    { canonicalKey: input.canonicalKey },
    { _id: 1 }
  ).lean();

  if (!dryRun) {
    const cleaned = stripEmptyValuesForUpdate(
      input as unknown as Record<string, unknown>
    );
    delete cleaned.canonicalKey;
    await ServiceProviderModel.updateOne(
      { canonicalKey: input.canonicalKey },
      {
        $setOnInsert: { canonicalKey: input.canonicalKey, createdAt: new Date() },
        $set: cleaned,
      },
      { upsert: true }
    );
  }

  return { action: existing ? "updated" : "inserted", errors: [] };
}

export interface UrlCheckResult {
  url: string;
  httpStatus: number;
  outcome: "ok" | "waf_protected" | "dead_404" | "network_timeout";
}

export async function checkUrlReachable(
  url: string,
  timeoutMs = 7000
): Promise<UrlCheckResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    let res = await fetch(url, {
      method: "HEAD",
      redirect: "follow",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; FindGovAid-LinkVerifier/1.0; +https://findgovaid.com)",
      },
      signal: controller.signal,
    });
    if (res.status === 405 || res.status === 501) {
      res = await fetch(url, {
        method: "GET",
        redirect: "follow",
        headers: {
          "User-Agent":
            "Mozilla/5.0 (compatible; FindGovAid-LinkVerifier/1.0; +https://findgovaid.com)",
        },
        signal: controller.signal,
      });
    }
    clearTimeout(timer);

    if (res.status === 404 || res.status === 410) {
      return { url, httpStatus: res.status, outcome: "dead_404" };
    }
    if (res.status === 403 || res.status === 202 || res.status === 406) {
      return { url, httpStatus: res.status, outcome: "waf_protected" };
    }
    if (res.status >= 200 && res.status < 400) {
      return { url, httpStatus: res.status, outcome: "ok" };
    }
    return { url, httpStatus: res.status, outcome: "waf_protected" };
  } catch {
    clearTimeout(timer);
    return { url, httpStatus: 0, outcome: "network_timeout" };
  }
}
