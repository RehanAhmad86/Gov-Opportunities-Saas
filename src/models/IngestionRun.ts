import mongoose, { Schema, type Model } from "mongoose";

const quarantineErrorSchema = new Schema(
  {
    externalId: { type: String, required: true },
    fieldPath: { type: String, required: true },
    reason: { type: String, required: true },
  },
  { _id: false }
);

const ingestionRunSchema = new Schema(
  {
    runId: { type: String, required: true, unique: true },
    sourceKey: { type: String, required: true, index: true },
    category: { type: String, required: true },
    dryRun: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["running", "completed", "failed"],
      required: true,
      index: true,
    },
    lockExpiresAt: { type: Date, required: true },
    startedAt: { type: Date, required: true },
    finishedAt: { type: Date },
    fetchedCount: { type: Number, default: 0 },
    unchangedSkipped: { type: Number, default: 0 },
    insertedCount: { type: Number, default: 0 },
    updatedCount: { type: Number, default: 0 },
    needsReviewCount: { type: Number, default: 0 },
    quarantinedCount: { type: Number, default: 0 },
    quarantineErrors: { type: [quarantineErrorSchema], default: [] },
  },
  { timestamps: true, collection: "ingestion_runs" }
);

ingestionRunSchema.index(
  { sourceKey: 1, status: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "running", dryRun: false },
  }
);

export type IngestionRunDoc = mongoose.InferSchemaType<
  typeof ingestionRunSchema
>;

export const IngestionRunModel: Model<IngestionRunDoc> =
  (mongoose.models.IngestionRun as Model<IngestionRunDoc>) ||
  mongoose.model<IngestionRunDoc>("IngestionRun", ingestionRunSchema);
