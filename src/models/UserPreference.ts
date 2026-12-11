import mongoose, { Schema, type Model } from "mongoose";

export const DIGEST_FREQUENCIES = [
  "realtime",
  "daily",
  "weekly",
  "monthly",
  "paused",
] as const;
export type DigestFrequency = (typeof DIGEST_FREQUENCIES)[number];

export const APPLICANT_TRACKS = [
  "",
  "household",
  "student",
  "senior",
  "veteran_disability",
  "small_business",
  "nonprofit",
  "disaster",
] as const;
export type ApplicantTrack = (typeof APPLICANT_TRACKS)[number];

const finderPresetSchema = new Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    q: { type: String, default: "", maxlength: 120 },
    state: { type: String, default: "", maxlength: 2 },
    goal: { type: String, default: "all" },
    audience: { type: String, default: "" },
    level: { type: String, default: "" },
    grantsOnly: { type: Boolean, default: false },
    govOnly: { type: Boolean, default: false },
    createdAt: { type: Date, required: true, default: () => new Date() },
  },
  { _id: false }
);

const userPreferenceSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    primaryState: { type: String, uppercase: true, trim: true, default: "" },
    additionalStates: { type: [String], default: [] },
    county: { type: String, trim: true, maxlength: 80, default: "" },
    zip: { type: String, trim: true, maxlength: 10, default: "" },
    includeNationalFederal: { type: Boolean, default: true },
    includeRfpMatches: { type: Boolean, default: false },
    categoryCodes: { type: [String], default: [] },
    entityTypes: { type: [String], default: [] },
    applicantTrack: { type: String, enum: APPLICANT_TRACKS, default: "" },
    grantsOnly: { type: Boolean, default: false },
    govOnly: { type: Boolean, default: false },
    minAwardUsd: { type: Number, default: null, min: 0 },
    savedFinderPresets: { type: [finderPresetSchema], default: [] },

    // Email Alert & Notification Controls
    emailEnabled: { type: Boolean, default: false, index: true },
    digestFrequency: {
      type: String,
      enum: DIGEST_FREQUENCIES,
      default: "monthly",
      index: true,
    },
    preferredSendHourLocal: { type: Number, min: 0, max: 23, default: 9 },
    notifyNewMatchingGrants: { type: Boolean, default: true },
    notifyDeadlineDaysBefore: { type: [Number], default: [14, 3] },
    notifyPolicyChanges: { type: Boolean, default: true },
    notifyRuleUpdates: { type: Boolean, default: true },
    unsubscribeTokenHash: {
      type: String,
      required: true,
      index: true,
      select: false,
    },
    lastDigestSentAt: { type: Date, default: null },
    pausedUntilAt: { type: Date, default: null },
  },
  { timestamps: true, collection: "user_preferences" }
);

export type UserPreferenceDoc = mongoose.InferSchemaType<
  typeof userPreferenceSchema
>;

export const UserPreferenceModel: Model<UserPreferenceDoc> =
  (mongoose.models.UserPreference as Model<UserPreferenceDoc>) ||
  mongoose.model<UserPreferenceDoc>("UserPreference", userPreferenceSchema);
