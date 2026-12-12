import mongoose, { Schema, type Model } from "mongoose";

export const USER_ROLES = ["member", "moderator", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ACCOUNT_STATUSES = [
  "pending_verification",
  "active",
  "suspended",
  "deleted",
] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export const PLAN_TIERS = ["free", "basic", "professional", "premium"] as const;
export type PlanTier = (typeof PLAN_TIERS)[number];

export const SUBSCRIPTION_STATUSES = [
  "none",
  "trialing",
  "active",
  "past_due",
  "canceled",
  "expired",
] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

const planSnapshotSchema = new Schema(
  {
    tier: { type: String, enum: PLAN_TIERS, default: "free", required: true },
    status: {
      type: String,
      enum: SUBSCRIPTION_STATUSES,
      default: "none",
      required: true,
    },
    billingInterval: {
      type: String,
      enum: ["monthly", "annual", null],
      default: null,
    },
    provider: {
      type: String,
      enum: ["manual", "stripe", "paddle", "polar"],
      default: "manual",
      required: true,
    },
    externalCustomerId: { type: String, default: null },
    trialStartedAt: { type: Date, default: null },
    trialEndsAt: { type: Date, default: null },
    currentPeriodStart: { type: Date, default: null },
    currentPeriodEnd: { type: Date, default: null },
    canceledAt: { type: Date, default: null },
    cancelAtPeriodEnd: { type: Boolean, default: false },
    gracePeriodEndsAt: { type: Date, default: null },
  },
  { _id: false }
);

const usageCountersSchema = new Schema(
  {
    windowStartAt: { type: Date, required: true, default: () => new Date() },
    windowEndsAt: {
      type: Date,
      required: true,
      default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
    pdfBriefsUsedThisWindow: { type: Number, default: 0, min: 0 },
    pdfReportsUsedThisWindow: { type: Number, default: 0, min: 0 },
    pdfComparesUsedThisWindow: { type: Number, default: 0, min: 0 },
    conciergeRequestsUsedThisWindow: { type: Number, default: 0, min: 0 },
    lastPdfExportAt: { type: Date, default: null },
    lastConciergeRequestAt: { type: Date, default: null },
    savedPipelineCount: { type: Number, default: 0, min: 0 },
    savedCalculationsCount: { type: Number, default: 0, min: 0 },
    readinessItemsCount: { type: Number, default: 0, min: 0 },
    activeRenewalsCount: { type: Number, default: 0, min: 0 },
    freeSearchesUsed: { type: Number, default: 0, min: 0 },
    lastFreeSearchAt: { type: Date, default: null },
    freeCalculatorRunsUsed: { type: Number, default: 0, min: 0 },
    calculatorRunsUsedThisWindow: { type: Number, default: 0, min: 0 },
    lastCalculatorRunAt: { type: Date, default: null },
  },
  { _id: false }
);

const userSchema = new Schema(
  {
    fullName: { type: String, required: false, trim: true, maxlength: 80, default: "" },
    displayName: { type: String, trim: true, maxlength: 40, default: "" },
    email: { type: String, lowercase: true, trim: true, default: undefined },
    phoneE164: { type: String, trim: true, default: undefined },
    primaryContactChannel: {
      type: String,
      enum: ["email", "phone"],
      required: true,
    },
    homeState: { type: String, uppercase: true, trim: true, default: "" },
    timezone: { type: String, trim: true, default: "America/New_York" },

    // Credentials & Lockouts (excluded by default via select: false)
    passwordHash: { type: String, required: true, select: false },
    passwordChangedAt: {
      type: Date,
      required: true,
      default: () => new Date(),
    },
    failedLoginCount: { type: Number, default: 0, min: 0 },
    lastFailedLoginAt: { type: Date, default: null },
    lockedUntil: { type: Date, default: null },
    twoFactor: {
      enabled: { type: Boolean, default: false },
      method: {
        type: String,
        enum: ["none", "totp", "email_otp"],
        default: "none",
      },
      updatedAt: { type: Date, default: null },
    },

    // Verification, Consent & Audit Timestamps
    emailVerifiedAt: { type: Date, default: null },
    phoneVerifiedAt: { type: Date, default: null },
    acceptedTermsAt: { type: Date, required: true },
    acceptedPrivacyAt: { type: Date, required: true },
    termsVersion: { type: String, required: true, default: "2026-01" },
    nonConsultancyAckAt: { type: Date, required: true },
    marketingOptInAt: { type: Date, default: null },
    onboardingCompletedAt: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
    lastActiveAt: { type: Date, default: null },
    suspendedAt: { type: Date, default: null },
    suspensionReason: { type: String, default: null },
    deletedAt: { type: Date, default: null },

    // RBAC & Account Lifecycle (Never client-writable)
    role: {
      type: String,
      enum: USER_ROLES,
      default: "member",
      required: true,
      index: true,
    },
    accountStatus: {
      type: String,
      enum: ACCOUNT_STATUSES,
      default: "active",
      required: true,
      index: true,
    },

    // Plan Snapshot, Usage Quotas & Calendar Token
    planSnapshot: { type: planSnapshotSchema, default: () => ({}) },
    usage: { type: usageCountersSchema, default: () => ({}) },
    calendarFeed: {
      tokenHash: { type: String, default: null, select: false },
      rotatedAt: { type: Date, default: null },
      enabled: { type: Boolean, default: false },
    },
  },
  { timestamps: true, collection: "users" }
);

userSchema.index({ email: 1 }, { unique: true, sparse: true });
userSchema.index({ phoneE164: 1 }, { unique: true, sparse: true });
userSchema.index({ accountStatus: 1, "planSnapshot.tier": 1 });

export type UserDoc = mongoose.InferSchemaType<typeof userSchema>;

if (
  process.env.NODE_ENV !== "production" &&
  mongoose.models.User?.schema?.path("fullName")?.isRequired
) {
  delete mongoose.models.User;
}

export const UserModel: Model<UserDoc> =
  (mongoose.models.User as Model<UserDoc>) ||
  mongoose.model<UserDoc>("User", userSchema);
