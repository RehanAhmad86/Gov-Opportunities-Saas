import { US_STATES_AND_DC } from "@/config/geography/us-states";
import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { sanitizeHtmlToText, toSlug } from "@/lib/validation/sanitize-html";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertServiceProvider } from "@/services/ingestion/lib/upsert-provider";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "cat11_providers";

const VALID_STATE_CODES = new Set(US_STATES_AND_DC.map((s) => s.code));

interface ProPublicaSearchOrg {
  ein?: number;
  name?: string;
  city?: string;
  state?: string;
  ntee_code?: string;
  subseccd?: number;
}

interface ProPublicaSearchRes {
  organizations?: ProPublicaSearchOrg[];
}

export async function syncCat11Providers(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let fetchedCount = 0;
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const queries: Array<{ q: string; providerType: string; sc: "nonprofit_community" | "private_foundation" }> = [
    { q: "community foundation", providerType: "community_foundation_funder", sc: "nonprofit_community" },
    { q: "arts foundation", providerType: "private_foundation_grantmaker", sc: "private_foundation" },
    { q: "health foundation", providerType: "private_foundation_grantmaker", sc: "private_foundation" },
    { q: "education foundation", providerType: "private_foundation_grantmaker", sc: "private_foundation" },
    { q: "family foundation", providerType: "private_foundation_grantmaker", sc: "private_foundation" },
  ];

  const seenEins = new Set<string>();
  const rows: Array<{
    ein: string;
    name: string;
    city: string;
    state: string;
    ntee: string;
    providerType: string;
    sourceClassification: "nonprofit_community" | "private_foundation";
  }> = [];

  for (const item of queries) {
    const url = `https://projects.propublica.org/nonprofits/api/v2/search.json?q=${encodeURIComponent(
      item.q
    )}&ntee%5Bid%5D=8`;
    const res = await fetchJsonWithRetry<ProPublicaSearchRes>(url, {
      timeoutMs: 15000,
      retries: 2,
      delayAfterMs: 250,
    });

    for (const org of res.organizations ?? []) {
      const einNum = org.ein ? String(org.ein).padStart(9, "0") : "";
      const name = sanitizeHtmlToText(org.name ?? "")?.trim() ?? "";
      const city = sanitizeHtmlToText(org.city ?? "")?.trim() ?? "";
      const state = (org.state ?? "").trim().toUpperCase();

      if (
        !einNum ||
        seenEins.has(einNum) ||
        name.length < 3 ||
        !city ||
        !VALID_STATE_CODES.has(state)
      ) {
        continue;
      }

      seenEins.add(einNum);
      const isCommunity =
        item.providerType === "community_foundation_funder" ||
        /community foundation/i.test(name);
      rows.push({
        ein: einNum,
        name: name.slice(0, 190),
        city: city.slice(0, 80),
        state,
        ntee: org.ntee_code ?? "T20",
        providerType: isCommunity
          ? "community_foundation_funder"
          : "private_foundation_grantmaker",
        sourceClassification: isCommunity
          ? "nonprofit_community"
          : "private_foundation",
      });
    }
  }

  fetchedCount = rows.length;

  for (const p of rows) {
    const externalId = `pp990-${p.ein}`;
    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId,
      payload: p,
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const formattedEin = `${p.ein.slice(0, 2)}-${p.ein.slice(2)}`;
    const resUpsert = await upsertServiceProvider(
      {
        canonicalKey: `cat11:provider:pp990:${toSlug(p.state)}:${p.ein}`,
        sourceKey: SOURCE_KEY,
        externalId,
        parentCanonicalKeys: ["cat11:foundation:ford-foundation-direct"],
        primaryCategory: "11",
        name: p.name,
        providerType: p.providerType,
        sourceClassification: p.sourceClassification,
        status: "open",
        geography: {
          state: p.state,
          city: p.city,
        },
        notes: `IRS 990 Filer EIN ${formattedEin} · NTEE ${p.ntee} · Verified via ProPublica Nonprofit Explorer ($0 public IRS 990 disclosure)`,
        officialUrl: `https://projects.propublica.org/nonprofits/organizations/${p.ein}`,
        lastVerifiedAt: new Date(),
      },
      dryRun
    );

    if (resUpsert.action === "quarantined") errors.push(...resUpsert.errors);
    else if (resUpsert.action === "inserted") insertedCount += 1;
    else updatedCount += 1;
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
