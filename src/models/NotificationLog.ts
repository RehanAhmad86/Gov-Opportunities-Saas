import mongoose, { Schema, type Model } from "mongoose";

export const NOTIFICATION_TRIGGER_TYPES = [
  "new_match",
  "deadline_warning",
  "policy_alert",
  "digest",
] as const;
export type NotificationTriggerType =
  (typeof NOTIFICATION_TRIGGER_TYPES)[number];

const notificationLogSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    triggerType: {
      type: String,
      enum: NOTIFICATION_TRIGGER_TYPES,
      required: true,
    },
    resourceId: { type: String, required: true },
    dedupeBucket: { type: String, required: true },
    channel: { type: String, enum: ["email"], default: "email", required: true },
    recipientMasked: { type: String, default: "" },
    subject: { type: String, required: true, maxlength: 220 },
    provider: { type: String, default: "console" },
    providerMessageId: { type: String, default: "" },
    status: {
      type: String,
      enum: ["queued", "sent", "failed", "skipped"],
      default: "sent",
      required: true,
      index: true,
    },
    sentAt: { type: Date, required: true, default: () => new Date() },
    errorSummary: { type: String, default: "" },
  },
  { timestamps: true, collection: "notification_logs" }
);

notificationLogSchema.index(
  { userId: 1, triggerType: 1, resourceId: 1, dedupeBucket: 1 },
  { unique: true }
);

export type NotificationLogDoc = mongoose.InferSchemaType<
  typeof notificationLogSchema
>;

export const NotificationLogModel: Model<NotificationLogDoc> =
  (mongoose.models.NotificationLog as Model<NotificationLogDoc>) ||
  mongoose.model<NotificationLogDoc>("NotificationLog", notificationLogSchema);
