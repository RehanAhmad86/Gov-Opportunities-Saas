import { z } from "zod";
import { normalizeUsStateFilter } from "@/config/geography/us-states";
import type { Cat01SortMode } from "@/types/cat01-discovery";
import type {
  AssistanceType,
  AudienceType,
  EntityType,
  GovLevel,
  SourceClassification,
} from "@/types/ingestion";

export type Cat05Tab = "programmes" | "providers" | "utility" | "alerts";

export interface Cat05QueryFilters {
  q: string;
  state: string;
  stateOnly: boolean;
  subsection: string;
  entityType: "" | EntityType;
  level: "" | GovLevel;
  assistanceType: "" | AssistanceType;
  audience: "" | AudienceType;
  housingRole: "" | "homeowner" | "renter";
  technology: string;
  sourceClassification: "" | SourceClassification;
  includeClosed: boolean;
  sort: Cat01SortMode;
  page: number;
  limit: number;
}

const booleanFlagSchema = z
  .enum(["true", "false", "1", "0"])
  .optional()
  .transform((v) => v === "true" || v === "1");

export const Cat05TabSchema = z
  .enum(["programmes", "providers", "utility", "alerts"])
  .catch("programmes");

export const Cat05OpportunitiesSearchSchema = z.object({
  q: z.string().trim().max(120).optional().default(""),
  state: z.string().trim().max(10).optional().default(""),
  stateOnly: booleanFlagSchema,
  subsection: z.string().trim().max(64).optional().default(""),
  entityType: z.enum(["", "programme", "opportunity", "service_provider"]).catch(""),
  level: z.enum(["", "federal", "state", "county", "city"]).catch(""),
  assistanceType: z
    .enum([
      "",
      "grant",
      "rebate",
      "tax_credit",
      "loan",
      "voucher",
      "cash",
      "free_service",
      "training",
      "legal_aid",
    ])
    .catch(""),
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
  housingRole: z.enum(["", "homeowner", "renter"]).catch(""),
  technology: z.string().trim().max(48).optional().default(""),
  sourceClassification: z
    .enum(["", "government", "nonprofit_community", "private_foundation"])
    .catch(""),
  includeClosed: booleanFlagSchema,
  sort: z.enum(["best", "deadline", "benefit", "recent"]).catch("best"),
  page: z.coerce.number().int().min(1).max(200).catch(1),
  limit: z.coerce.number().int().min(1).max(48).catch(18),
});

export function parseCat05OpportunitiesQuery(
  raw: Record<string, string | string[] | undefined>
): Cat05QueryFilters {
  const flat: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(raw)) {
    flat[k] = Array.isArray(v) ? v[0] : v;
  }
  const parsed = Cat05OpportunitiesSearchSchema.parse(flat);
  return {
    q: parsed.q,
    state: normalizeUsStateFilter(parsed.state),
    stateOnly: parsed.stateOnly,
    subsection: parsed.subsection,
    entityType: parsed.entityType,
    level: parsed.level,
    assistanceType: parsed.assistanceType,
    audience: parsed.audience,
    housingRole: parsed.housingRole,
    technology: parsed.technology,
    sourceClassification: parsed.sourceClassification,
    includeClosed: parsed.includeClosed,
    sort: parsed.sort as Cat01SortMode,
    page: parsed.page,
    limit: parsed.limit,
  };
}

export function parseCat05TabParam(
  raw: string | string[] | undefined
): Cat05Tab {
  const val = Array.isArray(raw) ? raw[0] : raw;
  return Cat05TabSchema.parse(val);
}

export const Cat05ProvidersQuerySchema = z.object({
  state: z.string().trim().max(10).optional().default(""),
  providerType: z.string().trim().max(80).optional().default(""),
  q: z.string().trim().max(120).optional().default(""),
  page: z.coerce.number().int().min(1).max(200).catch(1),
  limit: z.coerce.number().int().min(1).max(48).catch(18),
});

export const Cat05AlertsQuerySchema = z.object({
  agencySlug: z.string().trim().max(80).optional().default(""),
  q: z.string().trim().max(120).optional().default(""),
  page: z.coerce.number().int().min(1).max(200).catch(1),
  limit: z.coerce.number().int().min(1).max(48).catch(12),
});

export const Cat05UtilityLookupSchema = z.object({
  zip: z
    .string()
    .trim()
    .regex(/^\d{5}$/, "Enter a valid 5-digit U.S. ZIP code."),
});
