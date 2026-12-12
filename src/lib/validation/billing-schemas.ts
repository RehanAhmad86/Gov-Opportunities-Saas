import { z } from "zod";

export const CheckoutRequestSchema = z
  .object({
    planTier: z.enum(["basic", "professional", "premium"]),
    billingInterval: z.enum(["monthly", "annual"]).default("monthly"),
  })
  .strict();

export const PortalActionSchema = z
  .object({
    action: z.enum(["cancel", "resume", "downgrade_free", "portal_session"]),
  })
  .strict();

export const AdminAssignPlanSchema = z
  .object({
    userId: z.string().trim().min(12),
    planTier: z.enum(["free", "basic", "professional", "premium"]),
    billingInterval: z.enum(["monthly", "annual"]).default("monthly"),
    durationDays: z.number().int().min(1).max(3650).default(30),
  })
  .strict();

export type CheckoutRequestInput = z.infer<typeof CheckoutRequestSchema>;
export type PortalActionInput = z.infer<typeof PortalActionSchema>;
export type AdminAssignPlanInput = z.infer<typeof AdminAssignPlanSchema>;
