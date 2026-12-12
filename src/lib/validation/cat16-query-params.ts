import { z } from "zod";
import { normalizeUsStateFilter } from "@/config/geography/us-states";
import type { Cat01SortMode } from "@/types/cat01-discovery";
import type { AudienceType, EntityType, GovLevel } from "@/types/ingestion";

export type Cat16Tab = "programmes" | "providers" | "alerts";

export interface Cat16QueryFilters {
  q: string;
  state: string;
  stateOnly: boolean;
  subsection: string;
  targetGroup: string;
  vaRating: string;
  entityType: "" | EntityType;
  level: "" | GovLevel;
  audience: "" | AudienceType;
  ableUnder46Only: boolean;
  noIncomeTestOnly: boolean;
  propertyTaxOnly: boolean;
  giBillVettecOnly: boolean;
  includeClosed: boolean;
  sort: Cat01SortMode;
  page: number;
  limit: number;
}

const booleanFlagSchema = z
  .enum(["true", "false", "1", "0"])
  .optional()
  .transform((v) => v === "true" || v === "1");

export const Cat16TabSchema = z
  .enum(["programmes", "providers", "alerts"])
  .catch("programmes");

export const Cat16OpportunitiesSearchSchema = z.object({
  q: z.string().trim().max(120).optional().default(""),
  state: z.string().trim().max(10).optional().default(""),
  stateOnly: booleanFlagSchema,
  subsection: z.string().trim().max(64).optional().default(""),
  targetGroup: z.string().trim().max(64).optional().default(""),
  vaRating: z.string().trim().max(16).optional().default(""),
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
  ableUnder46Only: booleanFlagSchema,
  noIncomeTestOnly: booleanFlagSchema,
  propertyTaxOnly: booleanFlagSchema,
  giBillVettecOnly: booleanFlagSchema,
  includeClosed: booleanFlagSchema,
  sort: z.enum(["best", "deadline", "benefit", "recent"]).catch("best"),
  page: z.coerce.number().int().min(1).max(200).catch(1),
  limit: z.coerce.number().int().min(1).max(48).catch(18),
});

export function parseCat16OpportunitiesQuery(
  raw: Record<string, string | string[] | undefined>
): Cat16QueryFilters {
  const flat: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(raw)) {
    flat[k] = Array.isArray(v) ? v[0] : v;
  }
  const parsed = Cat16OpportunitiesSearchSchema.parse(flat);
  return {
    q: parsed.q,
    state: normalizeUsStateFilter(parsed.state),
    stateOnly: parsed.stateOnly,
    subsection: parsed.subsection,
    targetGroup: parsed.targetGroup,
    vaRating: parsed.vaRating,
    entityType: parsed.entityType,
    level: parsed.level,
    audience: parsed.audience,
    ableUnder46Only: parsed.ableUnder46Only,
    noIncomeTestOnly: parsed.noIncomeTestOnly,
    propertyTaxOnly: parsed.propertyTaxOnly,
    giBillVettecOnly: parsed.giBillVettecOnly,
    includeClosed: parsed.includeClosed,
    sort: parsed.sort as Cat01SortMode,
    page: parsed.page,
    limit: parsed.limit,
  };
}

export function parseCat16TabParam(
  raw: string | string[] | undefined
): Cat16Tab {
  const val = Array.isArray(raw) ? raw[0] : raw;
  return Cat16TabSchema.parse(val);
}

export const Cat16ProvidersQuerySchema = z.object({
  state: z.string().trim().max(10).optional().default(""),
  providerType: z.string().trim().max(80).optional().default(""),
  q: z.string().trim().max(120).optional().default(""),
  page: z.coerce.number().int().min(1).max(200).catch(1),
  limit: z.coerce.number().int().min(1).max(48).catch(18),
});

export const Cat16AlertsQuerySchema = z.object({
  agencySlug: z.string().trim().max(100).optional().default(""),
  q: z.string().trim().max(120).optional().default(""),
  page: z.coerce.number().int().min(1).max(100).catch(1),
  limit: z.coerce.number().int().min(1).max(30).catch(12),
});

export const Cat16GidsScreenerSchema = z.object({
  state: z.string().trim().max(10).optional().default("TX"),
  schoolQuery: z.string().trim().max(80).optional().default("university"),
  track: z
    .enum(["veteran", "civilian_disability", "caregiver_survivor"])
    .catch("veteran"),
  vaRatingPct: z.coerce.number().int().min(0).max(100).catch(50),
  disabilityOnsetAge: z.coerce.number().int().min(0).max(100).catch(35),
  monthlyEarningsUsd: z.coerce.number().min(0).max(50000).catch(1200),
  isBlind: z
    .enum(["true", "false", "1", "0"])
    .optional()
    .transform((v) => v === "true" || v === "1"),
});
