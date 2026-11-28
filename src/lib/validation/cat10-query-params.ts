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

export type Cat10Tab = "programmes" | "providers" | "alerts";

export interface Cat10QueryFilters {
  q: string;
  state: string;
  stateOnly: boolean;
  subsection: string;
  entityType: "" | EntityType;
  level: "" | GovLevel;
  assistanceType: "" | AssistanceType;
  audience: "" | AudienceType;
  fundingInstrument: string;
  businessType: string;
  noMatchOnly: boolean;
  noSamUeiOnly: boolean;
  grantsOnly: boolean;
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

export const Cat10TabSchema = z
  .enum(["programmes", "providers", "alerts"])
  .catch("programmes");

export const Cat10OpportunitiesSearchSchema = z.object({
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
  fundingInstrument: z.string().trim().max(64).optional().default(""),
  businessType: z.string().trim().max(64).optional().default(""),
  noMatchOnly: booleanFlagSchema,
  noSamUeiOnly: booleanFlagSchema,
  grantsOnly: booleanFlagSchema,
  sourceClassification: z
    .enum(["", "government", "nonprofit_community", "private_foundation"])
    .catch(""),
  includeClosed: booleanFlagSchema,
  sort: z.enum(["best", "deadline", "benefit", "recent"]).catch("best"),
  page: z.coerce.number().int().min(1).max(200).catch(1),
  limit: z.coerce.number().int().min(1).max(48).catch(18),
});

export function parseCat10OpportunitiesQuery(
  raw: Record<string, string | string[] | undefined>
): Cat10QueryFilters {
  const flat: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(raw)) {
    flat[k] = Array.isArray(v) ? v[0] : v;
  }
  const parsed = Cat10OpportunitiesSearchSchema.parse(flat);
  return {
    q: parsed.q,
    state: normalizeUsStateFilter(parsed.state),
    stateOnly: parsed.stateOnly,
    subsection: parsed.subsection,
    entityType: parsed.entityType,
    level: parsed.level,
    assistanceType: parsed.assistanceType,
    audience: parsed.audience,
    fundingInstrument: parsed.fundingInstrument,
    businessType: parsed.businessType,
    noMatchOnly: parsed.noMatchOnly,
    noSamUeiOnly: parsed.noSamUeiOnly,
    grantsOnly: parsed.grantsOnly,
    sourceClassification: parsed.sourceClassification,
    includeClosed: parsed.includeClosed,
    sort: parsed.sort as Cat01SortMode,
    page: parsed.page,
    limit: parsed.limit,
  };
}

export function parseCat10TabParam(
  raw: string | string[] | undefined
): Cat10Tab {
  const val = Array.isArray(raw) ? raw[0] : raw;
  return Cat10TabSchema.parse(val);
}

export const Cat10ProvidersQuerySchema = z.object({
  state: z.string().trim().max(10).optional().default(""),
  providerType: z.string().trim().max(80).optional().default(""),
  q: z.string().trim().max(120).optional().default(""),
  page: z.coerce.number().int().min(1).max(200).catch(1),
  limit: z.coerce.number().int().min(1).max(48).catch(18),
});

export const Cat10AlertsQuerySchema = z.object({
  agencySlug: z.string().trim().max(80).optional().default(""),
  q: z.string().trim().max(120).optional().default(""),
  page: z.coerce.number().int().min(1).max(200).catch(1),
  limit: z.coerce.number().int().min(1).max(48).catch(12),
});
