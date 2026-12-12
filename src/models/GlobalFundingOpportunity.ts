import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

export const GLOBAL_FUNDING_SECTORS = [
  "Climate, Energy & Environment",
  "Infrastructure, Transport & Urban",
  "Health, Nutrition & Social Protection",
  "Education, Skills & Governance",
  "Agriculture, Water & Food Security",
  "Finance, Private Sector & Digital",
  "Consulting & Technical Assistance",
] as const;
export type GlobalFundingSector = (typeof GLOBAL_FUNDING_SECTORS)[number];

export const GLOBAL_FUNDING_REGIONS = [
  "Latin America & Caribbean",
  "Africa",
  "Asia & Pacific",
  "Europe & Central Asia",
  "Middle East & North Africa",
  "Global / Multi-Region",
] as const;
export type GlobalFundingRegion = (typeof GLOBAL_FUNDING_REGIONS)[number];

export const GLOBAL_FUNDING_TYPES = [
  "Open Procurement / Consulting",
  "Development Grant / Trust Fund",
  "Technical Cooperation",
  "Public Sector Tender",
] as const;
export type GlobalFundingType = (typeof GLOBAL_FUNDING_TYPES)[number];

const globalFundingOpportunitySchema = new Schema(
  {
    externalKey: { type: String, required: true, unique: true },
    referenceNumber: { type: String, default: "", index: true },
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    overview: { type: String, default: "", maxlength: 1100 },
    institution: { type: String, default: "" },
    fundingType: {
      type: String,
      enum: GLOBAL_FUNDING_TYPES,
      default: "Open Procurement / Consulting",
      index: true,
    },
    sector: {
      type: String,
      enum: GLOBAL_FUNDING_SECTORS,
      default: "Consulting & Technical Assistance",
      index: true,
    },
    region: {
      type: String,
      enum: GLOBAL_FUNDING_REGIONS,
      default: "Global / Multi-Region",
      index: true,
    },
    country: { type: String, default: "", index: true },
    fundingStatus: {
      type: String,
      enum: ["open", "pipeline", "closed"],
      default: "open",
      index: true,
    },
    amountUsd: { type: Number, default: null },
    amountDisplay: { type: String, default: "Check official notice" },
    publishedDate: { type: Date, default: null, index: true },
    deadlineDate: { type: Date, default: null, index: true },
    deadlineSortAt: {
      type: Date,
      default: () => new Date("2099-12-31T23:59:59.000Z"),
      index: true,
    },
    contactName: { type: String, default: "" },
    contactEmail: { type: String, default: "" },
    officialUrl: { type: String, required: true },
    sourceKey: { type: String, required: true, index: true },
    sourceLabel: { type: String, default: "Institutional Notice" },
    lastSyncedAt: { type: Date, default: () => new Date() },
  },
  {
    timestamps: true,
    collection: "global_funding_opportunities",
  }
);

globalFundingOpportunitySchema.index(
  { fundingStatus: 1, deadlineSortAt: 1, publishedDate: -1 },
  { name: "gf_status_deadline_sort_idx" }
);
globalFundingOpportunitySchema.index(
  { fundingStatus: 1, sector: 1, deadlineSortAt: 1 },
  { name: "gf_status_sector_deadline_sort_idx" }
);
globalFundingOpportunitySchema.index(
  { fundingStatus: 1, region: 1, deadlineSortAt: 1 },
  { name: "gf_status_region_deadline_sort_idx" }
);
globalFundingOpportunitySchema.index(
  { fundingStatus: 1, fundingType: 1, deadlineSortAt: 1 },
  { name: "gf_status_type_deadline_sort_idx" }
);

// Lean text index strictly excluding overview to keep MongoDB Atlas M0 index size small
globalFundingOpportunitySchema.index(
  {
    title: "text",
    institution: "text",
    country: "text",
    referenceNumber: "text",
  },
  { name: "gf_lean_text_idx" }
);

export type GlobalFundingOpportunityDocument = InferSchemaType<
  typeof globalFundingOpportunitySchema
>;

export const GlobalFundingOpportunityModel: Model<GlobalFundingOpportunityDocument> =
  (mongoose.models
    .GlobalFundingOpportunity as Model<GlobalFundingOpportunityDocument>) ||
  mongoose.model<GlobalFundingOpportunityDocument>(
    "GlobalFundingOpportunity",
    globalFundingOpportunitySchema
  );
