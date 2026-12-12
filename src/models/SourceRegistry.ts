import mongoose, { Schema, type Model } from "mongoose";

const sourceRegistrySchema = new Schema(
  {
    sourceKey: { type: String, required: true, unique: true, index: true },
    sourceName: { type: String, required: true },
    department: { type: String, required: true },
    sourceType: { type: String, enum: ["api", "download", "scraper"], required: true },
    cost: { type: String, enum: ["free"], default: "free", required: true },
    categoriesCovered: { type: [String], required: true },
    geographicCoverage: { type: String, required: true },
    authRequirement: { type: String, enum: ["none", "free_api_key"], required: true },
    scrapingAllowed: { type: Boolean, required: true },
    usageRestrictions: { type: String, required: true },
    endpointOrUrl: { type: String, required: true },
    updateFrequency: { type: String, required: true },
    lastSuccessfulSyncAt: { type: Date },
    dataQualityStatus: {
      type: String,
      enum: ["verified", "needs_review"],
      default: "verified",
    },
  },
  { timestamps: true, collection: "source_registry" }
);

export type SourceRegistryDoc = mongoose.InferSchemaType<
  typeof sourceRegistrySchema
>;

export const SourceRegistryModel: Model<SourceRegistryDoc> =
  (mongoose.models.SourceRegistry as Model<SourceRegistryDoc>) ||
  mongoose.model<SourceRegistryDoc>("SourceRegistry", sourceRegistrySchema);
