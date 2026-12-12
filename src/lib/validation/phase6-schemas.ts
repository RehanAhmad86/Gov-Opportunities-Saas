import { z } from "zod";
import { LIVE_CATEGORY_CODES } from "@/config/categories/category-registry";
import { US_STATES_AND_DC } from "@/config/geography/us-states";
import { isSafeHttpUrl } from "@/lib/formatting/display";
import {
  APPLICANT_PROFILES,
  CONCIERGE_REQUEST_STATUSES,
} from "@/models/MissingGrantRequest";
import { PIPELINE_PRIORITIES } from "@/models/PipelineItem";
import { FEEDBACK_STATUSES } from "@/models/PublicFeedback";

const VALID_STATE_CODES = new Set<string>(US_STATES_AND_DC.map((s) => s.code));

const SafeUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (u) => isSafeHttpUrl(u),
    "Official URL must start with http:// or https://."
  );

export const CreateMissingGrantRequestSchema = z
  .object({
    title: z.string().trim().min(5, "Enter a short title (at least 5 characters).").max(160),
    applicantProfile: z.enum(APPLICANT_PROFILES),
    state: z
      .string()
      .trim()
      .toUpperCase()
      .refine((s) => VALID_STATE_CODES.has(s), "Select a valid US state or DC."),
    countyOrCity: z.string().trim().max(100).optional().default(""),
    zip: z
      .string()
      .trim()
      .max(10)
      .refine(
        (v) => v === "" || /^\d{5}(-\d{4})?$/.test(v),
        "ZIP must be 5 digits (or leave blank)."
      )
      .optional()
      .default(""),
    categoryHints: z
      .array(
        z.string().refine((c) => LIVE_CATEGORY_CODES.has(c), "Invalid category code.")
      )
      .max(5)
      .optional()
      .default([]),
    needSummary: z
      .string()
      .trim()
      .min(25, "Describe your exact aid need (at least 25 characters).")
      .max(1500),
    targetAmountUsd: z.number().min(0).max(50000000).nullable().optional().default(null),
    deadlineNeededBy: z.string().trim().nullable().optional().default(null),
    grantsOnlyRequired: z.boolean().optional().default(false),
  })
  .strict();

export const CuratedOptionInputSchema = z
  .object({
    id: z.string().trim().max(80).optional(),
    title: z.string().trim().min(3).max(200),
    administeringAgency: z.string().trim().min(2).max(160),
    officialUrl: SafeUrlSchema,
    primaryCategory: z
      .string()
      .trim()
      .refine((c) => LIVE_CATEGORY_CODES.has(c), "Invalid category code."),
    isLoanNotGrant: z.boolean().default(false),
    estimatedBenefitText: z.string().trim().max(160).optional().default(""),
    estimatedAmountUsd: z.number().min(0).max(50000000).nullable().optional().default(null),
    eligibilityHighlight: z.string().trim().max(500).optional().default(""),
    deadlineDate: z.string().trim().nullable().optional().default(null),
    promoteToCatalog: z.boolean().optional().default(false),
  })
  .strict();

export const AdminFulfillRequestSchema = z
  .object({
    status: z.enum(CONCIERGE_REQUEST_STATUSES),
    staffResponseNote: z.string().trim().max(2000).optional().default(""),
    curatedOptions: z.array(CuratedOptionInputSchema).max(5).default([]),
  })
  .strict();

export const ImportCuratedOptionSchema = z
  .object({
    optionId: z.string().trim().min(1).max(80),
    priority: z.enum(PIPELINE_PRIORITIES).optional().default("medium"),
  })
  .strict();

export const PublicFeedbackSchema = z
  .object({
    name: z.string().trim().min(2, "Please enter your name.").max(80),
    email: z.string().trim().toLowerCase().email("Please enter a valid email address.").max(160),
    topic: z.string().trim().min(2).max(120),
    stateCode: z
      .string()
      .trim()
      .toUpperCase()
      .refine(
        (s) => s === "" || VALID_STATE_CODES.has(s),
        "Invalid state code."
      )
      .optional()
      .default(""),
    message: z
      .string()
      .trim()
      .min(10, "Please share a message of at least 10 characters.")
      .max(2000),
    // Optional invisible honeypot field to catch automated spam bots cleanly
    companyWebsite: z.string().max(120).optional().default(""),
  })
  .strict();

export const UpdateFeedbackStatusSchema = z
  .object({
    id: z.string().trim().min(12).max(40),
    status: z.enum(FEEDBACK_STATUSES),
  })
  .strict();

export type CreateMissingGrantRequestInput = z.infer<
  typeof CreateMissingGrantRequestSchema
>;
export type AdminFulfillRequestInput = z.infer<
  typeof AdminFulfillRequestSchema
>;
export type PublicFeedbackInput = z.infer<typeof PublicFeedbackSchema>;
