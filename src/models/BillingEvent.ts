import mongoose, { Schema, type Model } from "mongoose";

const billingEventSchema = new Schema(
  {
    provider: {
      type: String,
      enum: ["manual", "stripe", "paddle", "polar"],
      required: true,
    },
    providerEventId: { type: String, required: true, unique: true, index: true },
    eventType: { type: String, required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    status: {
      type: String,
      enum: ["processed", "ignored", "failed"],
      default: "processed",
      required: true,
    },
    receivedAt: { type: Date, required: true, default: () => new Date() },
    processedAt: { type: Date, default: () => new Date() },
    payloadSummary: { type: Schema.Types.Mixed, default: undefined },
  },
  { timestamps: true, collection: "billing_events" }
);

export type BillingEventDoc = mongoose.InferSchemaType<typeof billingEventSchema>;

export const BillingEventModel: Model<BillingEventDoc> =
  (mongoose.models.BillingEvent as Model<BillingEventDoc>) ||
  mongoose.model<BillingEventDoc>("BillingEvent", billingEventSchema);
