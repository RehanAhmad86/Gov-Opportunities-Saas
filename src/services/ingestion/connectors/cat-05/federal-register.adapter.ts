import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { sanitizeHtmlToText } from "@/lib/validation/sanitize-html";
import { PolicyChangeAlertModel } from "@/models/PolicyChangeAlert";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "federal_register_cat05";

const QUERIES: Array<{ agencySlug: string; term: string }> = [
  { agencySlug: "energy-department", term: "weatherization" },
  { agencySlug: "energy-department", term: "rebate" },
  { agencySlug: "federal-communications-commission", term: "lifeline" },
  { agencySlug: "environmental-protection-agency", term: "solar" },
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

export async function syncFederalRegisterCat05(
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

    const docs = res.results ?? [];

    for (const doc of docs) {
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

      // Never overwrite alerts owned by Categories 01-04
      if (existing && existing.primaryCategory !== "05") {
        unchangedSkipped += 1;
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

      const abstractText = doc.abstract ? sanitizeHtmlToText(doc.abstract) : undefined;

      if (!dryRun) {
        await PolicyChangeAlertModel.updateOne(
          { documentNumber: docNum },
          {
            $set: {
              sourceKey: SOURCE_KEY,
              primaryCategory: "05",
              agencySlug,
              title,
              publicationDate: pubDate,
              ...(abstractText ? { abstractText } : {}),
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
