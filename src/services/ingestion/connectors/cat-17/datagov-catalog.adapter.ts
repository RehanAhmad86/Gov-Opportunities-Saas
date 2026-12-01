import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { scrubJunkString } from "@/lib/validation/sanitize-html";
import { SourceRegistryModel } from "@/models/SourceRegistry";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "datagov_v4_cat17";

const QUERIES = [
  "Disaster Declarations Summaries FEMA",
  "CPSC Product Recalls",
  "Public Libraries Survey IMLS",
];

interface DataGovRes {
  results?: Array<{
    identifier?: string;
    slug?: string;
    title?: string;
    publisher?: { name?: string };
    dcat?: {
      distribution?: Array<{
        downloadURL?: string;
        accessURL?: string;
      }>;
    };
  }>;
}

export async function syncDataGovCatalogCat17(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  const apiKey = process.env.DATA_GOV_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("DATA_GOV_API_KEY missing in environment");
  }

  let fetchedCount = 0;
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];
  const seenIds = new Set<string>();

  for (const q of QUERIES) {
    const url = `https://api.gsa.gov/technology/datagov/v4/search?q=${encodeURIComponent(
      q
    )}&per_page=4`;
    const res = await fetchJsonWithRetry<DataGovRes>(url, {
      headers: { "X-Api-Key": apiKey },
      timeoutMs: 12000,
      delayAfterMs: 250,
    });

    for (const item of res.results ?? []) {
      const id = scrubJunkString(item.identifier) ?? scrubJunkString(item.slug);
      const title = scrubJunkString(item.title);
      if (!id || !title || seenIds.has(id)) continue;
      seenIds.add(id);
      fetchedCount += 1;

      const dist = (item.dcat?.distribution ?? []).find(
        (d) => d.downloadURL?.startsWith("http") || d.accessURL?.startsWith("http")
      );
      const datasetUrl =
        dist?.downloadURL ??
        dist?.accessURL ??
        `https://catalog.data.gov/dataset/${item.slug ?? id}`;

      const registryKey = `datagov_cat17:${id}`;
      const stage = await checkAndStageRawPayload({
        sourceKey: SOURCE_KEY,
        externalId: id,
        payload: { id, title, datasetUrl },
        mapperVersion: MAPPER_VERSION,
        dryRun,
      });

      if (!stage.shouldProcess) {
        unchangedSkipped += 1;
        continue;
      }

      const existing = await SourceRegistryModel.findOne(
        { sourceKey: registryKey },
        { _id: 1 }
      ).lean();

      if (!dryRun) {
        await SourceRegistryModel.updateOne(
          { sourceKey: registryKey },
          {
            $set: {
              sourceKey: registryKey,
              sourceName: title,
              department: scrubJunkString(item.publisher?.name) ?? "Data.gov / FEMA / CPSC / IMLS",
              categoriesCovered: ["17"],
              sourceType: "api",
              endpointOrUrl: datasetUrl,
              authRequirement: "none",
              cost: "$0 (Public Dataset)",
              scrapingAllowed: true,
              updateFrequency: "Monthly",
              geographicCoverage: "United States",
              dataQualityStatus: "verified",
              lastSuccessfulSyncAt: new Date(),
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
