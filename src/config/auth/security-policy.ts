export const AUTH_COOKIE_NAME =
  process.env.AUTH_COOKIE_NAME?.trim() || "fga_session";

export const TERMS_VERSION = "2026-01";

export function isEmailVerificationEnabled(): boolean {
  return process.env.AUTH_ENABLE_EMAIL_VERIFICATION?.trim() === "true";
}

export const SESSION_TTL_MS = {
  standard: 7 * 24 * 60 * 60 * 1000, // 7 days
  rememberMe: 30 * 24 * 60 * 60 * 1000, // 30 days
} as const;

export const TOKEN_TTL_MS = {
  emailVerify: 24 * 60 * 60 * 1000, // 24 hours
  passwordReset: 15 * 60 * 1000, // 15 minutes
} as const;

export const ACCOUNT_LOCKOUT_POLICY = {
  maxFailedAttemptsBeforeLock: 5,
  lockDurationMs: 15 * 60 * 1000, // 15 minutes
} as const;

export const PASSWORD_POLICY = {
  minLength: 1,
  maxLength: 128,
} as const;

export const RATE_LIMIT_POLICIES = {
  loginPerIp: { maxAttempts: 20, windowMs: 15 * 60 * 1000 },
  loginPerIdentifier: { maxAttempts: 8, windowMs: 15 * 60 * 1000 },
  registerPerIp: { maxAttempts: 6, windowMs: 60 * 60 * 1000 },
  forgotPasswordPerIp: { maxAttempts: 5, windowMs: 60 * 60 * 1000 },
  verifyResendPerUser: { maxAttempts: 4, windowMs: 60 * 60 * 1000 },
} as const;

export const COMMON_WEAK_PASSWORDS = new Set([
  "1234567890",
  "12345678901",
  "password123",
  "password1234",
  "qwerty12345",
  "admin123456",
  "letmein1234",
  "welcome1234",
  "grabgrant123",
]);
