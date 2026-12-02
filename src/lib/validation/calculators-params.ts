import { z } from "zod";

export const EitcCalculatorSchema = z.object({
  filingStatus: z
    .enum(["single", "hoh", "qss", "mfj", "mfs"])
    .catch("single"),
  qualifyingChildren: z.coerce.number().int().min(0).max(3).catch(1),
  earnedIncomeUsd: z.coerce.number().min(0).max(5_000_000).catch(22000),
  agiUsd: z.coerce.number().min(0).max(5_000_000).optional(),
  investmentIncomeUsd: z.coerce.number().min(0).max(5_000_000).catch(0),
});

export const PellCalculatorSchema = z.object({
  state: z.string().trim().max(10).optional().default("CA"),
  householdSize: z.coerce.number().int().min(1).max(12).catch(3),
  familyAgiUsd: z.coerce.number().min(0).max(2_000_000).catch(38000),
  isSingleParent: z
    .enum(["true", "false", "1", "0"])
    .optional()
    .transform((v) => v === "true" || v === "1"),
  enrollmentIntensity: z
    .enum(["full_time", "three_quarter", "half_time", "less_than_half"])
    .catch("full_time"),
});
