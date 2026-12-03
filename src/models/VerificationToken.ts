import mongoose, { Schema, type Model } from "mongoose";

export const VERIFICATION_PURPOSES = [
  "email_verify",
  "phone_otp",
  "password_reset",
  "email_change",
] as const;
export type VerificationPurpose = (typeof VERIFICATION_PURPOSES)[number];

const verificationTokenSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    purpose: {
      type: String,
      enum: VERIFICATION_PURPOSES,
      required: true,
      index: true,
    },
    targetIdentifier: { type: String, required: true, trim: true },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
      index: true,
      select: false,
    },
    attemptsCount: { type: Number, default: 0, min: 0 },
    expiresAt: { type: Date, required: true },
    consumedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: "verification_tokens" }
);

verificationTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
verificationTokenSchema.index({ userId: 1, purpose: 1, consumedAt: 1 });

export type VerificationTokenDoc = mongoose.InferSchemaType<
  typeof verificationTokenSchema
>;

export const VerificationTokenModel: Model<VerificationTokenDoc> =
  (mongoose.models.VerificationToken as Model<VerificationTokenDoc>) ||
  mongoose.model<VerificationTokenDoc>(
    "VerificationToken",
    verificationTokenSchema
  );
