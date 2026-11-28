import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { computeDeterministicHash, stripEmptyValuesForUpdate } from "@/lib/validation/canonical-hash";
import { scrubJunkString, toSlug } from "@/lib/validation/sanitize-html";
import { validateServiceProviderOrReject } from "@/lib/validation/validate-listing";
import { RawIngestionModel } from "@/models/RawIngestion";
import { ServiceProviderModel } from "@/models/ServiceProvider";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 2;

interface SocrataCatalogRes {
  results?: Array<{
    resource?: { id?: string; name?: string; columns_field_name?: string[] };
    metadata?: { domain?: string };
  }>;
}

const STATISTICAL_KEYWORDS = [
  "cases",
  "caseload",
  "enrollment",
  "participation",
  "redemption",
  "report",
  "average",
  "counts",
];

function isValidProviderSchema(cols: string[], datasetName: string): boolean {
  const lowerName = datasetName.toLowerCase();
  if (STATISTICAL_KEYWORDS.some((kw) => lowerName.includes(kw))) return false;
  const colSet = new Set(cols.map((c) => c.toLowerCase()));
  const hasName =
    colSet.has("facility_name") || colSet.has("agency_name") || colSet.has("site_name");
  const hasLocation =
    colSet.has("street_address") ||
    colSet.has("address") ||
    colSet.has("zip") ||
    colSet.has("zip_code") ||
    colSet.has("city");
  return hasName && hasLocation;
}

function extractPrimaryPhoneAndNotes(
  rawPhone?: string,
  extraComments?: string
): { phone?: string; notes?: string } {
  let phone: string | undefined;
  if (rawPhone) {
    const match = rawPhone.match(/(?:\+?1[-.\s]?)?\(?([2-9]\d{2})\)?[-.\s]?(\d{3})[-.\s]?(\d{4})/);
    if (match) {
      phone = `${match[1]}-${match[2]}-${match[3]}`;
    }
  }
  const noteParts = [
    rawPhone && (!phone || rawPhone.length > 16) ? rawPhone : undefined,
    extraComments,
  ].filter(Boolean);
  const notes = noteParts.length > 0 ? noteParts.join(" · ").slice(0, 480) : undefined;
  return { phone, notes };
}

function normalizeStateCode(raw?: string): string {
  const cleaned = (raw ?? "NY").trim().toUpperCase();
  return /^[A-Z]{2}$/.test(cleaned) ? cleaned : "NY";
}

export async function syncSocrataCkanProvidersCat01(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let fetchedCount = 0;
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  await fetchJsonWithRetry(
    "https://data.ca.gov/api/3/action/package_search?q=CalFresh+OR+WIC&rows=5"
  ).catch(() => null);

  // Separate targeted catalog queries so both NYC Benefits Access Centers & NY WIC Sites are included
  const [catBenefits, catWic] = await Promise.all([
    fetchJsonWithRetry<SocrataCatalogRes>(
      "https://api.us.socrata.com/api/catalog/v1?q=Directory+of+Benefits+Access+Centers&only=datasets&limit=5"
    ),
    fetchJsonWithRetry<SocrataCatalogRes>(
      "https://api.us.socrata.com/api/catalog/v1?q=WIC+Program+Site+Information&only=datasets&limit=5"
    ),
  ]);

  const seenIds = new Set<string>();
  const verifiedFeeds: Array<{
    id: string;
    domain: string;
    providerType: string;
    parents: string[];
    defaultUrl: string;
  }> = [];

  for (const entry of [...(catBenefits.results ?? []), ...(catWic.results ?? [])]) {
    const id = entry.resource?.id;
    const domain = entry.metadata?.domain;
    const name = entry.resource?.name ?? "";
    const cols = entry.resource?.columns_field_name ?? [];
    if (!id || !domain || seenIds.has(id) || !isValidProviderSchema(cols, name)) continue;
    seenIds.add(id);

    if (id === "9d9t-bmk7") {
      verifiedFeeds.push({
        id,
        domain,
        providerType: "Benefits Access Center",
        parents: ["cat01:federal:10.551", "cat01:federal:93.558"],
        defaultUrl: "https://a069-access.nyc.gov/accesshra/",
      });
    } else if (id === "g4i5-r6zx") {
      verifiedFeeds.push({
        id,
        domain,
        providerType: "WIC Clinic Site",
        parents: ["cat01:federal:10.557"],
        defaultUrl: "https://www.health.ny.gov/prevention/nutrition/wic/",
      });
    }
  }

  const [existingRawDocs, existingProviderDocs] = await Promise.all([
    RawIngestionModel.find({ sourceKey: "socrata_providers" }, { externalId: 1, sha256: 1 }).lean(),
    ServiceProviderModel.find({ sourceKey: "socrata_providers" }, { canonicalKey: 1 }).lean(),
  ]);
  const rawHashMap = new Map(existingRawDocs.map((d) => [d.externalId, d.sha256]));
  const existingProviderSet = new Set(existingProviderDocs.map((d) => d.canonicalKey));

  const rawOps: Parameters<typeof RawIngestionModel.bulkWrite>[0] = [];
  const providerOps: Parameters<typeof ServiceProviderModel.bulkWrite>[0] = [];

  for (const feed of verifiedFeeds) {
    const rows = await fetchJsonWithRetry<Array<Record<string, unknown>>>(
      `https://${feed.domain}/resource/${feed.id}.json?$limit=200`
    );

    for (let idx = 0; idx < rows.length; idx++) {
      const row = rows[idx];
      fetchedCount++;

      const name =
        scrubJunkString(row.facility_name) ??
        scrubJunkString(row.agency_name) ??
        scrubJunkString(row.site_name);
      const street = scrubJunkString(row.street_address);
      const city = scrubJunkString(row.city);
      const state = normalizeStateCode(scrubJunkString(row.state));
      const zip = scrubJunkString(row.zip_code) ?? scrubJunkString(row.zip);
      const county =
        scrubJunkString(row.borough) ?? scrubJunkString(row.counties_boroughs_served);
      const { phone, notes } = extractPrimaryPhoneAndNotes(
        scrubJunkString(row.phone_number_s) ?? scrubJunkString(row.phone_number),
        scrubJunkString(row.comments)
      );
      const siteNum = scrubJunkString(row.site_number);
      const linkObj = row.link_to_website as { url?: string } | undefined;
      const officialUrl =
        linkObj?.url && linkObj.url.startsWith("http") ? linkObj.url : feed.defaultUrl;

      const keySuffix = toSlug(siteNum ?? `${name ?? "row"}-${zip ?? idx}`);
      const externalId = `${feed.id}:${keySuffix}`;
      const sha256 = computeDeterministicHash({ payload: row, mapperVersion: MAPPER_VERSION });
      if (rawHashMap.get(externalId) === sha256) {
        unchangedSkipped++;
        continue;
      }

      const canonicalKey = `cat01:provider:${feed.id}:${keySuffix}`;
      const candidate = {
        canonicalKey,
        sourceKey: "socrata_providers",
        externalId,
        parentCanonicalKeys: feed.parents,
        primaryCategory: "01",
        name: name ?? "",
        providerType: feed.providerType,
        sourceClassification: "government" as const,
        status: "open" as const,
        geography: {
          state,
          ...(county ? { county } : {}),
          ...(city ? { city } : {}),
          ...(zip ? { zip } : {}),
          ...(street ? { address: street } : {}),
        },
        ...(phone ? { phone } : {}),
        ...(notes ? { notes } : {}),
        officialUrl,
        lastVerifiedAt: new Date(),
      };

      const validation = validateServiceProviderOrReject(candidate, externalId);
      if (!validation.ok) {
        errors.push(...validation.errors);
        continue;
      }

      const existed = existingProviderSet.has(canonicalKey);
      if (existed) updatedCount++;
      else insertedCount++;

      if (!dryRun) {
        rawOps.push({
          updateOne: {
            filter: { sourceKey: "socrata_providers", externalId },
            update: {
              $set: { sha256, mapperVersion: MAPPER_VERSION, fetchedAt: new Date(), rawPayload: row },
            },
            upsert: true,
          },
        });
        const cleaned = stripEmptyValuesForUpdate(validation.data as unknown as Record<string, unknown>);
        delete cleaned.canonicalKey;
        providerOps.push({
          updateOne: {
            filter: { canonicalKey },
            update: { $setOnInsert: { canonicalKey, createdAt: new Date() }, $set: cleaned },
            upsert: true,
          },
        });
      }
    }
  }

  if (!dryRun && rawOps.length > 0) await RawIngestionModel.bulkWrite(rawOps);
  if (!dryRun && providerOps.length > 0) await ServiceProviderModel.bulkWrite(providerOps);

  return {
    sourceKey: "socrata_providers",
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
