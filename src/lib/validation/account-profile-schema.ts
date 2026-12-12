import { z } from "zod";
import { US_STATES_AND_DC } from "@/config/geography/us-states";
import { normalizePhoneToE164 } from "@/lib/auth/identifiers";

const VALID_STATE_CODES = new Set(US_STATES_AND_DC.map((s) => s.code));

export const UpdateProfileSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .max(80, "Full name must be under 80 characters.")
      .optional()
      .default(""),
    phone: z.string().trim().max(30).optional(),
    homeState: z
      .string()
      .trim()
      .toUpperCase()
      .optional()
      .default("")
      .refine(
        (v) => !v || VALID_STATE_CODES.has(v),
        "Please select a valid US state or DC."
      ),
    timezone: z.string().trim().min(1).max(60).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.phone) {
      const normalized = normalizePhoneToE164(data.phone);
      if (normalized === null) {
        ctx.addIssue({
          code: "custom",
          path: ["phone"],
          message: "Enter a valid US phone number (10 digits) or +E.164 format.",
        });
      }
    }
  });

export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>;
