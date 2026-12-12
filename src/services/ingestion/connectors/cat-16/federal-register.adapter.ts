import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { sanitizeHtmlToText } from "@/lib/validation/sanitize-html";
import { PolicyChangeAlertModel } from "@/models/PolicyChangeAlert";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "federal_register_cat16";

const AGENCY_QUERIES: Array<{ agencySlug: string; term: string }> = [
  { agencySlug: "veterans-affairs-department", term: "disability compensation" },
  { agencySlug: "veterans-affairs-department", term: "adapted housing" },
  { agencySlug: "veterans-affairs-department", term: "GI Bill" },
  { agencySlug: "veterans-affairs-department", term: "caregiver" },
  { agencySlug: "social-security-administration", term: "substantial gainful activity" },
];

interface FederalRegisterDoc {
  document_number?: string;
  title?: string;
  abstract?: string | null;
  publication_date?: string;
  html_url?: string;
}

interface FederalRegisterResponse {
  results?: FederalRegisterDoc[];
}

export async function syncFederalRegisterCat16(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let fetchedCount = 0;
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];
  const seenDocs = new Set<string>();

  for (const { agencySlug, term } of AGENCY_QUERIES) {
    const url =
      `https://www.federalregister.gov/api/v1/documents.json` +
      `?conditions[agencies][]=${encodeURIComponent(agencySlug)}` +
      `&conditions[term]=${encodeURIComponent(term)}` +
      `&per_page=10&order=newest`;

    const res = await fetchJsonWithRetry<FederalRegisterResponse>(url, {
      timeoutMs: 15000,
      delayAfterMs: 250,
    });

    for (const doc of res.results ?? []) {
      const docNum = doc.document_number?.trim();
      const title = sanitizeHtmlToText(doc.title)?.trim();
      const htmlUrl = doc.html_url?.trim();
      const pubDate = doc.publication_date ? new Date(doc.publication_date) : null;

      if (!docNum || seenDocs.has(docNum)) continue;
      seenDocs.add(docNum);
      fetchedCount += 1;

      if (!title || !htmlUrl || !pubDate || Number.isNaN(pubDate.getTime())) {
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

      if (existing && existing.primaryCategory !== "16") {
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
              primaryCategory: "16",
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

      if (existing) {
        updatedCount += 1;
      } else {
        insertedCount += 1;
      }
    }
  }

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status: errors.length > 0 && insertedCount + updatedCount === 0 && unchangedSkipped === 0 ? "failed" : "completed",
    fetchedCount,
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
