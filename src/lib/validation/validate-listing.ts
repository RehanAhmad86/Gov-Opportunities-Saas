import { z } from "zod";
import type { CanonicalListingInput, QuarantineError } from "@/types/ingestion";

const httpsUrlSchema = z
  .string()
  .url()
  .refine((u) => u.startsWith("https://") || u.startsWith("http://"), {
    message: "Official URL must use https:// or http://",
  });

const keyFactSchema = z.object({
  label: z.string().min(1).max(60),
  value: z.string().min(1).max(160),
  tone: z.enum(["neutral", "highlight", "warning"]).optional(),
});

const structuredTableSchema = z.object({
  title: z.string().min(1).max(140),
  caption: z.string().max(240).optional(),
  columns: z.array(z.string().min(1)).min(1),
  rows: z.array(z.array(z.string())).min(1),
});

const noticeSchema = z.object({
  severity: z.enum(["info", "warning", "cutoff"]),
  title: z.string().min(1).max(120),
  body: z.string().min(1).max(500),
});

export const CanonicalListingSchema = z
  .object({
    canonicalKey: z.string().min(3).max(140),
    slug: z.string().min(3).max(120).regex(/^[a-z0-9-]+$/),
    sourceKey: z.string().min(2).max(64),
    externalId: z.string().min(1).max(140),
    fieldOwnership: z
      .enum(["curated", "api_authoritative", "merged"])
      .optional(),
    primaryCategory: z.string().regex(/^(0[1-9]|1[0-7])$/),
    crossListedCategories: z
      .array(z.string().regex(/^(0[1-9]|1[0-7])$/))
      .optional(),
    subsection: z.string().min(2).max(80),
    tags: z.array(z.string().min(1).max(60)).optional(),
    entityType: z.enum(["programme", "opportunity", "service_provider"]),
    sourceClassification: z.enum([
      "government",
      "nonprofit_community",
      "private_foundation",
    ]),
    title: z.string().min(3).max(240),
    summary: z.string().max(260).optional(),
    description: z.string().max(15000).optional(),
    department: z.string().min(2).max(180),
    geography: z.object({
      country: z.literal("US"),
      scope: z.enum([
        "nationwide",
        "multi_state",
        "state",
        "county",
        "city",
        "tribal",
        "utility_territory",
      ]),
      states: z.array(z.string().min(2).max(4)).min(1),
      counties: z.array(z.string().min(1)).optional(),
      cities: z.array(z.string().min(1)).optional(),
      level: z.enum(["federal", "state", "county", "city"]),
    }),
    audienceTypes: z
      .array(
        z.enum([
          "individual",
          "family",
          "student",
          "homeowner",
          "business",
          "nonprofit",
          "senior",
          "disability",
          "veteran",
          "farmer",
        ])
      )
      .min(1),
    assistanceType: z.enum([
      "grant",
      "rebate",
      "tax_credit",
      "loan",
      "voucher",
      "cash",
      "free_service",
      "training",
      "legal_aid",
    ]),
    isLoanNotGrant: z.boolean().optional(),
    benefitAmount: z
      .object({
        displayText: z.string().min(1).max(100),
        minAmount: z.number().finite().nonnegative().nullable().optional(),
        maxAmount: z.number().finite().nonnegative().nullable().optional(),
        kind: z.enum([
          "fixed_or_cap",
          "percentage",
          "monthly_rate",
          "in_kind_service",
          "variable",
        ]),
      })
      .optional(),
    eligibility: z
      .object({
        summary: z.string().max(1200).optional(),
        criteria: z.array(z.string().min(1)).optional(),
        incomeRequirements: z.string().max(500).optional(),
      })
      .optional(),
    requiredDocuments: z.array(z.string().min(1)).optional(),
    applicationProcedure: z.array(z.string().min(1)).optional(),
    dates: z
      .object({
        openDate: z.date().nullable().optional(),
        closeDate: z.date().nullable().optional(),
        isOngoing: z.boolean(),
        renewalPeriod: z.string().max(120).optional(),
      })
      .optional(),
    status: z.enum(["open", "upcoming", "closed", "ongoing", "waitlist_closed"]),
    officialApplicationUrl: httpsUrlSchema.optional(),
    officialSourceUrl: httpsUrlSchema,
    keyFacts: z.array(keyFactSchema).optional(),
    structuredTables: z.array(structuredTableSchema).optional(),
    notices: z.array(noticeSchema).optional(),
    categorySpecificData: z.record(z.string(), z.unknown()).optional(),
    mapperVersion: z.number().int().positive(),
    fplReferenceYear: z.number().int().min(2020).max(2035).optional(),
    lastVerifiedAt: z.date(),
  })
  .superRefine((data, ctx) => {
    if (
      data.dates?.openDate &&
      data.dates?.closeDate &&
      data.dates.closeDate < data.dates.openDate
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["dates", "closeDate"],
        message: "closeDate cannot precede openDate",
      });
    }
    if (
      data.benefitAmount?.minAmount != null &&
      data.benefitAmount?.maxAmount != null &&
      data.benefitAmount.maxAmount < data.benefitAmount.minAmount
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["benefitAmount", "maxAmount"],
        message: "maxAmount cannot be less than minAmount",
      });
    }
  });

export const AspeFplResponseSchema = z.object({
  year: z.coerce.number().int().min(1983).max(2035),
  state: z
    .string()
    .trim()
    .transform((s) => s.toLowerCase())
    .pipe(z.enum(["us", "ak", "hi"])),
  household_size: z.coerce.number().int().min(1).max(8),
  income: z.coerce.number().finite().positive(),
});

export const ServiceProviderSchema = z.object({
  canonicalKey: z.string().min(3).max(160),
  sourceKey: z.string().min(2).max(64),
  externalId: z.string().min(1).max(160),
  parentCanonicalKeys: z.array(z.string().min(3)).min(1),
  primaryCategory: z.string().regex(/^(0[1-9]|1[0-7])$/),
  name: z.string().min(2).max(200),
  providerType: z.string().min(2).max(80),
  sourceClassification: z.enum([
    "government",
    "nonprofit_community",
    "private_foundation",
  ]),
  status: z.enum(["open", "waitlist_closed", "closed"]),
  geography: z
    .object({
      state: z
        .string()
        .trim()
        .toUpperCase()
        .regex(/^[A-Z]{2}$/, { message: "State must be a 2-letter US code" }),
      county: z.string().min(1).optional(),
      city: z.string().min(1).optional(),
      zip: z.string().min(3).max(12).optional(),
      address: z.string().min(3).optional(),
    })
    .refine(
      (g) => Boolean(g.address || g.city || g.zip || g.county),
      { message: "ServiceProvider requires address, city, zip, or county" }
    ),
  phone: z
    .string()
    .regex(/^\d{3}-\d{3}-\d{4}$/, { message: "Phone must be normalized NNN-NNN-NNNN" })
    .optional(),
  notes: z.string().max(500).optional(),
  officialUrl: httpsUrlSchema,
  lastVerifiedAt: z.date(),
});

export type ValidatedServiceProvider = z.infer<typeof ServiceProviderSchema>;

export function validateServiceProviderOrReject(
  candidate: unknown,
  fallbackExternalId = "unknown"
):
  | { ok: true; data: ValidatedServiceProvider }
  | { ok: false; errors: QuarantineError[] } {
  const parsed = ServiceProviderSchema.safeParse(candidate);
  if (parsed.success) return { ok: true, data: parsed.data };

  const externalId =
    typeof candidate === "object" &&
    candidate !== null &&
    "externalId" in candidate &&
    typeof (candidate as { externalId: unknown }).externalId === "string"
      ? (candidate as { externalId: string }).externalId
      : fallbackExternalId;

  return {
    ok: false,
    errors: parsed.error.issues.map((issue) => ({
      externalId,
      fieldPath: issue.path.join(".") || "root",
      reason: issue.message,
    })),
  };
}

export function validateListingOrReject(
  candidate: unknown,
  fallbackExternalId = "unknown"
):
  | { ok: true; data: CanonicalListingInput }
  | { ok: false; errors: QuarantineError[] } {
  const parsed = CanonicalListingSchema.safeParse(candidate);
  if (parsed.success) {
    return { ok: true, data: parsed.data };
  }

  const externalId =
    typeof candidate === "object" &&
    candidate !== null &&
    "externalId" in candidate &&
    typeof (candidate as { externalId: unknown }).externalId === "string"
      ? (candidate as { externalId: string }).externalId
      : fallbackExternalId;

  return {
    ok: false,
    errors: parsed.error.issues.map((issue) => ({
      externalId,
      fieldPath: issue.path.join(".") || "root",
      reason: issue.message,
    })),
  };
}
