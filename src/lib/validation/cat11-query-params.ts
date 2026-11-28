import { z } from "zod";
import { normalizeUsStateFilter } from "@/config/geography/us-states";
import type { Cat01SortMode } from "@/types/cat01-discovery";
import type {
  AudienceType,
  EntityType,
  GovLevel,
  SourceClassification,
} from "@/types/ingestion";

export type Cat11Tab = "programmes" | "providers" | "alerts";

export interface Cat11QueryFilters {
  q: string;
  state: string;
  stateOnly: boolean;
  subsection: string;
  entityType: "" | EntityType;
  level: "" | GovLevel;
  audience: "" | AudienceType;
  orgStatus: string;
  ntee: string;
  generalOperatingOnly: boolean;
  noMatchOnly: boolean;
  noLoiOnly: boolean;
  sourceClassification: "" | SourceClassification;
  foundationsOnly: boolean;
  includeClosed: boolean;
  sort: Cat01SortMode;
  page: number;
  limit: number;
}

const booleanFlagSchema = z
  .enum(["true", "false", "1", "0"])
  .optional()
  .transform((v) => v === "true" || v === "1");

export const Cat11TabSchema = z
  .enum(["programmes", "providers", "alerts"])
  .catch("programmes");

export const Cat11OpportunitiesSearchSchema = z.object({
  q: z.string().trim().max(120).optional().default(""),
  state: z.string().trim().max(10).optional().default(""),
  stateOnly: booleanFlagSchema,
  subsection: z.string().trim().max(64).optional().default(""),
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
  orgStatus: z.string().trim().max(64).optional().default(""),
  ntee: z.string().trim().max(16).optional().default(""),
  generalOperatingOnly: booleanFlagSchema,
  noMatchOnly: booleanFlagSchema,
  noLoiOnly: booleanFlagSchema,
  sourceClassification: z
    .enum(["", "government", "nonprofit_community", "private_foundation"])
    .catch(""),
  foundationsOnly: booleanFlagSchema,
  includeClosed: booleanFlagSchema,
  sort: z.enum(["best", "deadline", "benefit", "recent"]).catch("best"),
  page: z.coerce.number().int().min(1).max(200).catch(1),
  limit: z.coerce.number().int().min(1).max(48).catch(18),
});

export function parseCat11OpportunitiesQuery(
  raw: Record<string, string | string[] | undefined>
): Cat11QueryFilters {
  const flat: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(raw)) {
    flat[k] = Array.isArray(v) ? v[0] : v;
  }
  const parsed = Cat11OpportunitiesSearchSchema.parse(flat);
  return {
    q: parsed.q,
    state: normalizeUsStateFilter(parsed.state),
    stateOnly: parsed.stateOnly,
    subsection: parsed.subsection,
    entityType: parsed.entityType,
    level: parsed.level,
    audience: parsed.audience,
    orgStatus: parsed.orgStatus,
    ntee: parsed.ntee,
    generalOperatingOnly: parsed.generalOperatingOnly,
    noMatchOnly: parsed.noMatchOnly,
    noLoiOnly: parsed.noLoiOnly,
    sourceClassification: parsed.sourceClassification,
    foundationsOnly: parsed.foundationsOnly,
    includeClosed: parsed.includeClosed,
    sort: parsed.sort as Cat01SortMode,
    page: parsed.page,
    limit: parsed.limit,
  };
}

export function parseCat11TabParam(
  raw: string | string[] | undefined
): Cat11Tab {
  const val = Array.isArray(raw) ? raw[0] : raw;
  return Cat11TabSchema.parse(val);
}

export const Cat11ProvidersQuerySchema = z.object({
  state: z.string().trim().max(10).optional().default(""),
  providerType: z.string().trim().max(80).optional().default(""),
  q: z.string().trim().max(120).optional().default(""),
  page: z.coerce.number().int().min(1).max(200).catch(1),
  limit: z.coerce.number().int().min(1).max(48).catch(18),
});

export const Cat11AlertsQuerySchema = z.object({
  agencySlug: z.string().trim().max(80).optional().default(""),
  q: z.string().trim().max(120).optional().default(""),
  page: z.coerce.number().int().min(1).max(200).catch(1),
  limit: z.coerce.number().int().min(1).max(48).catch(12),
});
