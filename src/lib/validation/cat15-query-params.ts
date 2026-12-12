import { z } from "zod";
import { normalizeUsStateFilter } from "@/config/geography/us-states";
import type { Cat01SortMode } from "@/types/cat01-discovery";
import type { AudienceType, EntityType, GovLevel } from "@/types/ingestion";

export type Cat15Tab = "programmes" | "providers" | "alerts";

export interface Cat15QueryFilters {
  q: string;
  state: string;
  stateOnly: boolean;
  subsection: string;
  ageGroup: string;
  incomeRule: string;
  housingStatus: string;
  entityType: "" | EntityType;
  level: "" | GovLevel;
  audience: "" | AudienceType;
  noIncomeTestOnly: boolean;
  renterReliefOnly: boolean;
  propertyTaxOnly: boolean;
  pensionRecoveryOnly: boolean;
  includeClosed: boolean;
  sort: Cat01SortMode;
  page: number;
  limit: number;
}

const booleanFlagSchema = z
  .enum(["true", "false", "1", "0"])
  .optional()
  .transform((v) => v === "true" || v === "1");

export const Cat15TabSchema = z
  .enum(["programmes", "providers", "alerts"])
  .catch("programmes");

export const Cat15OpportunitiesSearchSchema = z.object({
  q: z.string().trim().max(120).optional().default(""),
  state: z.string().trim().max(10).optional().default(""),
  stateOnly: booleanFlagSchema,
  subsection: z.string().trim().max(64).optional().default(""),
  ageGroup: z.string().trim().max(32).optional().default(""),
  incomeRule: z.string().trim().max(64).optional().default(""),
  housingStatus: z.string().trim().max(32).optional().default(""),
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
  noIncomeTestOnly: booleanFlagSchema,
  renterReliefOnly: booleanFlagSchema,
  propertyTaxOnly: booleanFlagSchema,
  pensionRecoveryOnly: booleanFlagSchema,
  includeClosed: booleanFlagSchema,
  sort: z.enum(["best", "deadline", "benefit", "recent"]).catch("best"),
  page: z.coerce.number().int().min(1).max(200).catch(1),
  limit: z.coerce.number().int().min(1).max(48).catch(18),
});

export function parseCat15OpportunitiesQuery(
  raw: Record<string, string | string[] | undefined>
): Cat15QueryFilters {
  const flat: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(raw)) {
    flat[k] = Array.isArray(v) ? v[0] : v;
  }
  const parsed = Cat15OpportunitiesSearchSchema.parse(flat);
  return {
    q: parsed.q,
    state: normalizeUsStateFilter(parsed.state),
    stateOnly: parsed.stateOnly,
    subsection: parsed.subsection,
    ageGroup: parsed.ageGroup,
    incomeRule: parsed.incomeRule,
    housingStatus: parsed.housingStatus,
    entityType: parsed.entityType,
    level: parsed.level,
    audience: parsed.audience,
    noIncomeTestOnly: parsed.noIncomeTestOnly,
    renterReliefOnly: parsed.renterReliefOnly,
    propertyTaxOnly: parsed.propertyTaxOnly,
    pensionRecoveryOnly: parsed.pensionRecoveryOnly,
    includeClosed: parsed.includeClosed,
    sort: parsed.sort as Cat01SortMode,
    page: parsed.page,
    limit: parsed.limit,
  };
}

export function parseCat15TabParam(
  raw: string | string[] | undefined
): Cat15Tab {
  const val = Array.isArray(raw) ? raw[0] : raw;
  return Cat15TabSchema.parse(val);
}

export const Cat15ProvidersQuerySchema = z.object({
  state: z.string().trim().max(10).optional().default(""),
  providerType: z.string().trim().max(80).optional().default(""),
  q: z.string().trim().max(120).optional().default(""),
  page: z.coerce.number().int().min(1).max(200).catch(1),
  limit: z.coerce.number().int().min(1).max(48).catch(18),
});

export const Cat15AlertsQuerySchema = z.object({
  agencySlug: z.string().trim().max(100).optional().default(""),
  q: z.string().trim().max(120).optional().default(""),
  page: z.coerce.number().int().min(1).max(100).catch(1),
  limit: z.coerce.number().int().min(1).max(30).catch(12),
});

export const Cat15QuickCheckSchema = z.object({
  state: z.string().trim().max(10).optional().default("CA"),
  taxYear: z.coerce
    .number()
    .int()
    .refine((v) => v === 2026 || v === 2027, { message: "Tax/benefit year must be 2026 or 2027" })
    .catch(2026),
  age: z.coerce.number().int().min(18).max(115).catch(66),
  householdSize: z.coerce.number().int().min(1).max(10).catch(1),
  annualMagiUsd: z.coerce.number().min(0).max(5_000_000).catch(24000),
  filingStatus: z
    .enum(["single", "hoh", "mfj", "mfs"])
    .catch("single"),
  housingStatus: z.enum(["homeowner", "renter"]).catch("homeowner"),
  bothSpouses65Plus: z
    .enum(["true", "false", "1", "0"])
    .optional()
    .transform((v) => v !== "false" && v !== "0"),
});
