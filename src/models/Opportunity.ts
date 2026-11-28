import mongoose, { Schema, type Model } from "mongoose";

const keyFactSchema = new Schema(
  {
    label: { type: String, required: true },
    value: { type: String, required: true },
    tone: { type: String, enum: ["neutral", "highlight", "warning"] },
  },
  { _id: false }
);

const structuredTableSchema = new Schema(
  {
    title: { type: String, required: true },
    caption: { type: String },
    columns: { type: [String], required: true },
    rows: { type: [[String]], required: true },
  },
  { _id: false }
);

const noticeSchema = new Schema(
  {
    severity: { type: String, enum: ["info", "warning", "cutoff"], required: true },
    title: { type: String, required: true },
    body: { type: String, required: true },
  },
  { _id: false }
);

const opportunitySchema = new Schema(
  {
    canonicalKey: { type: String, required: true, unique: true, index: true },
    slug: { type: String, required: true, unique: true, index: true },
    sourceKey: { type: String, required: true, index: true },
    externalId: { type: String, required: true },
    fieldOwnership: {
      type: String,
      enum: ["curated", "api_authoritative", "merged"],
      default: "api_authoritative",
    },
    primaryCategory: { type: String, required: true, index: true },
    crossListedCategories: { type: [String], default: [] },
    subsection: { type: String, required: true },
    tags: { type: [String], default: [] },
    entityType: {
      type: String,
      enum: ["programme", "opportunity", "service_provider"],
      required: true,
    },
    sourceClassification: {
      type: String,
      enum: ["government", "nonprofit_community", "private_foundation"],
      required: true,
    },
    title: { type: String, required: true },
    summary: { type: String },
    description: { type: String },
    department: { type: String, required: true },
    geography: {
      country: { type: String, default: "US" },
      scope: { type: String, required: true },
      states: { type: [String], required: true },
      counties: { type: [String], default: undefined },
      cities: { type: [String], default: undefined },
      level: { type: String, enum: ["federal", "state", "county", "city"], required: true },
    },
    audienceTypes: { type: [String], required: true },
    assistanceType: { type: String, required: true },
    isLoanNotGrant: { type: Boolean, default: false },
    benefitAmount: {
      displayText: { type: String },
      minAmount: { type: Number, default: null },
      maxAmount: { type: Number, default: null },
      kind: { type: String },
    },
    eligibility: {
      summary: { type: String },
      criteria: { type: [String], default: undefined },
      incomeRequirements: { type: String },
    },
    requiredDocuments: { type: [String], default: undefined },
    applicationProcedure: { type: [String], default: undefined },
    dates: {
      openDate: { type: Date, default: null },
      closeDate: { type: Date, default: null },
      isOngoing: { type: Boolean, default: false },
      renewalPeriod: { type: String },
    },
    status: {
      type: String,
      enum: ["open", "upcoming", "closed", "ongoing", "waitlist_closed"],
      required: true,
      index: true,
    },
    officialApplicationUrl: { type: String },
    officialSourceUrl: { type: String, required: true },
    keyFacts: { type: [keyFactSchema], default: undefined },
    structuredTables: { type: [structuredTableSchema], default: undefined },
    notices: { type: [noticeSchema], default: undefined },
    categorySpecificData: { type: Schema.Types.Mixed },
    mapperVersion: { type: Number, required: true, default: 1 },
    fplReferenceYear: { type: Number },
    dataQualityStatus: {
      type: String,
      enum: ["verified", "needs_review"],
      default: "verified",
    },
    lastVerifiedAt: { type: Date, required: true },
  },
  { timestamps: true, collection: "opportunities" }
);

opportunitySchema.index(
  { status: 1, primaryCategory: 1, "geography.states": 1, "dates.closeDate": 1 }
);
opportunitySchema.index({ crossListedCategories: 1, status: 1 });
opportunitySchema.index(
  { title: "text", summary: "text", tags: "text", department: "text" },
  { weights: { title: 10, tags: 6, summary: 4, department: 3 } }
);

export type OpportunityDoc = mongoose.InferSchemaType<typeof opportunitySchema>;

export const OpportunityModel: Model<OpportunityDoc> =
  (mongoose.models.Opportunity as Model<OpportunityDoc>) ||
  mongoose.model<OpportunityDoc>("Opportunity", opportunitySchema);
