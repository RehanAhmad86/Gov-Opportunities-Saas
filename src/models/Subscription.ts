import mongoose, { Schema, type Model } from "mongoose";
import { PLAN_TIERS, SUBSCRIPTION_STATUSES } from "@/models/User";

const subscriptionSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    provider: {
      type: String,
      enum: ["manual", "stripe", "paddle", "polar"],
      default: "manual",
      required: true,
    },
    externalCustomerId: { type: String, default: undefined, index: true },
    externalSubscriptionId: { type: String, default: undefined },
    planTier: { type: String, enum: PLAN_TIERS, required: true, index: true },
    billingInterval: {
      type: String,
      enum: ["monthly", "annual", null],
      default: null,
    },
    amountCents: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: "usd" },
    status: {
      type: String,
      enum: SUBSCRIPTION_STATUSES,
      default: "active",
      required: true,
      index: true,
    },
    trialStart: { type: Date, default: null },
    trialEnd: { type: Date, default: null },
    currentPeriodStart: { type: Date, required: true },
    currentPeriodEnd: { type: Date, required: true },
    canceledAt: { type: Date, default: null },
    cancelAtPeriodEnd: { type: Boolean, default: false },
    endedAt: { type: Date, default: null },
    gracePeriodEndsAt: { type: Date, default: null },
    assignedByAdminId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    lastSyncedAt: { type: Date, required: true, default: () => new Date() },
  },
  { timestamps: true, collection: "subscriptions" }
);

subscriptionSchema.index(
  { externalSubscriptionId: 1 },
  { unique: true, sparse: true }
);
subscriptionSchema.index({ userId: 1, status: 1 });

export type SubscriptionDoc = mongoose.InferSchemaType<typeof subscriptionSchema>;

export const SubscriptionModel: Model<SubscriptionDoc> =
  (mongoose.models.Subscription as Model<SubscriptionDoc>) ||
  mongoose.model<SubscriptionDoc>("Subscription", subscriptionSchema);
