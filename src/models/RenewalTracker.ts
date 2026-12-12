import mongoose, { Schema, type Model } from "mongoose";

const renewalTrackerSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    programTitle: { type: String, required: true, trim: true, maxlength: 160 },
    primaryCategory: { type: String, default: "01" },
    pipelineItemId: {
      type: Schema.Types.ObjectId,
      ref: "PipelineItem",
      default: null,
    },
    isSamUei: { type: Boolean, default: false },
    awardedDate: { type: Date, default: null },
    nextRenewalDate: { type: Date, required: true, index: true },
    renewalCycleMonths: { type: Number, required: true, min: 1, max: 60, default: 6 },
    reminderDaysBefore: { type: [Number], default: [30, 14, 3] },
    lastReminderSentAt: { type: Date, default: null },
    officialPortalUrl: { type: String, trim: true, default: "" },
    status: {
      type: String,
      enum: ["active", "completed", "lapsed"],
      default: "active",
      required: true,
      index: true,
    },
    notes: { type: String, trim: true, maxlength: 400, default: "" },
  },
  { timestamps: true, collection: "renewal_trackers" }
);

renewalTrackerSchema.index({ userId: 1, status: 1, nextRenewalDate: 1 });

export type RenewalTrackerDoc = mongoose.InferSchemaType<
  typeof renewalTrackerSchema
>;

export const RenewalTrackerModel: Model<RenewalTrackerDoc> =
  (mongoose.models.RenewalTracker as Model<RenewalTrackerDoc>) ||
  mongoose.model<RenewalTrackerDoc>("RenewalTracker", renewalTrackerSchema);
