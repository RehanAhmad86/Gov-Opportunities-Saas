import { US_STATES_AND_DC } from "@/config/geography/us-states";
import { connectToDatabase } from "@/lib/db/mongodb";
import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import {
  buildShortSummary,
  sanitizeHtmlToText,
  scrubJunkString,
  toSlug,
} from "@/lib/validation/sanitize-html";
import { ServiceProviderModel } from "@/models/ServiceProvider";
import {
  acquireSourceLock,
  finalizeSourceRun,
} from "@/services/ingestion/lib/ingestion-lock";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import { upsertServiceProvider } from "@/services/ingestion/lib/upsert-provider";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 2;
const SOURCE_KEY = "cat11_providers";
const ADMIN_FOUNDATIONS_SOURCE_KEY = "propublica_foundations_50states";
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

interface ProPublicaOrgDetailRes {
  organization?: {
    ein?: number;
    name?: string;
    address?: string | null;
    zipcode?: string | null;
    ntee_code?: string | null;
    asset_amount?: number | null;
    income_amount?: number | null;
  };
  filings_with_data?: Array<{
    tax_prd?: number;
    formtype?: number;
    totassetsend?: number | null;
    totfuncexpns?: number | null;
    totrevenue?: number | null;
    distribamt?: number | null;
  }>;
}

interface CandidateFoundation {
  ein: string;
  formattedEin: string;
  name: string;
  city: string;
  state: string;
  ntee: string;
  providerType: "community_foundation_funder" | "private_foundation_grantmaker";
  sourceClassification: "nonprofit_community" | "private_foundation";
  priorityScore: number;
  formLabel?: "IRS 990-PF" | "IRS 990";
  taxYear?: string;
  totalAssetsUsd?: number;
  annualPayoutUsd?: number;
  payoutLabel?: string;
  zip?: string;
  address?: string;
}

export interface ProPublica50StateSyncResult {
  dryRun: boolean;
  skippedAlreadyRunning: boolean;
  statesScanned: number;
  foundationsMatched: number;
  enriched990PfCount: number;
  staleReligiousPruned: number;
  providersInserted: number;
  providersUpdated: number;
  providersUnchanged: number;
  opportunitiesInserted: number;
  opportunitiesUpdated: number;
  quarantinedCount: number;
  stateCoverageCount: number;
  errors: QuarantineError[];
  durationMs: number;
}

function formatCompactUsd(amount: number | undefined): string {
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
    return "";
  }
  if (amount >= 1_000_000_000) {
    return `$${(amount / 1_000_000_000).toFixed(2)}B`;
  }
  if (amount >= 1_000_000) {
    return `$${(amount / 1_000_000).toFixed(1)}M`;
  }
  if (amount >= 1_000) {
    return `$${Math.round(amount / 1_000).toLocaleString("en-US")}K`;
  }
  return `$${Math.round(amount).toLocaleString("en-US")}`;
}

function normalizeZip5(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined;
  const m = raw.trim().match(/^(\d{5})/);
  return m ? m[1] : undefined;
}

function isQualifyingGrantmaker(org: ProPublicaSearchOrg, name: string): boolean {
  const ntee = (org.ntee_code ?? "").trim().toUpperCase();
  const hasGrantmakerKeyword =
    /\b(foundation|endowment|charitable trust|grantmaking|giving fund|philanthropy)\b/i.test(
      name
    );

  if (/\b(wealth management|schwab charitable|fidelity brokerage)\b/i.test(name)) {
    return false;
  }

  if (ntee.startsWith("T")) {
    return hasGrantmakerKeyword || /^T(20|21|22|30|31|50|70|90)/.test(ntee);
  }

  return hasGrantmakerKeyword;
}

function buildCrossListedCategories(name: string): string[] {
  const cats = new Set<string>(["17"]);
  if (/\b(health|medical|hospital|care|wellness|cancer)\b/i.test(name)) {
    cats.add("03");
  }
  if (/\b(education|school|scholarship|college|university|literacy|stem)\b/i.test(name)) {
    cats.add("07");
  }
  if (/\b(housing|homeless|shelter|community development)\b/i.test(name)) {
    cats.add("02");
  }
  if (/\b(environment|conservation|climate|park|wildlife|green)\b/i.test(name)) {
    cats.add("14");
  }
  if (/\b(child|youth|family)\b/i.test(name)) {
    cats.add("04");
  }
  return Array.from(cats);
}

async function runWithConcurrency<T>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<void>
): Promise<void> {
  let cursor = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const idx = cursor;
      cursor += 1;
      await worker(items[idx]);
    }
  });
  await Promise.all(runners);
}

function buildOpportunitySlug(state: string, name: string, ein: string): string {
  const raw = `${toSlug(state)}-${toSlug(name)}-${ein.slice(-4)}`;
  const clean = raw.replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
  if (clean.length <= 115) return clean || `foundation-${ein}`;
  return clean.slice(0, 115).replace(/-+$/g, "");
}

async function runProPublica50StateCore(options?: {
  dryRun?: boolean;
  perStateLimit?: number;
  enrichLimit?: number;
}): Promise<ProPublica50StateSyncResult> {
  const startedAt = Date.now();
  const dryRun = Boolean(options?.dryRun);
  const perStateLimit = Math.min(10, Math.max(2, options?.perStateLimit ?? 5));
  const enrichLimit = Math.min(260, Math.max(20, options?.enrichLimit ?? 102));

  await connectToDatabase();

  const candidatesByEin = new Map<string, CandidateFoundation>();
  const errors: QuarantineError[] = [];
  let statesScanned = 0;

  // Step 1: Discover verified Philanthropy/Grantmaking foundations (NTEE T -> ntee[id]=7, 501(c)(3)) across all 50 states + DC
  await runWithConcurrency(US_STATES_AND_DC, 8, async (st) => {
    try {
      const url = `https://projects.propublica.org/nonprofits/api/v2/search.json?q=&state%5Bid%5D=${encodeURIComponent(
        st.code
      )}&c_code%5Bid%5D=3&ntee%5Bid%5D=7`;

      const res = await fetchJsonWithRetry<ProPublicaSearchRes>(url, {
        timeoutMs: 12000,
        retries: 2,
        delayAfterMs: 40,
      });

      statesScanned += 1;
      const statePicks: CandidateFoundation[] = [];

      for (const org of res.organizations ?? []) {
        const ein = org.ein ? String(org.ein).padStart(9, "0") : "";
        const name = sanitizeHtmlToText(org.name ?? "")?.trim() ?? "";
        const city = sanitizeHtmlToText(org.city ?? "")?.trim() ?? "";
        const state = (org.state ?? "").trim().toUpperCase();

        if (
          !ein ||
          !/^\d{9}$/.test(ein) ||
          name.length < 3 ||
          !city ||
          state !== st.code ||
          !VALID_STATE_CODES.has(state) ||
          !isQualifyingGrantmaker(org, name)
        ) {
          continue;
        }

        const ntee = scrubJunkString(org.ntee_code)?.toUpperCase() || "T20";
        const isCommunity =
          /community foundation/i.test(name) || ntee.startsWith("T31");

        const priorityScore =
          (isCommunity ? 30 : 0) +
          (ntee.startsWith("T20") || ntee.startsWith("T22") ? 20 : 0) +
          (ntee.startsWith("T30") || ntee.startsWith("T31") ? 15 : 0) +
          (/foundation/i.test(name) ? 10 : 0);

        statePicks.push({
          ein,
          formattedEin: `${ein.slice(0, 2)}-${ein.slice(2)}`,
          name: name.slice(0, 190),
          city: city.slice(0, 80),
          state,
          ntee,
          providerType: isCommunity
            ? "community_foundation_funder"
            : "private_foundation_grantmaker",
          sourceClassification: isCommunity
            ? "nonprofit_community"
            : "private_foundation",
          priorityScore,
        });
      }

      statePicks.sort((a, b) => b.priorityScore - a.priorityScore);
      for (const pick of statePicks.slice(0, perStateLimit)) {
        if (!candidatesByEin.has(pick.ein)) {
          candidatesByEin.set(pick.ein, pick);
        }
      }
    } catch (err) {
      errors.push({
        externalId: `state-${st.code}`,
        fieldPath: "propublica_search",
        reason: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // Ensure at least 3 candidates per state get priority for IRS Form 990 / 990-PF financial enrichment
  const byState = new Map<string, CandidateFoundation[]>();
  for (const cand of candidatesByEin.values()) {
    const arr = byState.get(cand.state) ?? [];
    arr.push(cand);
    byState.set(cand.state, arr);
  }

  const enrichQueue: CandidateFoundation[] = [];
  for (let rank = 0; rank < perStateLimit && enrichQueue.length < enrichLimit; rank++) {
    for (const [, list] of byState) {
      if (rank < list.length && enrichQueue.length < enrichLimit) {
        enrichQueue.push(list[rank]);
      }
    }
  }

  let enriched990PfCount = 0;

  // Step 2: Pull Form 990 / 990-PF payout totals (distribamt / totfuncexpns / totassetsend) + street address/ZIP
  await runWithConcurrency(enrichQueue, 8, async (cand) => {
    try {
      const detailUrl = `https://projects.propublica.org/nonprofits/api/v2/organizations/${cand.ein}.json`;
      const detail = await fetchJsonWithRetry<ProPublicaOrgDetailRes>(detailUrl, {
        timeoutMs: 10000,
        retries: 1,
        delayAfterMs: 35,
      });

      const filing = detail.filings_with_data?.[0];
      const orgMeta = detail.organization;

      const rawAddr = sanitizeHtmlToText(orgMeta?.address ?? "")?.trim() ?? "";
      if (rawAddr.length >= 3) {
        cand.address = rawAddr.slice(0, 140);
      }
      const zip5 = normalizeZip5(orgMeta?.zipcode);
      if (zip5) {
        cand.zip = zip5;
      }

      if (filing) {
        const is990Pf = filing.formtype === 2;
        cand.formLabel = is990Pf ? "IRS 990-PF" : "IRS 990";
        if (filing.tax_prd && String(filing.tax_prd).length >= 4) {
          cand.taxYear = String(filing.tax_prd).slice(0, 4);
        }

        const assets =
          typeof filing.totassetsend === "number" && filing.totassetsend > 0
            ? filing.totassetsend
            : typeof orgMeta?.asset_amount === "number" && orgMeta.asset_amount > 0
              ? orgMeta.asset_amount
              : undefined;
        if (assets) {
          cand.totalAssetsUsd = assets;
        }

        if (is990Pf && typeof filing.distribamt === "number" && filing.distribamt > 0) {
          cand.annualPayoutUsd = filing.distribamt;
          cand.payoutLabel = "Annual 990-PF Grants Paid";
        } else if (
          typeof filing.totfuncexpns === "number" &&
          filing.totfuncexpns > 0
        ) {
          cand.annualPayoutUsd = filing.totfuncexpns;
          cand.payoutLabel = is990Pf
            ? "Annual 990-PF Expenses"
            : "Annual Program & Grant Outlays";
        }

        if (cand.totalAssetsUsd || cand.annualPayoutUsd) {
          enriched990PfCount += 1;
        }
      }
    } catch {
      // Non-fatal: retain base ProPublica search record without crashing batch
    }
  });

  // Clean up any legacy religious X-code records inserted before the ntee[id]=7 fix
  let staleReligiousPruned = 0;
  if (!dryRun) {
    const pruneRes = await ServiceProviderModel.deleteMany({
      sourceKey: SOURCE_KEY,
      externalId: /^pp990-/,
      notes: /NTEE X/i,
    });
    staleReligiousPruned = pruneRes.deletedCount ?? 0;
  }

  let providersInserted = 0;
  let providersUpdated = 0;
  let providersUnchanged = 0;

  const allCandidates = Array.from(candidatesByEin.values());

  // Step 3: Upsert all 50-state foundations into ServiceProviderModel (bounded concurrency for fast Atlas RTTs)
  await runWithConcurrency(allCandidates, 10, async (p) => {
    const externalId = `pp990-${p.ein}`;
    const stagePayload = {
      ein: p.ein,
      name: p.name,
      city: p.city,
      state: p.state,
      ntee: p.ntee,
      formLabel: p.formLabel ?? null,
      taxYear: p.taxYear ?? null,
      totalAssetsUsd: p.totalAssetsUsd ?? null,
      annualPayoutUsd: p.annualPayoutUsd ?? null,
      zip: p.zip ?? null,
    };

    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId,
      payload: stagePayload,
      mapperVersion: MAPPER_VERSION,
      dryRun,
      compactPayload: true,
    });

    if (!stage.shouldProcess) {
      providersUnchanged += 1;
      return;
    }

    const assetStr = formatCompactUsd(p.totalAssetsUsd);
    const payoutStr = formatCompactUsd(p.annualPayoutUsd);
    const noteParts = [
      `${p.formLabel ?? "IRS 990"}${p.taxYear ? ` (${p.taxYear})` : ""}`,
      `EIN ${p.formattedEin}`,
      assetStr ? `Assets ${assetStr}` : null,
      payoutStr ? `${p.payoutLabel ?? "Grants/Outlays"} ${payoutStr}` : null,
      `NTEE ${p.ntee}`,
      "Verified via ProPublica Nonprofit Explorer ($0 public IRS disclosure)",
    ].filter(Boolean);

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
          ...(p.zip ? { zip: p.zip } : {}),
          ...(p.address ? { address: p.address } : {}),
        },
        notes: noteParts.join(" · ").slice(0, 490),
        officialUrl: `https://projects.propublica.org/nonprofits/organizations/${p.ein}`,
        lastVerifiedAt: new Date(),
      },
      dryRun
    );

    if (resUpsert.action === "quarantined") {
      errors.push(...resUpsert.errors);
    } else if (resUpsert.action === "inserted") {
      providersInserted += 1;
    } else {
      providersUpdated += 1;
    }
  });

  // Step 4: Promote top verified foundation per state (all 50 states + DC) into OpportunityModel for Global Finder
  let opportunitiesInserted = 0;
  let opportunitiesUpdated = 0;

  const topPerState: CandidateFoundation[] = [];
  for (const [, list] of byState) {
    const sorted = [...list].sort((a, b) => {
      const scoreA = (a.annualPayoutUsd ?? 0) + (a.totalAssetsUsd ?? 0) * 0.05;
      const scoreB = (b.annualPayoutUsd ?? 0) + (b.totalAssetsUsd ?? 0) * 0.05;
      if (scoreB !== scoreA) return scoreB - scoreA;
      return b.priorityScore - a.priorityScore;
    });
    const best = sorted[0];
    if (best) topPerState.push(best);
  }

  await runWithConcurrency(topPerState, 8, async (top) => {
    const assetStr = formatCompactUsd(top.totalAssetsUsd);
    const payoutStr = formatCompactUsd(top.annualPayoutUsd);
    const oppExternalId = `pp990-opp-${top.ein}`;
    const canonicalKey = `cat11:foundation:pp990-${toSlug(top.state)}-${top.ein}`;
    const officialUrl = `https://projects.propublica.org/nonprofits/organizations/${top.ein}`;

    const stageOpp = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId: oppExternalId,
      payload: {
        ein: top.ein,
        taxYear: top.taxYear ?? null,
        totalAssetsUsd: top.totalAssetsUsd ?? null,
        annualPayoutUsd: top.annualPayoutUsd ?? null,
      },
      mapperVersion: MAPPER_VERSION,
      dryRun,
      compactPayload: true,
    });

    if (!stageOpp.shouldProcess) {
      return;
    }

    const displayAmount = payoutStr
      ? `Annual Grants / Outlays: ${payoutStr}${assetStr ? ` (Assets ${assetStr})` : ""}`
      : assetStr
        ? `Endowment Assets: ${assetStr} (IRS ${top.formLabel ?? "990"})`
        : "Private / Community Foundation Grantmaker (IRS 990)";

    const summaryText = buildShortSummary(
      `${top.name} (${top.city}, ${top.state}) is a registered 501(c)(3) ${
        top.sourceClassification === "nonprofit_community"
          ? "community foundation"
          : "private grantmaking foundation"
      } (EIN ${top.formattedEin}, NTEE ${top.ntee})${
        payoutStr ? ` reporting ${payoutStr} in annual grants/outlays` : ""
      }${assetStr ? ` and ${assetStr} in total assets` : ""}.`,
      250
    );

    const outcome = await upsertCanonicalOpportunity(
      {
        canonicalKey,
        slug: buildOpportunitySlug(top.state, top.name, top.ein),
        sourceKey: SOURCE_KEY,
        externalId: oppExternalId,
        fieldOwnership: "api_authoritative",
        primaryCategory: "11",
        crossListedCategories: buildCrossListedCategories(top.name),
        subsection: "foundation_direct_opportunities",
        tags: [
          "propublica-990",
          "foundation-grantmaker",
          `state-${top.state.toLowerCase()}`,
          `ntee-${top.ntee.toLowerCase()}`,
        ],
        entityType: "programme",
        sourceClassification: top.sourceClassification,
        title: `${top.name} — Foundation Grantmaker Profile (${top.state})`,
        summary: summaryText,
        description:
          `${top.name} is an IRS-registered 501(c)(3) grantmaking organization based in ${top.city}, ${top.state} ` +
          `(EIN ${top.formattedEin}, NTEE ${top.ntee}). ` +
          `${
            top.formLabel && top.taxYear
              ? `Latest public ${top.formLabel} filing (${top.taxYear})`
              : "Latest public IRS filing"
          }` +
          `${assetStr ? ` reports ${assetStr} in net assets` : ""}` +
          `${
            payoutStr
              ? ` and ${payoutStr} in ${(
                  top.payoutLabel ?? "annual grants and program outlays"
                ).toLowerCase()}`
              : ""
          }. Review historical 990 schedules, trustees, and recipient lists directly on ProPublica Nonprofit Explorer before preparing a letter of inquiry (LOI).`,
        department: top.name.slice(0, 175),
        geography: {
          country: "US",
          scope: "state",
          states: [top.state],
          cities: [top.city],
          level: "city",
        },
        audienceTypes: ["nonprofit"],
        assistanceType: "grant",
        isLoanNotGrant: false,
        benefitAmount: {
          displayText: displayAmount.slice(0, 100),
          minAmount: null,
          maxAmount: null,
          kind: "variable",
        },
        eligibility: {
          summary:
            "Typically awards grants to 501(c)(3) public charities and community initiatives within its geographic focus and mission area; review latest Form 990-PF Part XV or foundation guidelines directly.",
        },
        dates: {
          openDate: null,
          closeDate: null,
          isOngoing: true,
          renewalPeriod: "Annual foundation grant cycle / LOI review",
        },
        status: "ongoing",
        officialSourceUrl: officialUrl,
        keyFacts: [
          {
            label: "IRS Form & Filing Year",
            value: `${top.formLabel ?? "IRS 990"}${top.taxYear ? ` (${top.taxYear})` : ""}`,
            tone: "neutral",
          },
          { label: "EIN & NTEE Code", value: `${top.formattedEin} · ${top.ntee}`, tone: "neutral" },
          ...(payoutStr
            ? [
                {
                  label: top.payoutLabel ?? "Annual Grants / Outlays",
                  value: payoutStr,
                  tone: "highlight" as const,
                },
              ]
            : []),
          ...(assetStr
            ? [{ label: "Total Reported Assets", value: assetStr, tone: "neutral" as const }]
            : []),
        ],
        categorySpecificData: {
          ein: top.ein,
          nteeCode: top.ntee,
          formType: top.formLabel ?? "IRS 990",
          taxYear: top.taxYear ?? null,
          totalAssetsUsd: top.totalAssetsUsd ?? null,
          annualPayoutUsd: top.annualPayoutUsd ?? null,
        },
        mapperVersion: MAPPER_VERSION,
        lastVerifiedAt: new Date(),
      },
      dryRun
    );

    if (outcome.action === "quarantined") {
      errors.push(...outcome.errors);
    } else if (outcome.action === "inserted") {
      opportunitiesInserted += 1;
    } else {
      opportunitiesUpdated += 1;
    }
  });

  return {
    dryRun,
    skippedAlreadyRunning: false,
    statesScanned,
    foundationsMatched: allCandidates.length,
    enriched990PfCount,
    staleReligiousPruned,
    providersInserted,
    providersUpdated,
    providersUnchanged,
    opportunitiesInserted,
    opportunitiesUpdated,
    quarantinedCount: errors.length,
    stateCoverageCount: byState.size,
    errors: errors.slice(0, 20),
    durationMs: Date.now() - startedAt,
  };
}

/**
 * Dedicated Admin + CLI runner for ProPublica 50-State Grantmaking Foundations (locked & audited).
 */
export async function sync50StateFoundations(options?: {
  dryRun?: boolean;
  perStateLimit?: number;
  enrichLimit?: number;
}): Promise<ProPublica50StateSyncResult> {
  const startedAt = Date.now();
  const dryRun = Boolean(options?.dryRun);
  await connectToDatabase();

  const lock = await acquireSourceLock({
    sourceKey: ADMIN_FOUNDATIONS_SOURCE_KEY,
    category: "foundations_990",
    dryRun,
  });

  if (!lock.acquired) {
    return {
      dryRun,
      skippedAlreadyRunning: true,
      statesScanned: 0,
      foundationsMatched: 0,
      enriched990PfCount: 0,
      staleReligiousPruned: 0,
      providersInserted: 0,
      providersUpdated: 0,
      providersUnchanged: 0,
      opportunitiesInserted: 0,
      opportunitiesUpdated: 0,
      quarantinedCount: 0,
      stateCoverageCount: 0,
      errors: [],
      durationMs: Date.now() - startedAt,
    };
  }

  try {
    const res = await runProPublica50StateCore(options);
    if (!dryRun) {
      await finalizeSourceRun({
        runId: lock.runId,
        result: {
          sourceKey: ADMIN_FOUNDATIONS_SOURCE_KEY,
          dryRun: false,
          status:
            res.errors.length > 0 && res.foundationsMatched === 0
              ? "failed"
              : "completed",
          fetchedCount: res.foundationsMatched,
          unchangedSkipped: res.providersUnchanged,
          insertedCount: res.providersInserted + res.opportunitiesInserted,
          updatedCount: res.providersUpdated + res.opportunitiesUpdated,
          needsReviewCount: 0,
          quarantinedCount: res.quarantinedCount,
          errors: res.errors,
          durationMs: res.durationMs,
        },
      });
    }
    return res;
  } catch (err) {
    if (!dryRun) {
      await finalizeSourceRun({
        runId: lock.runId,
        result: {
          sourceKey: ADMIN_FOUNDATIONS_SOURCE_KEY,
          dryRun: false,
          status: "failed",
          fetchedCount: 0,
          unchangedSkipped: 0,
          insertedCount: 0,
          updatedCount: 0,
          needsReviewCount: 0,
          quarantinedCount: 1,
          errors: [
            {
              externalId: "fatal",
              fieldPath: "sync50StateFoundations",
              reason: err instanceof Error ? err.message : String(err),
            },
          ],
          durationMs: Date.now() - startedAt,
        },
      });
    }
    throw err;
  }
}

/**
 * Category 11 Batch 4 hook invoked by runCategory11Sync().
 */
export async function syncCat11Providers(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const res = await runProPublica50StateCore({
    dryRun,
    perStateLimit: 5,
    enrichLimit: 155,
  });

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status:
      res.errors.length > 0 &&
      res.providersInserted + res.providersUpdated + res.providersUnchanged === 0
        ? "failed"
        : "completed",
    fetchedCount: res.foundationsMatched,
    insertedCount: res.providersInserted + res.opportunitiesInserted,
    updatedCount: res.providersUpdated + res.opportunitiesUpdated,
    unchangedSkipped: res.providersUnchanged,
    quarantinedCount: res.quarantinedCount,
    needsReviewCount: 0,
    errors: res.errors,
    durationMs: res.durationMs,
  };
}
