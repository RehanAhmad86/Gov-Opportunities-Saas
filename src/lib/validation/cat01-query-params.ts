import { z } from "zod";
import { normalizeUsStateFilter } from "@/config/geography/us-states";
import type { Cat01QueryFilters, Cat01SortMode, Cat01Tab } from "@/types/cat01-discovery";

const booleanFlagSchema = z
  .enum(["true", "false", "1", "0"])
  .optional()
  .transform((v) => v === "true" || v === "1");

export const Cat01TabSchema = z
  .enum(["programmes", "calculator", "providers", "alerts"])
  .catch("programmes");

export const OpportunitiesSearchSchema = z.object({
  q: z.string().trim().max(120).optional().default(""),
  state: z.string().trim().max(10).optional().default(""),
  stateOnly: booleanFlagSchema,
  subsection: z.string().trim().max(64).optional().default(""),
  entityType: z
    .enum(["", "programme", "opportunity", "service_provider"])
    .catch(""),
  level: z.enum(["", "federal", "state", "county", "city"]).catch(""),
  assistanceType: z
    .enum(["", "grant", "rebate", "tax_credit", "loan", "voucher", "cash", "free_service", "training", "legal_aid"])
    .catch(""),
  audience: z
    .enum(["", "individual", "family", "student", "homeowner", "business", "nonprofit", "senior", "disability", "veteran", "farmer"])
    .catch(""),
  includeClosed: booleanFlagSchema,
  sort: z.enum(["best", "deadline", "benefit", "recent"]).catch("best"),
  page: z.coerce.number().int().min(1).max(200).catch(1),
  limit: z.coerce.number().int().min(1).max(48).catch(18),
});

export function parseOpportunitiesQuery(
  raw: Record<string, string | string[] | undefined>
): Cat01QueryFilters {
  const flat: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(raw)) {
    flat[k] = Array.isArray(v) ? v[0] : v;
  }
  const parsed = OpportunitiesSearchSchema.parse(flat);
  return {
    q: parsed.q,
    state: normalizeUsStateFilter(parsed.state),
    stateOnly: parsed.stateOnly,
    subsection: parsed.subsection,
    entityType: parsed.entityType,
    level: parsed.level,
    assistanceType: parsed.assistanceType,
    audience: parsed.audience,
    includeClosed: parsed.includeClosed,
    sort: parsed.sort as Cat01SortMode,
    page: parsed.page,
    limit: parsed.limit,
  };
}

export function parseTabParam(
  raw: string | string[] | undefined
): Cat01Tab {
  const val = Array.isArray(raw) ? raw[0] : raw;
  return Cat01TabSchema.parse(val);
}

export const ProvidersQuerySchema = z.object({
  state: z.string().trim().max(10).optional().default(""),
  providerType: z.string().trim().max(80).optional().default(""),
  parentCanonicalKey: z.string().trim().max(100).optional().default(""),
  q: z.string().trim().max(120).optional().default(""),
  page: z.coerce.number().int().min(1).max(200).catch(1),
  limit: z.coerce.number().int().min(1).max(48).catch(18),
});

export const FplQuerySchema = z.object({
  state: z.string().trim().max(10).optional().default("US"),
  householdSize: z.coerce.number().int().min(1).max(20).catch(3),
  incomeUsd: z
    .union([z.literal(""), z.coerce.number().min(0).max(10_000_000)])
    .optional()
    .transform((v) => (typeof v === "number" ? v : null)),
});

export const AlertsQuerySchema = z.object({
  agencySlug: z.string().trim().max(100).optional().default(""),
  q: z.string().trim().max(120).optional().default(""),
  page: z.coerce.number().int().min(1).max(200).catch(1),
  limit: z.coerce.number().int().min(1).max(48).catch(12),
});
