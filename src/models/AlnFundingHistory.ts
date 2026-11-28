import mongoose, { Schema, type Model } from "mongoose";

const alnFundingHistorySchema = new Schema(
  {
    aln: { type: String, required: true },
    fiscalYear: { type: Number, required: true },
    programName: { type: String, required: true },
    primaryCategory: { type: String, required: true, index: true },
    obligatedAmountUsd: { type: Number, required: true },
    sourceKey: { type: String, required: true, default: "usaspending" },
    lastVerifiedAt: { type: Date, required: true },
  },
  { timestamps: true, collection: "aln_funding_history" }
);

alnFundingHistorySchema.index({ aln: 1, fiscalYear: 1 }, { unique: true });

export type AlnFundingHistoryDoc = mongoose.InferSchemaType<
  typeof alnFundingHistorySchema
>;

export const AlnFundingHistoryModel: Model<AlnFundingHistoryDoc> =
  (mongoose.models.AlnFundingHistory as Model<AlnFundingHistoryDoc>) ||
  mongoose.model<AlnFundingHistoryDoc>(
    "AlnFundingHistory",
    alnFundingHistorySchema
  );
