import { stripEmptyValuesForUpdate } from "@/lib/validation/canonical-hash";
import { validateListingOrReject } from "@/lib/validation/validate-listing";
import { OpportunityModel } from "@/models/Opportunity";
import type { QuarantineError } from "@/types/ingestion";

const CURATED_PROTECTED_FIELDS = [
  "title",
  "summary",
  "description",
  "officialApplicationUrl",
  "officialSourceUrl",
  "requiredDocuments",
  "applicationProcedure",
] as const;

export interface UpsertOutcome {
  action: "inserted" | "updated" | "quarantined";
  needsReview: boolean;
  errors: QuarantineError[];
}

export async function upsertCanonicalOpportunity(
  candidate: unknown,
  dryRun: boolean
): Promise<UpsertOutcome> {
  const validation = validateListingOrReject(candidate);
  if (!validation.ok) {
    return {
      action: "quarantined",
      needsReview: false,
      errors: validation.errors,
    };
  }

  const input = validation.data;
  const existing = await OpportunityModel.findOne({
    canonicalKey: input.canonicalKey,
  }).lean();

  if (!existing) {
    if (!dryRun) {
      const { slug, ...rest } = input;
      await OpportunityModel.updateOne(
        { canonicalKey: input.canonicalKey },
        {
          $setOnInsert: {
            slug,
            createdAt: new Date(),
          },
          $set: {
            ...stripEmptyValuesForUpdate(rest as unknown as Record<string, unknown>),
            dataQualityStatus: "verified",
          },
        },
        { upsert: true }
      );
    }
    return { action: "inserted", needsReview: false, errors: [] };
  }

  const isProtectedMerge =
    (existing.fieldOwnership === "curated" ||
      existing.fieldOwnership === "merged") &&
    (input.sourceKey === "sam_aln" || input.sourceKey.startsWith("sam_csv"));

  let needsReview = false;
  if (
    !isProtectedMerge &&
    ((existing.summary && !input.summary) ||
      (existing.benefitAmount?.displayText && !input.benefitAmount?.displayText) ||
      (existing.officialApplicationUrl && !input.officialApplicationUrl))
  ) {
    needsReview = true;
  }

  // Extract slug & immutable insert fields; enforce curated precedence
  const mutablePayload: Record<string, unknown> = {
    ...(input as unknown as Record<string, unknown>),
  };
  delete mutablePayload.slug;
  delete mutablePayload.canonicalKey;

  if (isProtectedMerge) {
    delete mutablePayload.sourceKey;
    for (const protectedKey of CURATED_PROTECTED_FIELDS) {
      delete mutablePayload[protectedKey];
    }
    mutablePayload.fieldOwnership = "merged";
  }

  const sanitizedSet = stripEmptyValuesForUpdate(mutablePayload);
  sanitizedSet.dataQualityStatus = needsReview ? "needs_review" : "verified";

  if (!dryRun) {
    await OpportunityModel.updateOne(
      { canonicalKey: input.canonicalKey },
      { $set: sanitizedSet }
    );
  }

  return { action: "updated", needsReview, errors: [] };
}
