const NAMED_ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
  "&rsquo;": "'",
  "&lsquo;": "'",
  "&rdquo;": '"',
  "&ldquo;": '"',
  "&ndash;": "-",
  "&mdash;": "-",
  "&nbsp;": " ",
};

const JUNK_STRINGS = new Set([
  "",
  "n/a",
  "na",
  "none",
  "null",
  "undefined",
  "tbd",
  "not applicable",
  "refer to nofo",
  "see announcement",
]);

const ACRONYMS = new Set([
  "US",
  "USA",
  "SNAP",
  "TANF",
  "WIC",
  "TEFAP",
  "LIHEAP",
  "CSBG",
  "EFSP",
  "EITC",
  "CTC",
  "ACTC",
  "FEMA",
  "IHP",
  "HUD",
  "HHS",
  "USDA",
  "IRS",
  "ACF",
  "ASPE",
  "FPL",
  "SAM",
  "ALN",
  "CFDA",
  "DC",
  "VITA",
  "TCE",
]);

export function decodeHtmlEntities(input: string): string {
  let text = input;
  for (let pass = 0; pass < 2; pass++) {
    text = text.replace(
      /&(?:amp|lt|gt|quot|apos|rsquo|lsquo|rdquo|ldquo|ndash|mdash|nbsp|#39);/gi,
      (match) => NAMED_ENTITIES[match.toLowerCase()] ?? match
    );
    text = text.replace(/&#(\d+);/g, (_, num) =>
      String.fromCharCode(Number(num))
    );
  }
  return text;
}

export function sanitizeHtmlToText(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const withoutScripts = raw
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:p|div|li|tr|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, " ");

  const decoded = decodeHtmlEntities(withoutScripts)
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (JUNK_STRINGS.has(decoded.toLowerCase())) return undefined;
  return decoded;
}

export function scrubJunkString(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const cleaned = decodeHtmlEntities(raw).replace(/\s+/g, " ").trim();
  if (JUNK_STRINGS.has(cleaned.toLowerCase())) return undefined;
  return cleaned;
}

export function smartTitleCase(raw: string): string {
  const letters = raw.replace(/[^a-zA-Z]/g, "");
  const isAllCaps =
    letters.length > 4 && letters === letters.toUpperCase();
  if (!isAllCaps) return raw.trim();

  return raw
    .trim()
    .split(/\s+/)
    .map((word) => {
      const upper = word.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
      if (ACRONYMS.has(upper)) return word.toUpperCase();
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(" ");
}

export function buildShortSummary(
  text: string | undefined,
  maxLength = 180
): string | undefined {
  if (!text) return undefined;
  const singleLine = text.replace(/\s+/g, " ").trim();
  if (singleLine.length <= maxLength) return singleLine;
  const sliced = singleLine.slice(0, maxLength);
  const lastSpace = sliced.lastIndexOf(" ");
  return `${(lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced).trim()}...`;
}

export function toSlug(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
}
