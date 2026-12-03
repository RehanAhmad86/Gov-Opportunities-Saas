import { z } from "zod";
import { PIPELINE_STAGES, type PipelineStage } from "@/models/PipelineItem";

const VALID_STAGE_SET = new Set<string>(PIPELINE_STAGES);

export const PipelinePdfQuerySchema = z
  .object({
    stages: z.string().trim().max(240).optional(),
    categories: z.string().trim().max(160).optional(),
    includeNotes: z.enum(["true", "false"]).optional().default("true"),
  })
  .strict()
  .transform((val) => {
    const stageList = (val.stages || "")
      .split(",")
      .map((s) => s.trim())
      .filter((s): s is PipelineStage => VALID_STAGE_SET.has(s));

    const categoryList = (val.categories || "")
      .split(",")
      .map((c) => c.trim())
      .filter((c) => /^\d{2}$/.test(c));

    return {
      stages: Array.from(new Set(stageList)),
      categories: Array.from(new Set(categoryList)),
      includeNotes: val.includeNotes !== "false",
    };
  });

export const ComparePdfQuerySchema = z
  .object({
    ids: z
      .string()
      .trim()
      .min(1, "Select 2 to 4 programs to compare.")
      .max(400),
  })
  .strict()
  .transform((val) => {
    const rawIds = val.ids
      .split(",")
      .map((id) => id.trim())
      .filter((id) => id.length > 0 && /^[a-zA-Z0-9_-]{4,120}$/.test(id));
    return {
      ids: Array.from(new Set(rawIds)),
    };
  })
  .refine((val) => val.ids.length >= 2, {
    message: "Select at least 2 programs for side-by-side comparison.",
  })
  .refine((val) => val.ids.length <= 6, {
    message: "You can compare up to 6 programs per PDF export.",
  });

export const SingleOpportunityParamSchema = z
  .string()
  .trim()
  .min(3, "Invalid program identifier.")
  .max(120)
  .regex(/^[a-zA-Z0-9_-]+$/, "Invalid program identifier format.");
