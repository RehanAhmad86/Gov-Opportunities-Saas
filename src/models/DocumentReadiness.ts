import mongoose, { Schema, type Model } from "mongoose";

export const READINESS_TRACKS = ["household", "track_b_org"] as const;
export type ReadinessTrack = (typeof READINESS_TRACKS)[number];

export const READINESS_STATUSES = [
  "missing",
  "ready",
  "expiring",
  "expired",
] as const;
export type ReadinessStatus = (typeof READINESS_STATUSES)[number];

const customFieldSchema = new Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: 60 },
    value: { type: String, trim: true, maxlength: 160, default: "" },
  },
  { _id: false }
);

const documentReadinessSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    track: {
      type: String,
      enum: READINESS_TRACKS,
      required: true,
      index: true,
    },
    itemKey: { type: String, required: true, trim: true, maxlength: 60 },
    label: { type: String, required: true, trim: true, maxlength: 140 },
    categoryTag: { type: String, trim: true, maxlength: 80, default: "" },
    requiredFor: { type: String, trim: true, maxlength: 140, default: "" },
    isCustom: { type: Boolean, default: false },
    status: {
      type: String,
      enum: READINESS_STATUSES,
      default: "missing",
      required: true,
    },
    freshUntilDate: { type: Date, default: null },
    reminderDaysBefore: { type: Number, default: 14, min: 1, max: 90 },
    lastVerifiedAt: { type: Date, default: null },
    notes: { type: String, trim: true, maxlength: 300, default: "" },
    customFields: { type: [customFieldSchema], default: [] },
  },
  { timestamps: true, collection: "document_readiness" }
);

documentReadinessSchema.index({ userId: 1, track: 1 });
documentReadinessSchema.index({ userId: 1, track: 1, itemKey: 1 }, { unique: true });

export type DocumentReadinessDoc = mongoose.InferSchemaType<
  typeof documentReadinessSchema
>;

export const DocumentReadinessModel: Model<DocumentReadinessDoc> =
  (mongoose.models.DocumentReadiness as Model<DocumentReadinessDoc>) ||
  mongoose.model<DocumentReadinessDoc>(
    "DocumentReadiness",
    documentReadinessSchema
  );
