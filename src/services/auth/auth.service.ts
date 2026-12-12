import { randomUUID } from "node:crypto";
import type { Types } from "mongoose";
import {
  generateSecureToken,
  hashPassword,
  sha256Hex,
  verifyPassword,
} from "@/lib/auth/crypto";
import {
  ACCOUNT_LOCKOUT_POLICY,
  isEmailVerificationEnabled,
  SESSION_TTL_MS,
  TERMS_VERSION,
  TOKEN_TTL_MS,
} from "@/config/auth/security-policy";
import {
  normalizeEmail,
  normalizePhoneToE164,
  parseLoginIdentifier,
} from "@/lib/auth/identifiers";
import { isGrabGrantDomainEmail } from "@/lib/auth/admin-policy";
import { serializeAuthUser } from "@/lib/auth/serialize-user";
import { AuthError } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongodb";
import type {
  LoginInput,
  RegisterInput,
} from "@/lib/validation/auth-schemas";
import { SITE_ORIGIN } from "@/lib/seo/indexability";
import { SecurityAuditLogModel } from "@/models/SecurityAuditLog";
import { UserModel } from "@/models/User";
import { UserSessionModel } from "@/models/UserSession";
import { VerificationTokenModel } from "@/models/VerificationToken";
import {
  buildBrandedEmailHtml,
  getSupportInboxEmail,
  sendTransactionalEmail,
} from "@/services/notifications/email-provider";
import type { AuthUserDTO } from "@/types/auth";

export interface AuthRequestContext {
  ipHash: string;
  userAgentSummary: string;
  originUrl?: string;
}

function escapeEmailHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getAppBaseUrl(originUrl?: string): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  if (originUrl) return originUrl.replace(/\/$/, "");
  return SITE_ORIGIN;
}

async function sendWelcomeEmail(params: {
  email: string;
  fullName: string;
  baseUrl: string;
}): Promise<void> {
  const greeting = params.fullName.trim() || "there";
  const safeGreeting = escapeEmailHtml(greeting);
  const safeBaseUrl = escapeEmailHtml(params.baseUrl);

  await sendTransactionalEmail({
    to: params.email,
    subject: "Welcome to GrabGrant — Find US Grants & Public Aid",
    text: [
      `Hi ${greeting},`,
      "",
      "Welcome to GrabGrant! Your account is active and ready to use.",
      "",
      "Quick ways to get started:",
      `- Run the Aid & Grant Matcher: ${params.baseUrl}/grants/finder`,
      `- Check 2026-27 Eligibility Calculators: ${params.baseUrl}/grants/calculators`,
      `- Set State & Category Alert Preferences: ${params.baseUrl}/dashboard/preferences`,
      "",
      "GrabGrant connects you directly to official government and verified nonprofit portals with zero middleman fees.",
      `— GrabGrant Support (${getSupportInboxEmail()})`,
    ].join("\n"),
    html: buildBrandedEmailHtml({
      eyebrow: "Welcome to GrabGrant",
      heading: "Your Public Aid Workspace Is Ready",
      bodyHtml: `<p style="margin:0 0 14px;">Hi ${safeGreeting},</p>
      <p style="margin:0 0 16px;">Thanks for joining GrabGrant. Your account is active and ready to help you discover federal, state, and local assistance with direct official application links.</p>
      <ul style="margin:0 0 20px;padding-left:20px;color:#3f2d22;">
        <li style="margin:6px 0;"><a href="${safeBaseUrl}/grants/finder" style="color:#5c371d;font-weight:600;">Aid &amp; Grant Matcher</a> — Filter open programs by state, applicant profile, and grant vs. loan type.</li>
        <li style="margin:6px 0;"><a href="${safeBaseUrl}/grants/calculators" style="color:#5c371d;font-weight:600;">2026–27 Calculators Hub</a> — Check FPL thresholds, IRS EITC, Pell, VA/ABLE, and local ZIP utilities.</li>
        <li style="margin:6px 0;"><a href="${safeBaseUrl}/dashboard/preferences" style="color:#5c371d;font-weight:600;">Alert Preferences</a> — Choose email digests and deadline reminders for your state.</li>
      </ul>
      <p style="margin:0;"><a href="${safeBaseUrl}/grants/finder" style="display:inline-block;background-color:#5c371d;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:11px 22px;border-radius:9999px;">Start Matching Programs</a></p>`,
    }),
  });
}

async function sendPasswordChangedAlert(params: {
  email: string;
  fullName: string;
  changedAt: Date;
  baseUrl: string;
}): Promise<void> {
  const greeting = params.fullName.trim() || "there";
  const safeGreeting = escapeEmailHtml(greeting);
  const safeBaseUrl = escapeEmailHtml(params.baseUrl);
  const formattedTime = `${params.changedAt.toISOString().slice(0, 16).replace("T", " ")} UTC`;
  const supportEmail = getSupportInboxEmail();

  await sendTransactionalEmail({
    to: params.email,
    subject: "Your GrabGrant password was changed",
    text: [
      `Hi ${greeting},`,
      "",
      `Your GrabGrant account password was updated on ${formattedTime}.`,
      "For your security, all previously active sessions were signed out automatically.",
      "",
      `Sign back in here: ${params.baseUrl}/login`,
      "",
      `If you did not make this change, contact ${supportEmail} immediately or reset your password at ${params.baseUrl}/forgot-password.`,
    ].join("\n"),
    html: buildBrandedEmailHtml({
      eyebrow: "Account Security Notice",
      heading: "Your Password Was Changed",
      bodyHtml: `<p style="margin:0 0 14px;">Hi ${safeGreeting},</p>
      <p style="margin:0 0 14px;">Your GrabGrant account password was updated on <strong>${escapeEmailHtml(formattedTime)}</strong>.</p>
      <p style="margin:0 0 20px;">For your protection, every previously active session on your account has been signed out.</p>
      <p style="margin:0 0 18px;"><a href="${safeBaseUrl}/login" style="display:inline-block;background-color:#5c371d;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:11px 22px;border-radius:9999px;">Sign In to GrabGrant</a></p>
      <div style="border-top:1px solid #efe5d7;padding-top:14px;font-size:12px;color:#594436;">
        <p style="margin:0;">Didn&apos;t make this change? Reset your password right away at <a href="${safeBaseUrl}/forgot-password" style="color:#5c371d;">${safeBaseUrl}/forgot-password</a> and contact <a href="mailto:${escapeEmailHtml(supportEmail)}" style="color:#5c371d;">${escapeEmailHtml(supportEmail)}</a>.</p>
      </div>`,
    }),
  });
}

async function createSessionForUser(params: {
  userId: Types.ObjectId | string;
  rememberMe: boolean;
  ctx: AuthRequestContext;
}): Promise<{ rawToken: string; expiresAt: Date }> {
  const rawToken = generateSecureToken(32);
  const tokenHash = sha256Hex(rawToken);
  const ttlMs = params.rememberMe
    ? SESSION_TTL_MS.rememberMe
    : SESSION_TTL_MS.standard;
  const expiresAt = new Date(Date.now() + ttlMs);

  await UserSessionModel.create({
    userId: params.userId,
    tokenHash,
    sessionFamilyId: randomUUID(),
    rememberMe: params.rememberMe,
    expiresAt,
    lastActiveAt: new Date(),
    ipHash: params.ctx.ipHash,
    userAgentSummary: params.ctx.userAgentSummary,
  });

  return { rawToken, expiresAt };
}

async function issueEmailVerification(params: {
  userId: Types.ObjectId | string;
  email: string;
  fullName: string;
  ctx: AuthRequestContext;
}): Promise<void> {
  await VerificationTokenModel.updateMany(
    { userId: params.userId, purpose: "email_verify", consumedAt: null },
    { $set: { consumedAt: new Date() } }
  );

  const rawToken = generateSecureToken(32);
  await VerificationTokenModel.create({
    userId: params.userId,
    purpose: "email_verify",
    targetIdentifier: params.email,
    tokenHash: sha256Hex(rawToken),
    expiresAt: new Date(Date.now() + TOKEN_TTL_MS.emailVerify),
  });

  const greetingName = params.fullName.trim() || "there";
  const verifyUrl = `${getAppBaseUrl(params.ctx.originUrl)}/verify-email?token=${encodeURIComponent(rawToken)}`;
  const safeGreeting = escapeEmailHtml(greetingName);
  const safeVerifyUrl = escapeEmailHtml(verifyUrl);
  await sendTransactionalEmail({
    to: params.email,
    subject: "Verify your GrabGrant email address",
    text: `Hi ${greetingName},\n\nVerify your email for GrabGrant grant alerts and account security:\n${verifyUrl}\n\nThis link expires in 24 hours.`,
    html: buildBrandedEmailHtml({
      eyebrow: "GrabGrant Account Verification",
      heading: "Verify Your Email Address",
      bodyHtml: `<p style="margin:0 0 14px;">Hi ${safeGreeting},</p>
      <p style="margin:0 0 18px;">Verify your email address to activate GrabGrant grant alerts and account recovery. This link expires in <strong>24 hours</strong>.</p>
      <p style="margin:0 0 22px;"><a href="${safeVerifyUrl}" style="display:inline-block;background-color:#5c371d;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 24px;border-radius:9999px;">Verify Email Address</a></p>
      <p style="margin:0 0 6px;font-size:12px;color:#594436;">Or paste this link into your browser:</p>
      <p style="margin:0;font-size:12px;word-break:break-all;color:#5c371d;">${safeVerifyUrl}</p>`,
    }),
  });

  await SecurityAuditLogModel.create({
    userId: params.userId,
    actorId: params.userId,
    eventType: "EMAIL_VERIFICATION_SENT",
    resourceType: "verification_token",
    ipHash: params.ctx.ipHash,
    userAgentSummary: params.ctx.userAgentSummary,
  });
}

export async function registerUser(
  input: RegisterInput,
  ctx: AuthRequestContext
): Promise<{ user: AuthUserDTO; rawSessionToken: string; expiresAt: Date }> {
  await connectToDatabase();

  const email = normalizeEmail(input.email);
  if (email && isGrabGrantDomainEmail(email)) {
    throw new AuthError(
      "Internal @grabgrant.com accounts cannot be registered through public sign-up.",
      403
    );
  }
  const phoneNormalized = normalizePhoneToE164(input.phone);
  const phoneE164 = typeof phoneNormalized === "string" ? phoneNormalized : undefined;

  const conflictConds: Record<string, unknown>[] = [];
  if (email) conflictConds.push({ email });
  if (phoneE164) conflictConds.push({ phoneE164 });

  if (conflictConds.length > 0) {
    const existing = await UserModel.findOne({ $or: conflictConds })
      .select("_id")
      .lean();
    if (existing) {
      throw new AuthError(
        "Unable to create account with the provided email or phone. Try signing in or resetting your password.",
        409
      );
    }
  }

  const now = new Date();
  const windowEndsAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const passwordHash = await hashPassword(input.password);

  const trimmedName = (input.fullName ?? "").trim();
  const emailAlias = email ? email.split("@")[0]?.slice(0, 40) : "";
  const derivedDisplayName =
    trimmedName.split(/\s+/)[0] || trimmedName || emailAlias || "Member";

  const created = await UserModel.create({
    fullName: trimmedName,
    displayName: derivedDisplayName,
    email,
    phoneE164,
    primaryContactChannel: email ? "email" : "phone",
    homeState: input.homeState || "",
    timezone: input.timezone || "America/New_York",
    passwordHash,
    passwordChangedAt: now,
    acceptedTermsAt: now,
    acceptedPrivacyAt: now,
    termsVersion: TERMS_VERSION,
    nonConsultancyAckAt: now,
    marketingOptInAt: input.marketingOptIn ? now : null,
    lastLoginAt: now,
    lastActiveAt: now,
    role: "member",
    accountStatus: "active",
    planSnapshot: {
      tier: "free",
      status: "none",
      billingInterval: null,
      provider: "manual",
      cancelAtPeriodEnd: false,
    },
    usage: {
      windowStartAt: now,
      windowEndsAt,
    },
  });

  const { rawToken, expiresAt } = await createSessionForUser({
    userId: created._id,
    rememberMe: false,
    ctx,
  });

  await SecurityAuditLogModel.create({
    userId: created._id,
    actorId: created._id,
    eventType: "REGISTER_SUCCESS",
    resourceType: "user",
    resourceId: String(created._id),
    ipHash: ctx.ipHash,
    userAgentSummary: ctx.userAgentSummary,
  });

  if (email && isEmailVerificationEnabled()) {
    void issueEmailVerification({
      userId: created._id,
      email,
      fullName: created.fullName ?? "",
      ctx,
    }).catch((err) => console.error("[issueEmailVerification]", err));
  } else if (email) {
    void sendWelcomeEmail({
      email,
      fullName: created.fullName ?? "",
      baseUrl: getAppBaseUrl(ctx.originUrl),
    }).catch((err) => console.error("[sendWelcomeEmail]", err));
  }

  return {
    user: serializeAuthUser(created.toObject() as unknown as Record<string, unknown>),
    rawSessionToken: rawToken,
    expiresAt,
  };
}

export async function loginUser(
  input: LoginInput,
  ctx: AuthRequestContext
): Promise<{ user: AuthUserDTO; rawSessionToken: string; expiresAt: Date }> {
  await connectToDatabase();

  const parsed = parseLoginIdentifier(input.identifier);
  if (parsed.kind === "invalid" || !parsed.normalized) {
    throw new AuthError("Invalid email/phone or password.", 401);
  }

  const query =
    parsed.kind === "email"
      ? { email: parsed.normalized }
      : { phoneE164: parsed.normalized };

  const userDoc = await UserModel.findOne(query).select("+passwordHash");
  if (!userDoc) {
    throw new AuthError("Invalid email/phone or password.", 401);
  }

  if (userDoc.accountStatus === "suspended" || userDoc.accountStatus === "deleted") {
    throw new AuthError(
      "This account is currently unavailable. Please contact support.",
      403
    );
  }

  const now = new Date();
  if (userDoc.lockedUntil && userDoc.lockedUntil > now) {
    throw new AuthError(
      "Too many failed sign-in attempts. Please wait 15 minutes or reset your password.",
      429
    );
  }

  const valid = await verifyPassword(input.password, userDoc.passwordHash);
  if (!valid) {
    const nextFailures = (userDoc.failedLoginCount ?? 0) + 1;
    const shouldLock =
      nextFailures >= ACCOUNT_LOCKOUT_POLICY.maxFailedAttemptsBeforeLock;

    await UserModel.updateOne(
      { _id: userDoc._id },
      {
        $set: {
          failedLoginCount: nextFailures,
          lastFailedLoginAt: now,
          ...(shouldLock
            ? {
                lockedUntil: new Date(
                  now.getTime() + ACCOUNT_LOCKOUT_POLICY.lockDurationMs
                ),
              }
            : {}),
        },
      }
    );

    await SecurityAuditLogModel.create({
      userId: userDoc._id,
      actorId: userDoc._id,
      eventType: shouldLock ? "ACCOUNT_LOCKED" : "LOGIN_FAILED",
      resourceType: "user",
      resourceId: String(userDoc._id),
      ipHash: ctx.ipHash,
      userAgentSummary: ctx.userAgentSummary,
    });

    throw new AuthError(
      shouldLock
        ? "Too many failed sign-in attempts. Please wait 15 minutes or reset your password."
        : "Invalid email/phone or password.",
      shouldLock ? 429 : 401
    );
  }

  await UserModel.updateOne(
    { _id: userDoc._id },
    {
      $set: {
        failedLoginCount: 0,
        lastFailedLoginAt: null,
        lockedUntil: null,
        lastLoginAt: now,
        lastActiveAt: now,
      },
    }
  );

  const { rawToken, expiresAt } = await createSessionForUser({
    userId: userDoc._id,
    rememberMe: Boolean(input.rememberMe),
    ctx,
  });

  await SecurityAuditLogModel.create({
    userId: userDoc._id,
    actorId: userDoc._id,
    eventType: "LOGIN_SUCCESS",
    resourceType: "user",
    resourceId: String(userDoc._id),
    ipHash: ctx.ipHash,
    userAgentSummary: ctx.userAgentSummary,
  });

  const freshUser = await UserModel.findById(userDoc._id).lean();
  if (!freshUser) {
    throw new AuthError("Account not found.", 401);
  }

  return {
    user: serializeAuthUser(freshUser as unknown as Record<string, unknown>),
    rawSessionToken: rawToken,
    expiresAt,
  };
}

export async function logoutCurrentSession(
  rawSessionToken: string | undefined,
  ctx: AuthRequestContext
): Promise<void> {
  if (!rawSessionToken) return;
  await connectToDatabase();

  const tokenHash = sha256Hex(rawSessionToken);
  const revoked = await UserSessionModel.findOneAndUpdate(
    { tokenHash, revokedAt: null },
    { $set: { revokedAt: new Date(), revokedReason: "logout" } },
    { returnDocument: "after" }
  ).lean();

  if (revoked) {
    await SecurityAuditLogModel.create({
      userId: revoked.userId,
      actorId: revoked.userId,
      eventType: "LOGOUT",
      resourceType: "session",
      resourceId: String(revoked._id),
      ipHash: ctx.ipHash,
      userAgentSummary: ctx.userAgentSummary,
    });
  }
}

export async function logoutAllSessions(
  userId: string,
  ctx: AuthRequestContext
): Promise<number> {
  await connectToDatabase();

  const result = await UserSessionModel.updateMany(
    { userId, revokedAt: null },
    { $set: { revokedAt: new Date(), revokedReason: "logout_all" } }
  );

  await SecurityAuditLogModel.create({
    userId,
    actorId: userId,
    eventType: "LOGOUT_ALL",
    resourceType: "user",
    resourceId: userId,
    ipHash: ctx.ipHash,
    userAgentSummary: ctx.userAgentSummary,
    metadata: { revokedCount: result.modifiedCount },
  });

  return result.modifiedCount;
}

export async function requestPasswordReset(
  rawEmail: string,
  ctx: AuthRequestContext
): Promise<void> {
  await connectToDatabase();
  const email = normalizeEmail(rawEmail);
  if (!email) return;

  const user = await UserModel.findOne({ email, accountStatus: "active" }).lean();
  // Always exit silently if not found to block account enumeration
  if (!user) return;

  await VerificationTokenModel.updateMany(
    { userId: user._id, purpose: "password_reset", consumedAt: null },
    { $set: { consumedAt: new Date() } }
  );

  const rawToken = generateSecureToken(32);
  await VerificationTokenModel.create({
    userId: user._id,
    purpose: "password_reset",
    targetIdentifier: email,
    tokenHash: sha256Hex(rawToken),
    expiresAt: new Date(Date.now() + TOKEN_TTL_MS.passwordReset),
  });

  const resetGreeting = (user.fullName ?? "").trim() || "there";
  const resetUrl = `${getAppBaseUrl(ctx.originUrl)}/reset-password?token=${encodeURIComponent(rawToken)}`;
  const safeGreeting = escapeEmailHtml(resetGreeting);
  const safeResetUrl = escapeEmailHtml(resetUrl);

  await sendTransactionalEmail({
    to: email,
    subject: "Reset your GrabGrant password",
    text: [
      `Hi ${resetGreeting},`,
      "",
      "We received a request to reset the password for your GrabGrant account.",
      "",
      `Reset your password using this one-time link (valid for 15 minutes):`,
      resetUrl,
      "",
      "For your security, completing this reset will automatically sign out any existing active sessions.",
      "If you did not request a password reset, you can safely ignore this message — your password will remain unchanged.",
      "",
      "— GrabGrant Support (support@grabgrant.com)",
    ].join("\n"),
    html: buildBrandedEmailHtml({
      eyebrow: "GrabGrant Account Security",
      heading: "Reset Your Password",
      bodyHtml: `<p style="margin:0 0 14px;">Hi ${safeGreeting},</p>
      <p style="margin:0 0 18px;">We received a request to reset the password for your GrabGrant account. Click the button below to choose a new password. This one-time link expires in <strong>15 minutes</strong>.</p>
      <p style="margin:0 0 22px;">
        <a href="${safeResetUrl}" style="display:inline-block;background-color:#5c371d;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 24px;border-radius:9999px;">Reset Password</a>
      </p>
      <p style="margin:0 0 8px;font-size:12px;color:#594436;">If the button above doesn&apos;t work, copy and paste this link into your browser:</p>
      <p style="margin:0;font-size:12px;word-break:break-all;color:#5c371d;">${safeResetUrl}</p>`,
      footerHtml: `<p style="margin:0 0 4px;">For your protection, updating your password immediately signs out all other active sessions.</p>
      <p style="margin:0;">Didn&apos;t request this? Safely ignore this email or reach us at <a href="mailto:support@grabgrant.com" style="color:#5c371d;">support@grabgrant.com</a>.</p>`,
    }),
  });

  await SecurityAuditLogModel.create({
    userId: user._id,
    actorId: user._id,
    eventType: "PASSWORD_RESET_REQUESTED",
    resourceType: "user",
    resourceId: String(user._id),
    ipHash: ctx.ipHash,
    userAgentSummary: ctx.userAgentSummary,
  });
}

export async function resetPasswordWithToken(
  rawToken: string,
  newPassword: string,
  ctx: AuthRequestContext
): Promise<void> {
  await connectToDatabase();

  const tokenHash = sha256Hex(rawToken);
  const now = new Date();

  const tokenDoc = await VerificationTokenModel.findOneAndUpdate(
    {
      tokenHash,
      purpose: "password_reset",
      consumedAt: null,
      expiresAt: { $gt: now },
    },
    { $set: { consumedAt: now } },
    { returnDocument: "before" }
  ).lean();

  if (!tokenDoc) {
    throw new AuthError("This password reset link is invalid or has expired.", 400);
  }

  const nextHash = await hashPassword(newPassword);

  await UserModel.updateOne(
    { _id: tokenDoc.userId },
    {
      $set: {
        passwordHash: nextHash,
        passwordChangedAt: now,
        failedLoginCount: 0,
        lastFailedLoginAt: null,
        lockedUntil: null,
      },
    }
  );

  // Immediately revoke every active session when password changes
  await UserSessionModel.updateMany(
    { userId: tokenDoc.userId, revokedAt: null },
    { $set: { revokedAt: now, revokedReason: "password_change" } }
  );

  await SecurityAuditLogModel.create({
    userId: tokenDoc.userId,
    actorId: tokenDoc.userId,
    eventType: "PASSWORD_RESET_COMPLETED",
    resourceType: "user",
    resourceId: String(tokenDoc.userId),
    ipHash: ctx.ipHash,
    userAgentSummary: ctx.userAgentSummary,
  });

  const resetUser = await UserModel.findById(tokenDoc.userId)
    .select("fullName email")
    .lean();
  const confirmEmail = resetUser?.email || tokenDoc.targetIdentifier;
  if (confirmEmail && confirmEmail.includes("@")) {
    void sendPasswordChangedAlert({
      email: confirmEmail,
      fullName: resetUser?.fullName ?? "",
      changedAt: now,
      baseUrl: getAppBaseUrl(ctx.originUrl),
    }).catch((err) => console.error("[sendPasswordChangedAlert]", err));
  }
}

export async function verifyEmailWithToken(
  rawToken: string,
  ctx: AuthRequestContext
): Promise<string> {
  await connectToDatabase();

  const tokenHash = sha256Hex(rawToken);
  const now = new Date();

  const tokenDoc = await VerificationTokenModel.findOneAndUpdate(
    {
      tokenHash,
      purpose: "email_verify",
      consumedAt: null,
      expiresAt: { $gt: now },
    },
    { $set: { consumedAt: now } },
    { returnDocument: "before" }
  ).lean();

  if (!tokenDoc) {
    throw new AuthError(
      "This verification link is invalid or has already expired.",
      400
    );
  }

  await UserModel.updateOne(
    { _id: tokenDoc.userId, email: tokenDoc.targetIdentifier },
    { $set: { emailVerifiedAt: now } }
  );

  await SecurityAuditLogModel.create({
    userId: tokenDoc.userId,
    actorId: tokenDoc.userId,
    eventType: "EMAIL_VERIFIED",
    resourceType: "user",
    resourceId: String(tokenDoc.userId),
    ipHash: ctx.ipHash,
    userAgentSummary: ctx.userAgentSummary,
  });

  return tokenDoc.targetIdentifier;
}

export async function resendEmailVerification(
  userId: string,
  ctx: AuthRequestContext
): Promise<void> {
  await connectToDatabase();

  const user = await UserModel.findById(userId).lean();
  if (!user || !user.email) {
    throw new AuthError("No email address is configured on this account.", 400);
  }
  if (user.emailVerifiedAt) {
    throw new AuthError("Your email address is already verified.", 400);
  }

  await issueEmailVerification({
    userId: user._id,
    email: user.email,
    fullName: user.fullName ?? "",
    ctx,
  });
}

export { updateUserProfile } from "@/services/auth/profile.service";
