import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { sanitizeHtmlToText } from "@/lib/validation/sanitize-html";
import { PolicyChangeAlertModel } from "@/models/PolicyChangeAlert";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const AGENCY_SLUGS = [
  "food-and-nutrition-service",
  "children-and-families-administration",
];

interface FedRegApiResponse {
  results?: Array<{
    document_number?: string;
    title?: string;
    publication_date?: string;
    abstract?: string;
    html_url?: string;
  }>;
}

export async function syncFederalRegisterCat01(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let fetchedCount = 0;
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  for (const agencySlug of AGENCY_SLUGS) {
    const url =
      `https://www.federalregister.gov/api/v1/documents.json` +
      `?conditions[agencies][]=${agencySlug}` +
      `&conditions[type][]=NOTICE` +
      `&conditions[publication_date][gte]=2026-01-01` +
      `&per_page=25` +
      `&fields[]=document_number&fields[]=title&fields[]=publication_date&fields[]=abstract&fields[]=html_url`;

    const res = await fetchJsonWithRetry<FedRegApiResponse>(url);
    const items = res.results ?? [];

    for (const item of items) {
      fetchedCount++;
      const docNum = item.document_number?.trim();
      const title = sanitizeHtmlToText(item.title);
      const pubDate = item.publication_date ? new Date(item.publication_date) : null;
      const htmlUrl = item.html_url?.trim();

      if (!docNum || !title || !pubDate || Number.isNaN(pubDate.getTime()) || !htmlUrl) {
        errors.push({
          externalId: docNum ?? "missing-doc-number",
          fieldPath: "document_number|title|publication_date|html_url",
          reason: "Missing required Federal Register alert field",
        });
        continue;
      }

      const stage = await checkAndStageRawPayload({
        sourceKey: "federal_register",
        externalId: docNum,
        payload: { ...item, agencySlug },
        mapperVersion: MAPPER_VERSION,
        dryRun,
      });

      if (!stage.shouldProcess) {
        unchangedSkipped++;
        continue;
      }

      const existing = await PolicyChangeAlertModel.findOne(
        { documentNumber: docNum },
        { _id: 1 }
      ).lean();

      if (!dryRun) {
        await PolicyChangeAlertModel.updateOne(
          { documentNumber: docNum },
          {
            $set: {
              agencySlug,
              primaryCategory: "01",
              title,
              publicationDate: pubDate,
              abstractText: sanitizeHtmlToText(item.abstract),
              htmlUrl,
              sourceKey: "federal_register",
              lastVerifiedAt: new Date(),
            },
          },
          { upsert: true }
        );
      }

      if (existing) updatedCount++;
      else insertedCount++;
    }
  }

  return {
    sourceKey: "federal_register",
    dryRun,
    status: "completed",
    fetchedCount,
    unchangedSkipped,
    insertedCount,
    updatedCount,
    needsReviewCount: 0,
    quarantinedCount: errors.length,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
