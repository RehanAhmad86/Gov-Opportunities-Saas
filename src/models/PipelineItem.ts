import mongoose, { Schema, type Model } from "mongoose";

export const PIPELINE_STAGES = [
  "shortlisted",
  "checking_eligibility",
  "gathering_docs",
  "in_progress",
  "submitted",
  "waitlisted",
  "awarded",
  "archived",
] as const;
export type PipelineStage = (typeof PIPELINE_STAGES)[number];

export const PIPELINE_PRIORITIES = ["high", "medium", "low"] as const;
export type PipelinePriority = (typeof PIPELINE_PRIORITIES)[number];

export const DENIAL_REASON_CODES = [
  "",
  "missing_docs",
  "income_over_limit",
  "missed_interview",
  "deadline_missed",
  "ineligible_entity",
  "other",
] as const;
export type DenialReasonCode = (typeof DENIAL_REASON_CODES)[number];

const checklistItemSchema = new Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true, trim: true, maxlength: 220 },
    required: { type: Boolean, default: true },
    completed: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
  },
  { _id: false }
);

const stageHistoryEntrySchema = new Schema(
  {
    fromStage: { type: String, default: "" },
    toStage: { type: String, enum: PIPELINE_STAGES, required: true },
    changedAt: { type: Date, required: true, default: () => new Date() },
  },
  { _id: false }
);

const pipelineItemSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    opportunityId: {
      type: Schema.Types.ObjectId,
      ref: "Opportunity",
      default: undefined,
    },
    sourceType: {
      type: String,
      enum: ["catalog", "concierge_option", "manual_custom"],
      default: "catalog",
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, trim: true, default: "" },
    department: { type: String, trim: true, default: "" },
    primaryCategory: { type: String, required: true, default: "01", index: true },
    officialUrl: { type: String, required: true, trim: true },
    isLoanNotGrant: { type: Boolean, default: false },
    estimatedAwardUsd: { type: Number, default: null, min: 0 },
    actualAwardUsd: { type: Number, default: null, min: 0 },
    agencyCloseDate: { type: Date, default: null },
    customDeadlineAt: { type: Date, default: null },
    remindMeAt: { type: Date, default: null },
    stage: {
      type: String,
      enum: PIPELINE_STAGES,
      default: "shortlisted",
      required: true,
      index: true,
    },
    priority: {
      type: String,
      enum: PIPELINE_PRIORITIES,
      default: "medium",
      required: true,
    },
    submittedAt: { type: Date, default: null },
    decisionAt: { type: Date, default: null },
    awardedAt: { type: Date, default: null },
    denialReasonCode: { type: String, enum: DENIAL_REASON_CODES, default: "" },
    appealDeadlineAt: { type: Date, default: null },
    checklistItems: { type: [checklistItemSchema], default: [] },
    portalSubmissionRef: { type: String, trim: true, maxlength: 80, default: "" },
    notes: { type: String, trim: true, maxlength: 2000, default: "" },
    stageHistory: { type: [stageHistoryEntrySchema], default: [] },
  },
  { timestamps: true, collection: "pipeline_items" }
);

pipelineItemSchema.index({ userId: 1, stage: 1 });
pipelineItemSchema.index(
  { userId: 1, opportunityId: 1 },
  { unique: true, sparse: true }
);

export type PipelineItemDoc = mongoose.InferSchemaType<
  typeof pipelineItemSchema
>;

export const PipelineItemModel: Model<PipelineItemDoc> =
  (mongoose.models.PipelineItem as Model<PipelineItemDoc>) ||
  mongoose.model<PipelineItemDoc>("PipelineItem", pipelineItemSchema);
