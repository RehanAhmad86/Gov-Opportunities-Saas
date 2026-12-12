import mongoose, { Schema, type Model } from "mongoose";

export const PDF_TEMPLATE_TYPES = [
  "pipeline",
  "opportunity",
  "compare",
  "readiness",
] as const;
export type PdfTemplateType = (typeof PDF_TEMPLATE_TYPES)[number];

export const PDF_QUOTA_KEYS = [
  "pdfReport",
  "pdfBrief",
  "pdfCompare",
] as const;
export type PdfQuotaKey = (typeof PDF_QUOTA_KEYS)[number];

const exportLogSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    templateType: {
      type: String,
      enum: PDF_TEMPLATE_TYPES,
      required: true,
      index: true,
    },
    quotaKey: {
      type: String,
      enum: PDF_QUOTA_KEYS,
      required: true,
    },
    filename: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    titleSummary: {
      type: String,
      default: "",
      trim: true,
      maxlength: 200,
    },
    itemCount: {
      type: Number,
      required: true,
      min: 0,
    },
    targetIds: {
      type: [String],
      default: [],
    },
    filtersSummary: {
      type: String,
      default: "",
      maxlength: 300,
    },
    byteSize: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ["generated", "failed"],
      default: "generated",
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      default: () => new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
    },
  },
  { timestamps: true, collection: "export_logs" }
);

exportLogSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
exportLogSchema.index({ userId: 1, createdAt: -1 });

export type ExportLogDoc = mongoose.InferSchemaType<typeof exportLogSchema>;

export const ExportLogModel: Model<ExportLogDoc> =
  (mongoose.models.ExportLog as Model<ExportLogDoc>) ||
  mongoose.model<ExportLogDoc>("ExportLog", exportLogSchema);
