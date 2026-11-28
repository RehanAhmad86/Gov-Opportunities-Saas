import { ACTIVE_2026_STATE_CTCS, STATE_CODE_BY_NAME } from "@/config/categories/cat01-state-ctc";
import { decodeHtmlEntities, toSlug } from "@/lib/validation/sanitize-html";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import { checkUrlReachable } from "@/services/ingestion/lib/upsert-provider";
import type { CanonicalListingInput, QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 1;

async function fetchHtml(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: { "User-Agent": "FindGovAid-Ingestion/1.0 (+https://findgovaid.com)" },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  return res.text();
}

function extractUsaGovStateSocial(): Promise<Array<{ state: string; stateName: string; url: string }>> {
  return fetchHtml("https://www.usa.gov/state-social-services").then((html) => {
    const start = html.indexOf("<main");
    const slice = start >= 0 ? html.slice(start) : html;
    const out: Array<{ state: string; stateName: string; url: string }> = [];
    const seen = new Set<string>();

    for (const m of slice.matchAll(/<a[^>]+href="(https?:\/\/[^"]+)"[^>]*>([^<]+)<\/a>/gi)) {
      const label = decodeHtmlEntities(m[2]).trim();
      const url = m[1].trim();
      const match = label.match(/^(.+?)\s*\(([A-Z]{2})\)$/);
      if (!match) continue;
      const stateName = match[1].trim();
      const state = match[2].trim();
      if (!Object.values(STATE_CODE_BY_NAME).includes(state) || seen.has(state)) continue;
      seen.add(state);
      out.push({ state, stateName, url });
    }
    return out;
  });
}

function extractIrsStateEitcs(): Promise<
  Array<{ state: string; label: string; isCity: boolean; url: string }>
> {
  const irsUrl =
    "https://www.irs.gov/credits-deductions/individuals/earned-income-tax-credit/states-and-local-governments-with-earned-income-tax-credit";
  return fetchHtml(irsUrl).then((html) => {
    const start = html.indexOf('id="main-content"');
    const slice = start >= 0 ? html.slice(start) : html;
    const out: Array<{ state: string; label: string; isCity: boolean; url: string }> = [];
    const seen = new Set<string>();

    for (const m of slice.matchAll(/<a[^>]+href="(https?:\/\/[^"]+)"[^>]*>([^<]+)<\/a>/gi)) {
      const label = decodeHtmlEntities(m[2]).trim();
      const rawUrl = m[1].trim();
      if (label === "New York City" && !seen.has("NYC")) {
        seen.add("NYC");
        out.push({ state: "NY", label: "New York City", isCity: true, url: rawUrl });
        continue;
      }
      const code = STATE_CODE_BY_NAME[label];
      if (!code || seen.has(code)) continue;
      seen.add(code);
      out.push({ state: code, label, isCity: false, url: rawUrl });
    }
    return out;
  });
}

export async function syncStateDirectoriesCat01(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let fetchedCount = 0;
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  let needsReviewCount = 0;
  const errors: QuarantineError[] = [];

  const [socialStates, irsEitcs] = await Promise.all([
    extractUsaGovStateSocial(),
    extractIrsStateEitcs(),
  ]);

  const candidates: CanonicalListingInput[] = [];

  for (const s of socialStates) {
    candidates.push({
      canonicalKey: `cat01:state:${s.state}:social-services`,
      slug: toSlug(`${s.state.toLowerCase()}-state-social-services-snap-tanf`),
      sourceKey: "state_dir_seed",
      externalId: `${s.state}:social-services`,
      fieldOwnership: "curated",
      primaryCategory: "01",
      crossListedCategories: ["04"],
      subsection: "cash_assistance",
      tags: ["SNAP", "TANF", "State Social Services", s.state],
      entityType: "programme",
      sourceClassification: "government",
      title: `${s.stateName} Social Services Portal (SNAP, TANF & Crisis Aid)`,
      summary: `Official ${s.stateName} portal for SNAP food benefits, TANF cash assistance, and emergency household relief.`,
      department: `${s.stateName} Department of Human / Social Services`,
      geography: { country: "US", scope: "state", states: [s.state], level: "state" },
      audienceTypes: ["individual", "family", "senior"],
      assistanceType: "cash",
      dates: { isOngoing: true },
      status: "ongoing",
      officialApplicationUrl: s.url,
      officialSourceUrl: "https://www.usa.gov/state-social-services",
      keyFacts: [
        { label: "State", value: `${s.stateName} (${s.state})`, tone: "highlight" },
        { label: "Coverage", value: "SNAP · TANF · General Aid" },
      ],
      categorySpecificData: { subsection: "cash_assistance", incomeRuleBasis: "state_need_standard" },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    });
  }

  for (const e of irsEitcs) {
    const keyPart = e.isCity ? "NYC:eitc" : `${e.state}:eitc`;
    candidates.push({
      canonicalKey: e.isCity ? "cat01:city:NYC:eitc" : `cat01:state:${e.state}:eitc`,
      slug: toSlug(`${e.label}-earned-income-tax-credit`),
      sourceKey: "state_dir_seed",
      externalId: keyPart,
      fieldOwnership: "curated",
      primaryCategory: "01",
      crossListedCategories: ["04"],
      subsection: "tax_credits",
      tags: ["EITC", "State Tax Credit", e.state],
      entityType: "programme",
      sourceClassification: "government",
      title: `${e.label} Earned Income Tax Credit (EITC)`,
      summary: `Official ${e.label} EITC / working-families tax credit guidance and filing portal.`,
      department: `${e.label} Department of Revenue / Finance`,
      geography: {
        country: "US",
        scope: e.isCity ? "city" : "state",
        states: [e.state],
        ...(e.isCity ? { cities: ["New York City"] } : {}),
        level: e.isCity ? "city" : "state",
      },
      audienceTypes: ["individual", "family"],
      assistanceType: "tax_credit",
      dates: { isOngoing: true },
      status: "ongoing",
      officialApplicationUrl: e.url,
      officialSourceUrl:
        "https://www.irs.gov/credits-deductions/individuals/earned-income-tax-credit/states-and-local-governments-with-earned-income-tax-credit",
      keyFacts: [{ label: "Jurisdiction", value: e.label, tone: "highlight" }],
      categorySpecificData: { subsection: "tax_credits", incomeRuleBasis: "agi_and_earned_income" },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    });
  }

  for (const ctc of ACTIVE_2026_STATE_CTCS) {
    candidates.push({
      canonicalKey: `cat01:state:${ctc.state}:ctc`,
      slug: toSlug(`${ctc.state.toLowerCase()}-${ctc.creditName}`),
      sourceKey: "state_dir_seed",
      externalId: `${ctc.state}:ctc`,
      fieldOwnership: "curated",
      primaryCategory: "01",
      crossListedCategories: ["04"],
      subsection: "tax_credits",
      tags: ["State Child Tax Credit", ctc.refundable ? "Refundable" : "Nonrefundable", ctc.state],
      entityType: "programme",
      sourceClassification: "government",
      title: ctc.creditName,
      summary: `${ctc.refundable ? "Refundable" : "Nonrefundable"} 2026 child tax credit for qualifying ${ctc.stateName} families.`,
      department: `${ctc.stateName} Revenue / Tax Agency`,
      geography: { country: "US", scope: "state", states: [ctc.state], level: "state" },
      audienceTypes: ["family"],
      assistanceType: "tax_credit",
      benefitAmount: {
        displayText: ctc.refundable ? "Refundable State Credit" : "Nonrefundable State Credit",
        kind: "variable",
      },
      dates: { isOngoing: true },
      status: "ongoing",
      officialApplicationUrl: ctc.url,
      officialSourceUrl: ctc.url,
      keyFacts: [
        { label: "Tax Year", value: "2026 Active", tone: "highlight" },
        { label: "Refundable", value: ctc.refundable ? "Yes" : "No" },
      ],
      categorySpecificData: {
        subsection: "tax_credits",
        taxCreditDetails: { taxYear: 2026, isRefundable: ctc.refundable },
      },
      mapperVersion: MAPPER_VERSION,
      lastVerifiedAt: new Date(),
    });
  }

  fetchedCount = candidates.length;

  // Concurrent batched URL reachability check (quarantines dead 404/410; allows WAF 403/202)
  const uniqueUrls = Array.from(
    new Set(candidates.map((c) => c.officialApplicationUrl!))
  );
  const urlResults = new Map<string, Awaited<ReturnType<typeof checkUrlReachable>>>();
  for (let i = 0; i < uniqueUrls.length; i += 25) {
    const chunk = uniqueUrls.slice(i, i + 25);
    const checks = await Promise.all(
      chunk.map((u) => checkUrlReachable(u, 4500))
    );
    checks.forEach((r) => urlResults.set(r.url, r));
  }

  for (const candidate of candidates) {
    const urlCheck = urlResults.get(candidate.officialApplicationUrl!);
    if (urlCheck?.outcome === "dead_404") {
      errors.push({
        externalId: candidate.externalId,
        fieldPath: "officialApplicationUrl",
        reason: `Dead URL (${urlCheck.httpStatus}): ${candidate.officialApplicationUrl}`,
      });
      continue;
    }

    const stage = await checkAndStageRawPayload({
      sourceKey: "state_dir_seed",
      externalId: candidate.externalId,
      payload: candidate,
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });
    if (!stage.shouldProcess) {
      unchangedSkipped++;
      continue;
    }

    const res = await upsertCanonicalOpportunity(candidate, dryRun);
    if (res.action === "inserted") insertedCount++;
    else if (res.action === "updated") updatedCount++;
    else errors.push(...res.errors);
    if (res.needsReview) needsReviewCount++;
  }

  return {
    sourceKey: "state_dir_seed",
    dryRun,
    status: "completed",
    fetchedCount,
    unchangedSkipped,
    insertedCount,
    updatedCount,
    needsReviewCount,
    quarantinedCount: errors.length,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
