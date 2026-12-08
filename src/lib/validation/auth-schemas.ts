import { z } from "zod";
import { PASSWORD_POLICY } from "@/config/auth/security-policy";
import { US_STATES_AND_DC } from "@/config/geography/us-states";
import {
  normalizeEmail,
  normalizePhoneToE164,
  parseLoginIdentifier,
} from "@/lib/auth/identifiers";

const VALID_STATE_CODES = new Set(US_STATES_AND_DC.map((s) => s.code));

export const PasswordRuleSchema = z
  .string()
  .min(PASSWORD_POLICY.minLength, "Password is required.")
  .max(
    PASSWORD_POLICY.maxLength,
    `Password must be at most ${PASSWORD_POLICY.maxLength} characters.`
  );

export const RegisterSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .max(80, "Name must be under 80 characters.")
      .optional()
      .default(""),
    email: z.string().trim().optional(),
    phone: z.string().trim().optional(),
    password: PasswordRuleSchema,
    homeState: z
      .string()
      .trim()
      .toUpperCase()
      .optional()
      .refine(
        (v) => !v || VALID_STATE_CODES.has(v),
        "Please select a valid US state or DC."
      ),
    timezone: z.string().trim().max(60).optional(),
    acceptTerms: z.literal(true, {
      message:
        "You must acknowledge Terms, Privacy Policy, and direct .gov non-consultancy rules.",
    }),
    marketingOptIn: z.boolean().optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    const email = normalizeEmail(data.email);
    const phone = normalizePhoneToE164(data.phone);

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      ctx.addIssue({
        code: "custom",
        path: ["email"],
        message: "Please enter a valid email address.",
      });
    }
    if (phone === null) {
      ctx.addIssue({
        code: "custom",
        path: ["phone"],
        message: "Enter a valid US phone number (10 digits) or +E.164 format.",
      });
    }
    if (!email && !phone) {
      ctx.addIssue({
        code: "custom",
        path: ["email"],
        message: "Please enter your email address.",
      });
    }
  });

export {
  UpdateProfileSchema,
  type UpdateProfileInput,
} from "./account-profile-schema";

export const LoginSchema = z
  .object({
    identifier: z.string().trim().min(3, "Enter your email or phone number."),
    password: z.string().min(1, "Password is required.").max(128),
    rememberMe: z.boolean().optional().default(false),
  })
  .strict()
  .superRefine((data, ctx) => {
    const parsed = parseLoginIdentifier(data.identifier);
    if (parsed.kind === "invalid") {
      ctx.addIssue({
        code: "custom",
        path: ["identifier"],
        message: "Enter a valid email address or US/+E.164 phone number.",
      });
    }
  });

export const ForgotPasswordSchema = z
  .object({
    email: z
      .string()
      .trim()
      .email("Enter the email address associated with your account."),
  })
  .strict();

export const ResetPasswordSchema = z
  .object({
    token: z.string().trim().min(20, "Invalid or expired reset link."),
    newPassword: PasswordRuleSchema,
  })
  .strict();

export const VerifyEmailSchema = z
  .object({
    token: z.string().trim().min(20, "Invalid or expired verification link."),
  })
  .strict();

export type RegisterInput = z.infer<typeof RegisterSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;
export type ForgotPasswordInput = z.infer<typeof ForgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof ResetPasswordSchema>;
