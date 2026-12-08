import mongoose, { Schema, type Model } from "mongoose";

export const AUDIT_EVENT_TYPES = [
  "REGISTER_SUCCESS",
  "LOGIN_SUCCESS",
  "LOGIN_FAILED",
  "ACCOUNT_LOCKED",
  "LOGOUT",
  "LOGOUT_ALL",
  "EMAIL_VERIFICATION_SENT",
  "EMAIL_VERIFIED",
  "PASSWORD_RESET_REQUESTED",
  "PASSWORD_RESET_COMPLETED",
  "PLAN_CHANGED",
  "PROFILE_UPDATED",
  "EXPORT_PDF",
  "ADMIN_ACTION",
] as const;
export type AuditEventType = (typeof AUDIT_EVENT_TYPES)[number];

const securityAuditLogSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    actorId: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    eventType: {
      type: String,
      enum: AUDIT_EVENT_TYPES,
      required: true,
      index: true,
    },
    resourceType: { type: String, default: "auth" },
    resourceId: { type: String, default: "" },
    ipHash: { type: String, default: "" },
    userAgentSummary: { type: String, default: "", maxlength: 180 },
    metadata: { type: Schema.Types.Mixed, default: undefined },
    expiresAt: {
      type: Date,
      required: true,
      default: () => new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
    },
  },
  { timestamps: true, collection: "security_audit_logs" }
);

securityAuditLogSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
securityAuditLogSchema.index({ userId: 1, createdAt: -1 });

export type SecurityAuditLogDoc = mongoose.InferSchemaType<
  typeof securityAuditLogSchema
>;

if (
  process.env.NODE_ENV !== "production" &&
  mongoose.models.SecurityAuditLog &&
  !mongoose.models.SecurityAuditLog.schema
    .path("eventType")
    ?.options?.enum?.includes("PROFILE_UPDATED")
) {
  delete mongoose.models.SecurityAuditLog;
}

export const SecurityAuditLogModel: Model<SecurityAuditLogDoc> =
  (mongoose.models.SecurityAuditLog as Model<SecurityAuditLogDoc>) ||
  mongoose.model<SecurityAuditLogDoc>(
    "SecurityAuditLog",
    securityAuditLogSchema
  );
