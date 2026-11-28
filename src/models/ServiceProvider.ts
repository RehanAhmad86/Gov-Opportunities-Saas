import mongoose, { Schema, type Model } from "mongoose";

const serviceProviderSchema = new Schema(
  {
    canonicalKey: { type: String, required: true, unique: true, index: true },
    sourceKey: { type: String, required: true, index: true },
    externalId: { type: String, required: true },
    parentCanonicalKeys: { type: [String], default: [], index: true },
    primaryCategory: { type: String, required: true, index: true },
    name: { type: String, required: true },
    providerType: { type: String, required: true },
    sourceClassification: {
      type: String,
      enum: ["government", "nonprofit_community", "private_foundation"],
      required: true,
    },
    status: {
      type: String,
      enum: ["open", "waitlist_closed", "closed"],
      default: "open",
      index: true,
    },
    geography: {
      state: { type: String, required: true, index: true },
      county: { type: String },
      city: { type: String },
      zip: { type: String },
      address: { type: String },
    },
    phone: { type: String },
    notes: { type: String },
    officialUrl: { type: String, required: true },
    lastVerifiedAt: { type: Date, required: true },
  },
  { timestamps: true, collection: "service_providers" }
);

export type ServiceProviderDoc = mongoose.InferSchemaType<
  typeof serviceProviderSchema
>;

export const ServiceProviderModel: Model<ServiceProviderDoc> =
  (mongoose.models.ServiceProvider as Model<ServiceProviderDoc>) ||
  mongoose.model<ServiceProviderDoc>("ServiceProvider", serviceProviderSchema);
