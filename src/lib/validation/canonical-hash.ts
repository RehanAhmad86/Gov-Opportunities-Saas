import { createHash } from "node:crypto";

const DEFAULT_VOLATILE_KEYS = new Set([
  "lastRefresh",
  "fetchedAt",
  "lastVerifiedAt",
  "_score",
  "last_harvested_date",
]);

function normalizeForSort(
  value: unknown,
  stripKeys: Set<string>
): unknown {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) {
    return value.map((item) => normalizeForSort(item, stripKeys));
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    const keys = Object.keys(value as Record<string, unknown>)
      .filter((k) => !stripKeys.has(k))
      .sort();
    for (const k of keys) {
      out[k] = normalizeForSort((value as Record<string, unknown>)[k], stripKeys);
    }
    return out;
  }
  return value;
}

export function sortedJsonStringify(
  value: unknown,
  extraStripKeys: string[] = []
): string {
  const stripSet = new Set(DEFAULT_VOLATILE_KEYS);
  for (const key of extraStripKeys) stripSet.add(key);
  return JSON.stringify(normalizeForSort(value, stripSet));
}

export function computeDeterministicHash(params: {
  payload: unknown;
  mapperVersion: number;
  fplReferenceYear?: number;
  extraStripKeys?: string[];
}): string {
  const normalized = sortedJsonStringify(
    {
      mapperVersion: params.mapperVersion,
      fplReferenceYear: params.fplReferenceYear ?? null,
      payload: params.payload,
    },
    params.extraStripKeys
  );
  return createHash("sha256").update(normalized, "utf8").digest("hex");
}

function isEmptyValue(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  if (typeof val === "string" && val.trim() === "") return true;
  if (Array.isArray(val) && val.length === 0) return true;
  return false;
}

export function stripEmptyValuesForUpdate(
  input: Record<string, unknown>
): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {};

  for (const [key, val] of Object.entries(input)) {
    if (isEmptyValue(val)) continue;
    if (
      typeof val === "object" &&
      !(val instanceof Date) &&
      !Array.isArray(val)
    ) {
      const nested = stripEmptyValuesForUpdate(val as Record<string, unknown>);
      if (Object.keys(nested).length > 0) {
        cleaned[key] = nested;
      }
      continue;
    }
    cleaned[key] = val;
  }

  return cleaned;
}
