import mongoose, { Schema, type Model } from "mongoose";

const rawIngestionSchema = new Schema(
  {
    sourceKey: { type: String, required: true },
    externalId: { type: String, required: true },
    sha256: { type: String, required: true },
    mapperVersion: { type: Number, required: true },
    fplReferenceYear: { type: Number },
    fetchedAt: { type: Date, required: true },
    rawPayload: { type: Schema.Types.Mixed, required: true },
    expiresAt: { type: Date, default: null },
  },
  { timestamps: true, collection: "raw_ingestions" }
);

rawIngestionSchema.index({ sourceKey: 1, externalId: 1 }, { unique: true });
rawIngestionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type RawIngestionDoc = mongoose.InferSchemaType<
  typeof rawIngestionSchema
>;

export const RawIngestionModel: Model<RawIngestionDoc> =
  (mongoose.models.RawIngestion as Model<RawIngestionDoc>) ||
  mongoose.model<RawIngestionDoc>("RawIngestion", rawIngestionSchema);
