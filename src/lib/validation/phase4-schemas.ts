import { z } from "zod";
import { LIVE_CATEGORY_CODES } from "@/config/categories/category-registry";
import { isSafeHttpUrl } from "@/lib/formatting/display";
import {
  READINESS_STATUSES,
  READINESS_TRACKS,
} from "@/models/DocumentReadiness";
import {
  DENIAL_REASON_CODES,
  PIPELINE_PRIORITIES,
  PIPELINE_STAGES,
} from "@/models/PipelineItem";

const SafeUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine((u) => isSafeHttpUrl(u), "Official URL must start with http:// or https://.");

const ChecklistPatchItemSchema = z
  .object({
    id: z.string().trim().min(1).max(80),
    label: z.string().trim().min(1).max(220),
    required: z.boolean().default(true),
    completed: z.boolean(),
    completedAt: z.string().nullable().optional(),
  })
  .strict();

const MAX_AWARD_USD = 1_000_000_000_000; // $1 Trillion ceiling for multi-billion institutional grants

export const CreatePipelineItemSchema = z
  .object({
    opportunityId: z.string().trim().optional(),
    title: z.string().trim().min(2).max(200).optional(),
    department: z.string().trim().max(160).optional().default(""),
    primaryCategory: z
      .string()
      .trim()
      .refine((c) => LIVE_CATEGORY_CODES.has(c), "Invalid category code.")
      .optional()
      .default("01"),
    officialUrl: SafeUrlSchema.optional(),
    isLoanNotGrant: z.boolean().optional().default(false),
    estimatedAwardUsd: z
      .number()
      .min(0)
      .max(MAX_AWARD_USD)
      .nullable()
      .optional(),
    customDeadlineAt: z.string().trim().nullable().optional(),
    remindMeAt: z.string().trim().nullable().optional(),
    priority: z.enum(PIPELINE_PRIORITIES).optional().default("medium"),
    notes: z.string().trim().max(2000).optional().default(""),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (!data.opportunityId && (!data.title || !data.officialUrl)) {
      ctx.addIssue({
        code: "custom",
        path: ["title"],
        message:
          "Provide an opportunityId or manual program title and officialUrl.",
      });
    }
  });

export const UpdatePipelineItemSchema = z
  .object({
    title: z.string().trim().min(2).max(200).optional(),
    department: z.string().trim().max(160).optional(),
    primaryCategory: z
      .string()
      .trim()
      .refine((c) => LIVE_CATEGORY_CODES.has(c), "Invalid category code.")
      .optional(),
    officialUrl: SafeUrlSchema.optional(),
    isLoanNotGrant: z.boolean().optional(),
    stage: z.enum(PIPELINE_STAGES).optional(),
    priority: z.enum(PIPELINE_PRIORITIES).optional(),
    estimatedAwardUsd: z
      .number()
      .min(0)
      .max(MAX_AWARD_USD)
      .nullable()
      .optional(),
    actualAwardUsd: z
      .number()
      .min(0)
      .max(MAX_AWARD_USD)
      .nullable()
      .optional(),
    customDeadlineAt: z.string().trim().nullable().optional(),
    remindMeAt: z.string().trim().nullable().optional(),
    submittedAt: z.string().trim().nullable().optional(),
    decisionAt: z.string().trim().nullable().optional(),
    awardedAt: z.string().trim().nullable().optional(),
    denialReasonCode: z.enum(DENIAL_REASON_CODES).optional(),
    appealDeadlineAt: z.string().trim().nullable().optional(),
    portalSubmissionRef: z.string().trim().max(80).optional(),
    notes: z.string().trim().max(2000).optional(),
    checklistItems: z.array(ChecklistPatchItemSchema).max(40).optional(),
  })
  .strict();

const BaseSavedCalcFields = {
  ruleYear: z.number().int().min(2025).max(2030).default(2026),
  stateCode: z.string().trim().toUpperCase().max(2).default(""),
  label: z.string().trim().min(2).max(100),
  headlineVerdict: z.string().trim().min(2).max(200),
  estimatedValueUsd: z.number().min(0).max(50000000).nullable().default(null),
};

export const SaveCalculationSchema = z.discriminatedUnion("toolId", [
  z
    .object({
      toolId: z.literal("fpl"),
      ...BaseSavedCalcFields,
      inputsSnapshot: z
        .object({
          state: z.string().trim().max(2),
          householdSize: z.number().int().min(1).max(20),
          annualIncomeUsd: z.number().min(0),
        })
        .strict(),
      resultSummary: z
        .object({
          fplPercentage: z.number().min(0),
          fplThreshold100Usd: z.number().min(0),
          eligibleProgramCount: z.number().int().min(0),
        })
        .strict(),
    })
    .strict(),
  z
    .object({
      toolId: z.literal("eitc"),
      ...BaseSavedCalcFields,
      inputsSnapshot: z
        .object({
          filingStatus: z.string().trim().max(20),
          qualifyingChildren: z.number().int().min(0).max(10),
          earnedIncomeUsd: z.number().min(0),
          agiUsd: z.number().min(0),
          investmentIncomeUsd: z.number().min(0),
        })
        .strict(),
      resultSummary: z
        .object({
          estimatedEitcUsd: z.number().min(0),
          phaseStatus: z.string().max(120),
        })
        .strict(),
    })
    .strict(),
  z
    .object({
      toolId: z.literal("senior"),
      ...BaseSavedCalcFields,
      inputsSnapshot: z
        .object({
          state: z.string().trim().max(2),
          age: z.number().int().min(50).max(120),
          householdSize: z.number().int().min(1).max(10),
          annualMagiUsd: z.number().min(0),
          filingStatus: z.string().max(20),
        })
        .strict(),
      resultSummary: z
        .object({
          partBPremiumMonthlyUsd: z.number().min(0),
          obbbaDeductionUsd: z.number().min(0),
          mspTier: z.string().max(120),
        })
        .strict(),
    })
    .strict(),
  z
    .object({
      toolId: z.literal("disability"),
      ...BaseSavedCalcFields,
      inputsSnapshot: z
        .object({
          state: z.string().trim().max(2),
          track: z.string().max(30),
          vaRatingPct: z.number().min(0).max(100),
          disabilityOnsetAge: z.number().min(0).max(120),
          monthlyEarningsUsd: z.number().min(0),
          isBlind: z.boolean(),
        })
        .strict(),
      resultSummary: z
        .object({
          ableEligible: z.boolean(),
          underSgaCap: z.boolean(),
          sgaLimitUsd: z.number().min(0),
        })
        .strict(),
    })
    .strict(),
  z
    .object({
      toolId: z.literal("education"),
      ...BaseSavedCalcFields,
      inputsSnapshot: z
        .object({
          state: z.string().trim().max(2),
          householdSize: z.number().int().min(1).max(20),
          familyAgiUsd: z.number().min(0),
          isSingleParent: z.boolean(),
          enrollmentIntensity: z.string().max(40),
        })
        .strict(),
      resultSummary: z
        .object({
          estimatedPellUsd: z.number().min(0),
          fplPercent: z.number().min(0),
          tierLabel: z.string().max(120),
        })
        .strict(),
    })
    .strict(),
  z
    .object({
      toolId: z.literal("energy"),
      ...BaseSavedCalcFields,
      inputsSnapshot: z
        .object({
          zip: z.string().trim().max(10),
          state: z.string().trim().max(2),
        })
        .strict(),
      resultSummary: z
        .object({
          utilityName: z.string().max(160),
          residentialRateCents: z.number().nullable(),
          evStationCount: z.number().int().min(0),
        })
        .strict(),
    })
    .strict(),
  z
    .object({
      toolId: z.literal("disaster"),
      ...BaseSavedCalcFields,
      inputsSnapshot: z
        .object({
          state: z.string().trim().max(2),
          county: z.string().trim().max(80),
        })
        .strict(),
      resultSummary: z
        .object({
          activeIaCount: z.number().int().min(0),
          cpscRecallsCount: z.number().int().min(0),
        })
        .strict(),
    })
    .strict(),
]);

export const ReadinessCustomFieldSchema = z
  .object({
    label: z.string().trim().min(1, "Field name is required.").max(60),
    value: z.string().trim().max(160).optional().default(""),
  })
  .strict();

export const ReadinessCreateSchema = z
  .object({
    track: z.enum(READINESS_TRACKS),
    itemKey: z
      .string()
      .trim()
      .min(2)
      .max(60)
      .regex(/^[a-z0-9_-]+$/i, "Item key must use letters, numbers, hyphens, or underscores.")
      .optional(),
    label: z.string().trim().min(2, "Document title must be at least 2 characters.").max(140),
    categoryTag: z.string().trim().max(80).optional().default("Custom"),
    requiredFor: z.string().trim().max(140).optional().default(""),
    status: z.enum(READINESS_STATUSES).optional().default("missing"),
    freshUntilDate: z.string().trim().nullable().optional(),
    reminderDaysBefore: z.number().int().min(1).max(90).optional().default(14),
    notes: z.string().trim().max(300).optional().default(""),
    customFields: z.array(ReadinessCustomFieldSchema).max(10).optional().default([]),
  })
  .strict();

export const ReadinessUpdateSchema = z
  .object({
    label: z.string().trim().min(2).max(140).optional(),
    categoryTag: z.string().trim().max(80).optional(),
    requiredFor: z.string().trim().max(140).optional(),
    status: z.enum(READINESS_STATUSES).optional(),
    freshUntilDate: z.string().trim().nullable().optional(),
    reminderDaysBefore: z.number().int().min(1).max(90).optional(),
    notes: z.string().trim().max(300).optional(),
    customFields: z.array(ReadinessCustomFieldSchema).max(10).optional(),
  })
  .strict();

export const ReadinessQuizSyncSchema = z
  .object({
    track: z.enum(READINESS_TRACKS),
    answers: z
      .array(
        z
          .object({
            itemKey: z
              .string()
              .trim()
              .min(2)
              .max(60)
              .regex(/^[a-z0-9_-]+$/i),
            label: z.string().trim().min(2).max(140),
            categoryTag: z.string().trim().max(80).optional().default(""),
            notes: z.string().trim().max(300).optional().default(""),
            ready: z.boolean(),
          })
          .strict()
      )
      .min(1)
      .max(20),
  })
  .strict();

export const RenewalCreateSchema = z
  .object({
    programTitle: z.string().trim().min(2).max(160),
    primaryCategory: z
      .string()
      .trim()
      .refine((c) => LIVE_CATEGORY_CODES.has(c), "Invalid category code.")
      .default("01"),
    pipelineItemId: z.string().trim().nullable().optional(),
    isSamUei: z.boolean().optional().default(false),
    awardedDate: z.string().trim().nullable().optional(),
    nextRenewalDate: z.string().trim().min(8),
    renewalCycleMonths: z.number().int().min(1).max(60).default(6),
    officialPortalUrl: z
      .string()
      .trim()
      .max(500)
      .refine((u) => !u || isSafeHttpUrl(u), "Official URL must use http:// or https://.")
      .optional()
      .default(""),
    notes: z.string().trim().max(400).optional().default(""),
  })
  .strict();

export const RenewalUpdateSchema = z
  .object({
    status: z.enum(["active", "completed", "lapsed"]).optional(),
    nextRenewalDate: z.string().trim().optional(),
    renewalCycleMonths: z.number().int().min(1).max(60).optional(),
    notes: z.string().trim().max(400).optional(),
  })
  .strict();

export type CreatePipelineItemInput = z.infer<typeof CreatePipelineItemSchema>;
export type UpdatePipelineItemInput = z.infer<typeof UpdatePipelineItemSchema>;
export type SaveCalculationInput = z.infer<typeof SaveCalculationSchema>;
export type ReadinessCreateInput = z.infer<typeof ReadinessCreateSchema>;
export type ReadinessUpdateInput = z.infer<typeof ReadinessUpdateSchema>;
export type ReadinessQuizSyncInput = z.infer<typeof ReadinessQuizSyncSchema>;
export type RenewalCreateInput = z.infer<typeof RenewalCreateSchema>;
export type RenewalUpdateInput = z.infer<typeof RenewalUpdateSchema>;
