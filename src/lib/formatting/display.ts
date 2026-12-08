export function cleanDisplaySummary(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().replace(/[,;:\s]+$/, "");
  return trimmed.length > 0 ? trimmed : null;
}

export function getSafeHostname(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./i, "");
  } catch {
    return null;
  }
}

export function isSafeHttpUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCompactUsd(amount: number): string {
  if (amount >= 1_000_000_000_000) {
    return `$${(amount / 1_000_000_000_000).toFixed(2)}T`;
  }
  if (amount >= 1_000_000_000) {
    return `$${(amount / 1_000_000_000).toFixed(2)}B`;
  }
  if (amount >= 1_000_000) {
    return `$${(amount / 1_000_000).toFixed(1)}M`;
  }
  if (amount >= 1_000) {
    return `$${(amount / 1_000).toFixed(0)}K`;
  }
  return formatUsd(amount);
}

/**
 * Parses flexible dollar inputs including scaled suffixes like "2.5B", "$500M",
 * "75K", "1.2 billion", or combines a base numeric value with a unit multiplier.
 */
export function parseFlexibleUsdInput(
  raw: string,
  unitMultiplier: 1 | 1_000 | 1_000_000 | 1_000_000_000 = 1
): number | null {
  const cleaned = raw.replace(/[$,\s]/g, "").trim().toLowerCase();
  if (!cleaned) return null;

  const match = cleaned.match(
    /^(\d+(?:\.\d+)?)(k|thousand|m|mil|million|b|bil|billion|t|trillion)?$/
  );
  if (!match) return null;

  const base = Number(match[1]);
  if (!Number.isFinite(base) || base < 0) return null;

  const suffix = match[2];
  let mult = unitMultiplier;
  if (suffix === "k" || suffix === "thousand") mult = 1_000;
  else if (suffix === "m" || suffix === "mil" || suffix === "million")
    mult = 1_000_000;
  else if (suffix === "b" || suffix === "bil" || suffix === "billion")
    mult = 1_000_000_000;
  else if (suffix === "t" || suffix === "trillion") {
    return Math.round(base * 1_000_000_000_000);
  }

  return Math.round(base * mult);
}

export function formatIsoDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}
