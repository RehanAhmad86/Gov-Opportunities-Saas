import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { sanitizeHtmlToText } from "@/lib/validation/sanitize-html";
import { PolicyChangeAlertModel } from "@/models/PolicyChangeAlert";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "federal_register_cat03";

const AGENCIES = [
  "centers-for-medicare-medicaid-services",
  "health-resources-and-services-administration",
  "substance-abuse-and-mental-health-services-administration",
];

interface FederalRegisterDoc {
  document_number?: string;
  title?: string;
  publication_date?: string;
  abstract?: string | null;
  html_url?: string;
}

interface FederalRegisterResponse {
  results?: FederalRegisterDoc[];
}

export async function syncFederalRegisterCat03(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let fetchedCount = 0;
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  for (const agencySlug of AGENCIES) {
    const url =
      `https://www.federalregister.gov/api/v1/documents.json?per_page=15` +
      `&conditions[agencies][]=${encodeURIComponent(agencySlug)}`;

    const res = await fetchJsonWithRetry<FederalRegisterResponse>(url, {
      delayAfterMs: 250,
    });

    const docs = res.results ?? [];
    fetchedCount += docs.length;

    for (const doc of docs) {
      const docNum = doc.document_number?.trim();
      const title = sanitizeHtmlToText(doc.title ?? "");
      const pubDate = doc.publication_date ? new Date(doc.publication_date) : null;
      const htmlUrl = doc.html_url?.trim();

      if (
        !docNum ||
        !title ||
        !pubDate ||
        Number.isNaN(pubDate.getTime()) ||
        !htmlUrl ||
        !htmlUrl.startsWith("https://")
      ) {
        errors.push({
          externalId: docNum || "unknown",
          fieldPath: SOURCE_KEY,
          reason: "Missing document_number, title, publication_date, or html_url",
        });
        continue;
      }

      const stage = await checkAndStageRawPayload({
        sourceKey: SOURCE_KEY,
        externalId: docNum,
        payload: { ...doc, agencySlug },
        mapperVersion: MAPPER_VERSION,
        dryRun,
      });

      if (!stage.shouldProcess) {
        unchangedSkipped += 1;
        continue;
      }

      const existing = await PolicyChangeAlertModel.findOne(
        { documentNumber: docNum },
        { _id: 1 }
      ).lean();

      const abstractText = doc.abstract ? sanitizeHtmlToText(doc.abstract) : undefined;

      if (!dryRun) {
        await PolicyChangeAlertModel.updateOne(
          { documentNumber: docNum },
          {
            $set: {
              documentNumber: docNum,
              agencySlug,
              primaryCategory: "03",
              title,
              publicationDate: pubDate,
              ...(abstractText ? { abstractText } : {}),
              htmlUrl,
              sourceKey: SOURCE_KEY,
              lastVerifiedAt: new Date(),
            },
          },
          { upsert: true }
        );
      }

      if (existing) updatedCount += 1;
      else insertedCount += 1;
    }
  }

  return {
    sourceKey: SOURCE_KEY,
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
