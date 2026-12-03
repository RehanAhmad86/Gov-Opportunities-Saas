export function sanitizeNextPath(
  raw: string | string[] | null | undefined,
  fallback = "/account"
): string {
  const val = Array.isArray(raw) ? raw[0] : raw;
  if (!val || typeof val !== "string") return fallback;
  const trimmed = val.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    trimmed.includes("\r") ||
    trimmed.includes("\n")
  ) {
    return fallback;
  }
  return trimmed;
}
