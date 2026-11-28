import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { sanitizeHtmlToText } from "@/lib/validation/sanitize-html";
import { PolicyChangeAlertModel } from "@/models/PolicyChangeAlert";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "federal_register_cat11";

const QUERIES: Array<{ agencySlug: string; term: string }> = [
  { agencySlug: "corporation-for-national-and-community-service", term: "AmeriCorps" },
  { agencySlug: "national-endowment-for-the-arts", term: "grants" },
  { agencySlug: "national-endowment-for-the-humanities", term: "grants" },
  { agencySlug: "institute-of-museum-and-library-services", term: "museums" },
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

export async function syncFederalRegisterCat11(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let fetchedCount = 0;
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];
  const seenDocs = new Set<string>();

  for (const { agencySlug, term } of QUERIES) {
    const url =
      `https://www.federalregister.gov/api/v1/documents.json?per_page=15` +
      `&conditions[agencies][]=${encodeURIComponent(agencySlug)}` +
      `&conditions[term]=${encodeURIComponent(term)}`;

    const res = await fetchJsonWithRetry<FederalRegisterResponse>(url, {
      delayAfterMs: 250,
    });

    for (const doc of res.results ?? []) {
      const docNum = doc.document_number?.trim();
      const title = sanitizeHtmlToText(doc.title ?? "");
      const pubDate = doc.publication_date ? new Date(doc.publication_date) : null;
      const htmlUrl = doc.html_url?.trim();

      if (docNum && seenDocs.has(docNum)) continue;
      if (docNum) seenDocs.add(docNum);
      fetchedCount += 1;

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

      const existing = await PolicyChangeAlertModel.findOne(
        { documentNumber: docNum },
        { _id: 1, primaryCategory: 1 }
      ).lean();

      if (existing && existing.primaryCategory !== "11") {
        unchangedSkipped += 1;
        continue;
      }

      const stage = await checkAndStageRawPayload({
        sourceKey: SOURCE_KEY,
        externalId: docNum,
        payload: { ...doc, agencySlug, term },
        mapperVersion: MAPPER_VERSION,
        dryRun,
      });

      if (!stage.shouldProcess) {
        unchangedSkipped += 1;
        continue;
      }

      if (!dryRun) {
        await PolicyChangeAlertModel.updateOne(
          { documentNumber: docNum },
          {
            $set: {
              documentNumber: docNum,
              sourceKey: SOURCE_KEY,
              primaryCategory: "11",
              agencySlug,
              title,
              abstractText: doc.abstract ? sanitizeHtmlToText(doc.abstract) : null,
              publicationDate: pubDate,
              htmlUrl,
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
    status: errors.length > 0 && insertedCount + updatedCount === 0 ? "failed" : "completed",
    fetchedCount,
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors: errors.slice(0, 20),
    durationMs: Date.now() - startedAt,
  };
}
