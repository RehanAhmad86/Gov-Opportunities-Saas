import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const rfpPrimaryContactSchema = new Schema(
  {
    name: { type: String, default: "" },
    email: { type: String, default: "" },
    phone: { type: String, default: "" },
  },
  { _id: false }
);

const rfpSchema = new Schema(
  {
    noticeId: { type: String, required: true, unique: true },
    solicitationNumber: { type: String, default: "", index: true },
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    overview: { type: String, default: "", maxlength: 1200 },
    agency: { type: String, default: "" },
    subTier: { type: String, default: "" },
    office: { type: String, default: "" },
    noticeType: { type: String, default: "", index: true },
    naicsCode: { type: String, default: "" },
    industryCategory: { type: String, default: "" },
    setAsideCode: { type: String, default: "" },
    setAside: { type: String, default: "", index: true },
    popCity: { type: String, default: "" },
    popState: {
      type: String,
      default: "",
      uppercase: true,
      trim: true,
    },
    stateName: { type: String, default: "" },
    popZip: { type: String, default: "" },
    postedDate: { type: Date, default: null, index: true },
    responseDeadline: { type: Date, default: null, index: true },
    status: { type: String, default: "open" },
    primaryContact: {
      type: rfpPrimaryContactSchema,
      default: () => ({ name: "", email: "", phone: "" }),
    },
    samUrl: { type: String, default: "" },
    source: { type: String, default: "sam.gov" },
  },
  {
    timestamps: true,
    collection: "rfps",
  }
);

// Compound indexes tailored for hot filter+sort queries at 76k+ scale
// without in-memory sorts. Leading prefixes also cover status/facet scans cleanly.
rfpSchema.index(
  { status: 1, responseDeadline: 1, postedDate: -1 },
  { name: "rfp_status_deadline_idx" }
);
rfpSchema.index(
  { status: 1, postedDate: -1, responseDeadline: 1 },
  { name: "rfp_status_posted_idx" }
);
rfpSchema.index(
  { status: 1, popState: 1, responseDeadline: 1 },
  { name: "rfp_status_state_deadline_idx" }
);
rfpSchema.index(
  { status: 1, industryCategory: 1, responseDeadline: 1 },
  { name: "rfp_status_industry_deadline_idx" }
);

// Lean text index strictly limited to title, agency, and solicitationNumber
// (explicitly excludes overview to keep MongoDB Atlas M0 index footprint minimal).
rfpSchema.index(
  {
    title: "text",
    agency: "text",
    solicitationNumber: "text",
  },
  { name: "rfp_lean_text_idx" }
);

export type RfpDocument = InferSchemaType<typeof rfpSchema>;

export const RfpModel: Model<RfpDocument> =
  (mongoose.models.Rfp as Model<RfpDocument> | undefined) ||
  mongoose.model<RfpDocument>("Rfp", rfpSchema);
