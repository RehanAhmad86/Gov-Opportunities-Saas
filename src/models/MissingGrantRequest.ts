import mongoose, { Schema, type Model } from "mongoose";

export const APPLICANT_PROFILES = [
  "individual_family",
  "senior",
  "veteran_disability",
  "student",
  "small_business",
  "nonprofit_501c3",
  "agriculture",
] as const;
export type ApplicantProfile = (typeof APPLICANT_PROFILES)[number];

export const CONCIERGE_REQUEST_STATUSES = [
  "submitted",
  "in_review",
  "options_sent",
  "added_to_catalog",
  "closed_no_match",
] as const;
export type ConciergeRequestStatus = (typeof CONCIERGE_REQUEST_STATUSES)[number];

const curatedOptionSchema = new Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    administeringAgency: { type: String, required: true, trim: true, maxlength: 160 },
    officialUrl: { type: String, required: true, trim: true, maxlength: 500 },
    primaryCategory: { type: String, required: true, default: "01" },
    isLoanNotGrant: { type: Boolean, default: false },
    estimatedBenefitText: { type: String, default: "", trim: true, maxlength: 160 },
    estimatedAmountUsd: { type: Number, default: null, min: 0 },
    eligibilityHighlight: { type: String, default: "", trim: true, maxlength: 500 },
    deadlineDate: { type: Date, default: null },
    importedPipelineItemId: {
      type: Schema.Types.ObjectId,
      ref: "PipelineItem",
      default: null,
    },
    promotedOpportunityId: {
      type: Schema.Types.ObjectId,
      ref: "Opportunity",
      default: null,
    },
  },
  { _id: false }
);

const missingGrantRequestSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    userPlanTierAtSubmit: {
      type: String,
      enum: ["free", "basic", "professional", "premium"],
      default: "basic",
      required: true,
    },
    priorityWeight: {
      type: Number,
      default: 1,
      min: 1,
      max: 3,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    applicantProfile: {
      type: String,
      enum: APPLICANT_PROFILES,
      required: true,
    },
    state: { type: String, required: true, uppercase: true, trim: true, maxlength: 2 },
    countyOrCity: { type: String, default: "", trim: true, maxlength: 100 },
    zip: { type: String, default: "", trim: true, maxlength: 10 },
    categoryHints: { type: [String], default: [] },
    needSummary: { type: String, required: true, trim: true, maxlength: 1500 },
    targetAmountUsd: { type: Number, default: null, min: 0 },
    deadlineNeededBy: { type: Date, default: null },
    grantsOnlyRequired: { type: Boolean, default: false },
    status: {
      type: String,
      enum: CONCIERGE_REQUEST_STATUSES,
      default: "submitted",
      required: true,
      index: true,
    },
    curatedOptions: { type: [curatedOptionSchema], default: [] },
    staffResponseNote: { type: String, default: "", trim: true, maxlength: 2000 },
    reviewedByAdminId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    fulfilledAt: { type: Date, default: null },
  },
  { timestamps: true, collection: "missing_grant_requests" }
);

missingGrantRequestSchema.index({ userId: 1, createdAt: -1 });
missingGrantRequestSchema.index({ status: 1, priorityWeight: -1, createdAt: 1 });

export type MissingGrantRequestDoc = mongoose.InferSchemaType<
  typeof missingGrantRequestSchema
>;

export const MissingGrantRequestModel: Model<MissingGrantRequestDoc> =
  (mongoose.models.MissingGrantRequest as Model<MissingGrantRequestDoc>) ||
  mongoose.model<MissingGrantRequestDoc>(
    "MissingGrantRequest",
    missingGrantRequestSchema
  );
