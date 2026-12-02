import { z } from "zod";
import { normalizeUsStateFilter } from "@/config/geography/us-states";

export type FinderGoalKey =
  | "all"
  | "cash_food"
  | "housing"
  | "health_care"
  | "education_jobs"
  | "business_ngo_ag"
  | "energy_ev"
  | "legal_disaster";

const booleanFlagSchema = z
  .enum(["true", "false", "1", "0"])
  .optional()
  .transform((v) => v === "true" || v === "1");

export const FinderQuerySchema = z.object({
  q: z.string().trim().max(120).optional().default(""),
  state: z.string().trim().max(10).optional().default(""),
  stateOnly: booleanFlagSchema,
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
  goal: z
    .enum([
      "all",
      "cash_food",
      "housing",
      "health_care",
      "education_jobs",
      "business_ngo_ag",
      "energy_ev",
      "legal_disaster",
    ])
    .catch("all"),
  level: z.enum(["", "federal", "state", "county", "city"]).catch(""),
  grantsOnly: booleanFlagSchema,
  govOnly: booleanFlagSchema,
  page: z.coerce.number().int().min(1).max(200).catch(1),
  limit: z.coerce.number().int().min(1).max(36).catch(18),
});

export type FinderQueryFilters = z.infer<typeof FinderQuerySchema>;

export function parseFinderQuery(
  raw: Record<string, string | string[] | undefined>
): FinderQueryFilters {
  const flat: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(raw)) {
    flat[k] = Array.isArray(v) ? v[0] : v;
  }
  const parsed = FinderQuerySchema.parse(flat);
  return {
    ...parsed,
    state: normalizeUsStateFilter(parsed.state),
  };
}

export const LocalHelpQuerySchema = z.object({
  state: z.string().trim().max(10).optional().default(""),
  category: z.string().trim().max(4).optional().default(""),
  sourceClassification: z
    .enum(["", "government", "nonprofit_community"])
    .catch(""),
  openOnly: booleanFlagSchema,
  q: z.string().trim().max(120).optional().default(""),
  page: z.coerce.number().int().min(1).max(200).catch(1),
  limit: z.coerce.number().int().min(1).max(36).catch(18),
});

export const AlertsHubQuerySchema = z.object({
  category: z.string().trim().max(4).optional().default(""),
  agencySlug: z.string().trim().max(100).optional().default(""),
  q: z.string().trim().max(120).optional().default(""),
  page: z.coerce.number().int().min(1).max(100).catch(1),
  limit: z.coerce.number().int().min(1).max(30).catch(12),
});
