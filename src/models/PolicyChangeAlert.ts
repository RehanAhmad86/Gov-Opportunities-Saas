import mongoose, { Schema, type Model } from "mongoose";

const policyChangeAlertSchema = new Schema(
  {
    documentNumber: { type: String, required: true, unique: true, index: true },
    agencySlug: { type: String, required: true, index: true },
    primaryCategory: { type: String, required: true, index: true },
    title: { type: String, required: true },
    publicationDate: { type: Date, required: true, index: true },
    abstractText: { type: String },
    htmlUrl: { type: String, required: true },
    sourceKey: { type: String, required: true, default: "federal_register" },
    lastVerifiedAt: { type: Date, required: true },
  },
  { timestamps: true, collection: "policy_change_alerts" }
);

export type PolicyChangeAlertDoc = mongoose.InferSchemaType<
  typeof policyChangeAlertSchema
>;

export const PolicyChangeAlertModel: Model<PolicyChangeAlertDoc> =
  (mongoose.models.PolicyChangeAlert as Model<PolicyChangeAlertDoc>) ||
  mongoose.model<PolicyChangeAlertDoc>(
    "PolicyChangeAlert",
    policyChangeAlertSchema
  );
