import { z } from "zod";
import { LIVE_CATEGORY_CODES } from "@/config/categories/category-registry";
import { US_STATES_AND_DC } from "@/config/geography/us-states";
import {
  APPLICANT_TRACKS,
  DIGEST_FREQUENCIES,
} from "@/models/UserPreference";

export const VALID_US_STATES_SET = new Set(US_STATES_AND_DC.map((s) => s.code));

export const VALID_AUDIENCE_VALUES = [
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
] as const;

export const VALID_AUDIENCES_SET = new Set<string>(VALID_AUDIENCE_VALUES);

const VALID_STATES = VALID_US_STATES_SET;
const VALID_AUDIENCES = VALID_AUDIENCE_VALUES;

const VALID_GOALS = [
  "all",
  "cash_food",
  "housing",
  "health_care",
  "education_jobs",
  "business_ngo_ag",
  "energy_ev",
  "legal_disaster",
] as const;

export const UpdatePreferenceSchema = z
  .object({
    primaryState: z
      .string()
      .trim()
      .toUpperCase()
      .refine((v) => !v || VALID_STATES.has(v), "Invalid US state code.")
      .default(""),
    additionalStates: z
      .array(
        z
          .string()
          .trim()
          .toUpperCase()
          .refine((v) => VALID_STATES.has(v), "Invalid additional state code.")
      )
      .max(10)
      .default([]),
    county: z.string().trim().max(80).default(""),
    zip: z
      .string()
      .trim()
      .refine(
        (v) => !v || /^\d{5}(-\d{4})?$/.test(v),
        "Enter a valid 5-digit US ZIP code."
      )
      .default(""),
    includeNationalFederal: z.boolean().default(true),
    includeRfpMatches: z.boolean().default(false),
    categoryCodes: z
      .array(
        z
          .string()
          .trim()
          .refine((c) => LIVE_CATEGORY_CODES.has(c), "Invalid category code.")
      )
      .max(17)
      .default([]),
    entityTypes: z.array(z.enum(VALID_AUDIENCES)).max(10).default([]),
    applicantTrack: z.enum(APPLICANT_TRACKS).default(""),
    grantsOnly: z.boolean().default(false),
    govOnly: z.boolean().default(false),
    minAwardUsd: z.number().min(0).max(50000000).nullable().default(null),
    emailEnabled: z.boolean().default(false),
    digestFrequency: z.enum(DIGEST_FREQUENCIES).default("monthly"),
    preferredSendHourLocal: z.number().int().min(0).max(23).default(9),
    notifyNewMatchingGrants: z.boolean().default(true),
    notifyDeadlineDaysBefore: z
      .array(z.number().int().min(1).max(60))
      .max(5)
      .default([14, 3]),
    notifyPolicyChanges: z.boolean().default(true),
    notifyRuleUpdates: z.boolean().default(true),
  })
  .strict();

export const CreateFinderPresetSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Preset name must be at least 2 characters.")
      .max(60, "Preset name must be 60 characters or fewer."),
    q: z.string().trim().max(120).optional().default(""),
    state: z
      .string()
      .trim()
      .toUpperCase()
      .refine((v) => !v || VALID_STATES.has(v), "Invalid state code.")
      .optional()
      .default(""),
    goal: z.enum(VALID_GOALS).optional().default("all"),
    audience: z
      .union([z.literal(""), z.enum(VALID_AUDIENCES)])
      .optional()
      .default(""),
    level: z
      .enum(["", "federal", "state", "county", "city"])
      .optional()
      .default(""),
    grantsOnly: z.boolean().optional().default(false),
    govOnly: z.boolean().optional().default(false),
  })
  .strict();

export const CalendarFeedActionSchema = z
  .object({
    action: z.enum(["enable_or_rotate", "disable"]),
  })
  .strict();

export type UpdatePreferenceInput = z.infer<typeof UpdatePreferenceSchema>;
export type CreateFinderPresetInput = z.infer<typeof CreateFinderPresetSchema>;
