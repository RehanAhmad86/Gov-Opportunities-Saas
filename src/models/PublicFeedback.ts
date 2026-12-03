import mongoose, { Schema, type Model } from "mongoose";

export const FEEDBACK_STATUSES = [
  "new",
  "reviewed",
  "resolved",
  "spam",
] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

const publicFeedbackSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 160,
    },
    topic: { type: String, required: true, trim: true, maxlength: 120 },
    stateCode: {
      type: String,
      uppercase: true,
      trim: true,
      default: "",
      maxlength: 5,
    },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    userId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    ipHash: { type: String, default: "" },
    status: {
      type: String,
      enum: FEEDBACK_STATUSES,
      default: "new",
      required: true,
      index: true,
    },
    reviewedByAdminId: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true, collection: "public_feedback" }
);

publicFeedbackSchema.index({ status: 1, createdAt: -1 });

export type PublicFeedbackDoc = mongoose.InferSchemaType<
  typeof publicFeedbackSchema
>;

export const PublicFeedbackModel: Model<PublicFeedbackDoc> =
  (mongoose.models.PublicFeedback as Model<PublicFeedbackDoc>) ||
  mongoose.model<PublicFeedbackDoc>("PublicFeedback", publicFeedbackSchema);
