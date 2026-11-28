export interface FetchOptions {
  method?: "GET" | "POST";
  headers?: Record<string, string>;
  body?: string;
  timeoutMs?: number;
  retries?: number;
  delayAfterMs?: number;
}

const DEFAULT_USER_AGENT =
  "FindGovAid-Ingestion/1.0 (+https://findgovaid.com; public-data-sync)";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function fetchJsonWithRetry<T>(
  url: string,
  options: FetchOptions = {}
): Promise<T> {
  const {
    method = "GET",
    headers = {},
    body,
    timeoutMs = 15000,
    retries = 2,
    delayAfterMs = 0,
  } = options;

  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method,
        headers: {
          "User-Agent": DEFAULT_USER_AGENT,
          Accept: "application/json",
          ...(body ? { "Content-Type": "application/json" } : {}),
          ...headers,
        },
        body,
        signal: controller.signal,
      });

      clearTimeout(timer);

      if (response.status === 429 || response.status >= 500) {
        const retryHeader = response.headers.get("Retry-After");
        const backoffMs = retryHeader
          ? Math.min(Number(retryHeader) * 1000 || 2000, 10000)
          : 1000 * Math.pow(2, attempt);
        if (attempt < retries) {
          await sleep(backoffMs);
          continue;
        }
      }

      if (!response.ok) {
        const errBody = await response.text().catch(() => "");
        throw new Error(
          `HTTP ${response.status} from ${url.split("?")[0]}: ${errBody.slice(0, 200)}`
        );
      }

      const data = (await response.json()) as T;
      if (delayAfterMs > 0) await sleep(delayAfterMs);
      return data;
    } catch (error) {
      clearTimeout(timer);
      lastError = error;
      if (attempt < retries) {
        await sleep(800 * Math.pow(2, attempt));
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error(`Failed request to ${url.split("?")[0]}`);
}
