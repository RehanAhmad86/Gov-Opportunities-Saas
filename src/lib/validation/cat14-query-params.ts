import { z } from "zod";
import { normalizeUsStateFilter } from "@/config/geography/us-states";
import type { Cat01SortMode } from "@/types/cat01-discovery";
import type { AudienceType, EntityType, GovLevel } from "@/types/ingestion";

export type Cat14Tab = "programmes" | "providers" | "alerts";

export interface Cat14QueryFilters {
  q: string;
  state: string;
  stateOnly: boolean;
  subsection: string;
  domain: string;
  applicantRole: string;
  entityType: "" | EntityType;
  level: "" | GovLevel;
  audience: "" | AudienceType;
  waterRebatesOnly: boolean;
  noMatchOnly: boolean;
  greenBankOnly: boolean;
  includeClosed: boolean;
  sort: Cat01SortMode;
  page: number;
  limit: number;
}

const booleanFlagSchema = z
  .enum(["true", "false", "1", "0"])
  .optional()
  .transform((v) => v === "true" || v === "1");

export const Cat14TabSchema = z
  .enum(["programmes", "providers", "alerts"])
  .catch("programmes");

export const Cat14OpportunitiesSearchSchema = z.object({
  q: z.string().trim().max(120).optional().default(""),
  state: z.string().trim().max(10).optional().default(""),
  stateOnly: booleanFlagSchema,
  subsection: z.string().trim().max(64).optional().default(""),
  domain: z.string().trim().max(64).optional().default(""),
  applicantRole: z.string().trim().max(64).optional().default(""),
  entityType: z.enum(["", "programme", "opportunity", "service_provider"]).catch(""),
  level: z.enum(["", "federal", "state", "county", "city"]).catch(""),
  audience: z
    .enum([
      "",
      "individual",
      "family",
      "student",
      "homeowner",
      "business",
      "nonprofit",
      "senior",
      "disability",
      "veteran",
      "farmer",
    ])
    .catch(""),
  waterRebatesOnly: booleanFlagSchema,
  noMatchOnly: booleanFlagSchema,
  greenBankOnly: booleanFlagSchema,
  includeClosed: booleanFlagSchema,
  sort: z.enum(["best", "deadline", "benefit", "recent"]).catch("best"),
  page: z.coerce.number().int().min(1).max(200).catch(1),
  limit: z.coerce.number().int().min(1).max(48).catch(18),
});

export function parseCat14OpportunitiesQuery(
  raw: Record<string, string | string[] | undefined>
): Cat14QueryFilters {
  const flat: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(raw)) {
    flat[k] = Array.isArray(v) ? v[0] : v;
  }
  const parsed = Cat14OpportunitiesSearchSchema.parse(flat);
  return {
    q: parsed.q,
    state: normalizeUsStateFilter(parsed.state),
    stateOnly: parsed.stateOnly,
    subsection: parsed.subsection,
    domain: parsed.domain,
    applicantRole: parsed.applicantRole,
    entityType: parsed.entityType,
    level: parsed.level,
    audience: parsed.audience,
    waterRebatesOnly: parsed.waterRebatesOnly,
    noMatchOnly: parsed.noMatchOnly,
    greenBankOnly: parsed.greenBankOnly,
    includeClosed: parsed.includeClosed,
    sort: parsed.sort as Cat01SortMode,
    page: parsed.page,
    limit: parsed.limit,
  };
}

export function parseCat14TabParam(
  raw: string | string[] | undefined
): Cat14Tab {
  const val = Array.isArray(raw) ? raw[0] : raw;
  return Cat14TabSchema.parse(val);
}

export const Cat14ProvidersQuerySchema = z.object({
  state: z.string().trim().max(10).optional().default(""),
  providerType: z.string().trim().max(80).optional().default(""),
  q: z.string().trim().max(120).optional().default(""),
  page: z.coerce.number().int().min(1).max(200).catch(1),
  limit: z.coerce.number().int().min(1).max(48).catch(18),
});

export const Cat14AlertsQuerySchema = z.object({
  agencySlug: z.string().trim().max(100).optional().default(""),
  q: z.string().trim().max(120).optional().default(""),
  page: z.coerce.number().int().min(1).max(100).catch(1),
  limit: z.coerce.number().int().min(1).max(30).catch(12),
});
