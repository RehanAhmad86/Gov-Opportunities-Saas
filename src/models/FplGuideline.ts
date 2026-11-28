import mongoose, { Schema, type Model } from "mongoose";

const fplGuidelineSchema = new Schema(
  {
    year: { type: Number, required: true },
    state: { type: String, enum: ["us", "ak", "hi"], required: true },
    householdSize: { type: Number, required: true, min: 1, max: 8 },
    incomeUsd: { type: Number, required: true },
    sourceKey: { type: String, required: true, default: "aspe_fpl" },
    lastVerifiedAt: { type: Date, required: true },
  },
  { timestamps: true, collection: "fpl_guidelines" }
);

fplGuidelineSchema.index(
  { year: 1, state: 1, householdSize: 1 },
  { unique: true }
);

export type FplGuidelineDoc = mongoose.InferSchemaType<
  typeof fplGuidelineSchema
>;

export const FplGuidelineModel: Model<FplGuidelineDoc> =
  (mongoose.models.FplGuideline as Model<FplGuidelineDoc>) ||
  mongoose.model<FplGuidelineDoc>("FplGuideline", fplGuidelineSchema);
