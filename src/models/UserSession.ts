import mongoose, { Schema, type Model } from "mongoose";

const userSessionSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
      index: true,
      select: false,
    },
    sessionFamilyId: { type: String, required: true, index: true },
    rememberMe: { type: Boolean, default: false },
    expiresAt: { type: Date, required: true },
    lastActiveAt: { type: Date, required: true, default: () => new Date() },
    revokedAt: { type: Date, default: null, index: true },
    revokedReason: {
      type: String,
      enum: ["logout", "logout_all", "password_change", "admin_revoke", "security_rotation", null],
      default: null,
    },
    ipHash: { type: String, default: "" },
    userAgentSummary: { type: String, default: "", maxlength: 180 },
  },
  { timestamps: true, collection: "user_sessions" }
);

// MongoDB automatically cleans up expired session records
userSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
userSessionSchema.index({ userId: 1, revokedAt: 1, expiresAt: 1 });

export type UserSessionDoc = mongoose.InferSchemaType<typeof userSessionSchema>;

export const UserSessionModel: Model<UserSessionDoc> =
  (mongoose.models.UserSession as Model<UserSessionDoc>) ||
  mongoose.model<UserSessionDoc>("UserSession", userSessionSchema);
