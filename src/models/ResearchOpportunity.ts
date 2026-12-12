import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

export const RESEARCH_TRACKS = [
  "PhD & Postdoc Fellowships",
  "Biomedical & Health Research",
  "STEM, AI & Engineering",
  "University & Faculty Grants",
  "Climate, Agriculture & Energy",
  "Arts, Humanities & Social Science",
  "International Research Collaboration",
] as const;
export type ResearchTrack = (typeof RESEARCH_TRACKS)[number];

export const RESEARCH_REGIONS = ["US", "EU", "UK", "Global"] as const;
export type ResearchRegion = (typeof RESEARCH_REGIONS)[number];

export const RESEARCH_APPLICANT_SCOPES = [
  "Universities & Colleges",
  "PhD, Postdocs & Individuals",
  "Research Labs & Consortia",
] as const;
export type ResearchApplicantScope = (typeof RESEARCH_APPLICANT_SCOPES)[number];

const researchOpportunitySchema = new Schema(
  {
    externalKey: { type: String, required: true, unique: true },
    opportunityNumber: { type: String, default: "", index: true },
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    overview: { type: String, default: "", maxlength: 1200 },
    funder: { type: String, default: "" },
    programTrack: {
      type: String,
      enum: RESEARCH_TRACKS,
      default: "University & Faculty Grants",
      index: true,
    },
    applicantScope: {
      type: String,
      enum: RESEARCH_APPLICANT_SCOPES,
      default: "Universities & Colleges",
      index: true,
    },
    region: {
      type: String,
      enum: RESEARCH_REGIONS,
      default: "US",
      index: true,
    },
    opportunityStatus: {
      type: String,
      enum: ["open", "forecasted", "closed"],
      default: "open",
      index: true,
    },
    awardCeilingUsd: { type: Number, default: null },
    awardFloorUsd: { type: Number, default: null },
    awardDisplay: { type: String, default: "Check official call" },
    openDate: { type: Date, default: null, index: true },
    deadlineDate: { type: Date, default: null, index: true },
    deadlineSortAt: {
      type: Date,
      default: () => new Date("2099-12-31T23:59:59.000Z"),
      index: true,
    },
    detailEnriched: { type: Boolean, default: false, index: true },
    contactEmail: { type: String, default: "" },
    officialUrl: { type: String, required: true },
    sourceKey: { type: String, required: true, index: true },
    sourceLabel: { type: String, default: "Research Call" },
    lastSyncedAt: { type: Date, default: () => new Date() },
  },
  {
    timestamps: true,
    collection: "research_opportunities",
  }
);

researchOpportunitySchema.index(
  { opportunityStatus: 1, deadlineSortAt: 1, openDate: -1 },
  { name: "res_status_deadline_sort_idx" }
);
researchOpportunitySchema.index(
  { opportunityStatus: 1, programTrack: 1, deadlineSortAt: 1 },
  { name: "res_status_track_deadline_sort_idx" }
);
researchOpportunitySchema.index(
  { opportunityStatus: 1, region: 1, deadlineSortAt: 1 },
  { name: "res_status_region_deadline_sort_idx" }
);
researchOpportunitySchema.index(
  { opportunityStatus: 1, applicantScope: 1, deadlineSortAt: 1 },
  { name: "res_status_scope_deadline_sort_idx" }
);

// Lean text index strictly excluding overview to keep MongoDB Atlas M0 index size small
researchOpportunitySchema.index(
  {
    title: "text",
    funder: "text",
    opportunityNumber: "text",
  },
  { name: "res_lean_text_idx" }
);

export type ResearchOpportunityDocument = InferSchemaType<
  typeof researchOpportunitySchema
>;

export const ResearchOpportunityModel: Model<ResearchOpportunityDocument> =
  (mongoose.models.ResearchOpportunity as
    | Model<ResearchOpportunityDocument>
    | undefined) ||
  mongoose.model<ResearchOpportunityDocument>(
    "ResearchOpportunity",
    researchOpportunitySchema
  );
