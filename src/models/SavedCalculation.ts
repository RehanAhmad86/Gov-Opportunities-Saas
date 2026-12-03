import mongoose, { Schema, type Model } from "mongoose";

export const SAVED_TOOL_IDS = [
  "fpl",
  "eitc",
  "senior",
  "disability",
  "education",
  "energy",
  "disaster",
] as const;
export type SavedToolId = (typeof SAVED_TOOL_IDS)[number];

const savedCalculationSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    toolId: { type: String, enum: SAVED_TOOL_IDS, required: true, index: true },
    ruleYear: { type: Number, required: true, default: 2026 },
    schemaVersion: { type: Number, required: true, default: 1 },
    stateCode: { type: String, uppercase: true, trim: true, default: "" },
    label: { type: String, required: true, trim: true, maxlength: 100 },
    headlineVerdict: { type: String, required: true, trim: true, maxlength: 200 },
    estimatedValueUsd: { type: Number, default: null, min: 0 },
    inputsSnapshot: { type: Schema.Types.Mixed, required: true },
    resultSummary: { type: Schema.Types.Mixed, required: true },
    ruleUpdatedNeedsReview: { type: Boolean, default: false },
    lastReviewedAt: { type: Date, default: () => new Date() },
  },
  { timestamps: true, collection: "saved_calculations" }
);

savedCalculationSchema.index({ userId: 1, toolId: 1, createdAt: -1 });

export type SavedCalculationDoc = mongoose.InferSchemaType<
  typeof savedCalculationSchema
>;

export const SavedCalculationModel: Model<SavedCalculationDoc> =
  (mongoose.models.SavedCalculation as Model<SavedCalculationDoc>) ||
  mongoose.model<SavedCalculationDoc>(
    "SavedCalculation",
    savedCalculationSchema
  );
