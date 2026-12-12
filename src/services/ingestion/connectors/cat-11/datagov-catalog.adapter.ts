import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { scrubJunkString } from "@/lib/validation/sanitize-html";
import { SourceRegistryModel } from "@/models/SourceRegistry";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "datagov_v4_cat11";

const QUERIES = [
  "Nonprofit Security Grant Program",
  "Community Development Block Grant",
  "Institute of Museum and Library Services",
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
        format?: string;
      }>;
    };
  }>;
}

export async function syncDataGovCatalogCat11(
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

      const registryKey = `datagov_cat11:${id}`;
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
              sourceName: title,
              department:
                item.publisher?.name?.trim() || "FEMA / HUD / IMLS / Data.gov",
              categoriesCovered: ["11"],
              sourceType: "api",
              endpointOrUrl: datasetUrl,
              authRequirement: "none",
              updateFrequency: "Monthly",
              status: "active",
              lastSyncedAt: new Date(),
              notes: "Discovered via GSA Data.gov v4 API (Category 11 Nonprofit & NGO Funding)",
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
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
