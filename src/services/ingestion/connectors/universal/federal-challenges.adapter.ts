import { connectToDatabase } from "@/lib/db/mongodb";
import {
  buildShortSummary,
  sanitizeHtmlToText,
  toSlug,
} from "@/lib/validation/sanitize-html";
import { OpportunityModel } from "@/models/Opportunity";
import { classifyOpportunity } from "@/services/ingestion/lib/classify-opportunity";
import {
  acquireSourceLock,
  finalizeSourceRun,
} from "@/services/ingestion/lib/ingestion-lock";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import type { QuarantineError } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "gsa_federal_challenges";
const CATEGORY_KEY = "federal_challenges";
const CHALLENGES_INDEX_URL =
  "https://tts.gsa.gov/challenges/find-active-challenge/";
const TTS_BASE_URL = "https://tts.gsa.gov";

export interface FederalChallengesSyncResult {
  dryRun: boolean;
  skippedAlreadyRunning: boolean;
  challengesDiscovered: number;
  activeParsedCount: number;
  insertedCount: number;
  updatedCount: number;
  unchangedSkipped: number;
  closedMarkedCount: number;
  quarantinedCount: number;
  categoryBreakdown: Record<string, number>;
  errors: QuarantineError[];
  durationMs: number;
}

interface ParsedChallengeDetail {
  pathSlug: string;
  externalId: string;
  sourceUrl: string;
  officialApplicationUrl?: string;
  title: string;
  overview: string;
  agency: string;
  openDate: Date | null;
  closeDate: Date | null;
  challengeTypes: string[];
  prizeRaw: string;
  prizeAmountUsd: number | null;
  contact: string;
}

async function fetchHtml(url: string): Promise<string> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, {
        method: "GET",
        headers: {
          "User-Agent": "GrabGrantBot/1.0 (+https://grabgrant.com)",
          Accept: "text/html,application/xhtml+xml",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(15_000),
      });
      if (res.ok) {
        return await res.text();
      }
      if ((res.status === 429 || res.status >= 500) && attempt < 3) {
        await new Promise((r) => setTimeout(r, 800 * attempt));
        continue;
      }
      throw new Error(`HTTP ${res.status} fetching ${url}`);
    } catch (err) {
      lastErr = err;
      if (attempt < 3) {
        await new Promise((r) => setTimeout(r, 600 * attempt));
      }
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(`Failed fetching ${url}`);
}

function parseChallengeEtDate(raw: string): Date | null {
  const cleaned = sanitizeHtmlToText(raw)?.trim();
  if (!cleaned) return null;

  // Format example: "February 6, 2029, 5:00 PM ET"
  const normalized = cleaned
    .replace(/,\s*(\d{1,2}:\d{2}\s*[AP]M)\s+ET$/i, " $1 EST")
    .replace(/\s+ET$/i, " EST");

  const d = new Date(normalized);
  if (!Number.isNaN(d.getTime())) return d;

  // Fallback: date portion only ("February 6, 2029")
  const dateOnly = cleaned.match(/^[A-Za-z]+\s+\d{1,2},\s+\d{4}/)?.[0];
  if (dateOnly) {
    const d2 = new Date(`${dateOnly} 17:00:00 EST`);
    if (!Number.isNaN(d2.getTime())) return d2;
  }
  return null;
}

function extractTotalCashPrize(prizeText: string): number | null {
  if (!prizeText) return null;
  const primaryMatch = prizeText.match(
    /(?:total\s+cash\s+prizes?|cash\s+prize):\s*(?:up\s+to\s*)?\$([0-9][0-9,]*)/i
  );
  if (primaryMatch) {
    const val = Number(primaryMatch[1].replace(/,/g, ""));
    if (Number.isFinite(val) && val > 0) return Math.round(val);
  }
  const fallbackMatch = prizeText.match(/\$([0-9][0-9,]{2,})/);
  if (fallbackMatch) {
    const val = Number(fallbackMatch[1].replace(/,/g, ""));
    if (Number.isFinite(val) && val > 0) return Math.round(val);
  }
  return null;
}

function formatCashDisplay(amount: number | null, raw: string): string {
  if (amount && amount > 0) {
    return `$${amount.toLocaleString("en-US")} Total Cash Prizes`;
  }
  const cleaned = sanitizeHtmlToText(raw)?.trim() ?? "";
  if (cleaned) return cleaned.slice(0, 100);
  return "Federal Prize Competition";
}

function parseChallengeDetailHtml(
  path: string,
  html: string
): ParsedChallengeDetail | null {
  const mainMatch = html.match(
    /<div class="usa-layout-docs__main[^>]*>([\s\S]*?)<\/main>/i
  );
  const mainHtml = mainMatch ? mainMatch[1] : html;

  const h2Match = mainHtml.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i);
  const title = sanitizeHtmlToText(h2Match?.[1] ?? "")?.trim() ?? "";
  if (title.length < 3) return null;

  const preTableHtml = mainHtml.split(/<table/i)[0] ?? mainHtml;
  const paragraphMatches = Array.from(
    preTableHtml.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)
  );
  const overviewParts = paragraphMatches
    .map((m) => sanitizeHtmlToText(m[1])?.trim() ?? "")
    .filter((t) => t.length > 0);
  const overview = overviewParts.join(" ");

  const tableRows = new Map<string, string>();
  for (const rowMatch of mainHtml.matchAll(
    /<tr[^>]*>\s*<th[^>]*>([\s\S]*?)<\/th>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<\/tr>/gi
  )) {
    const label = (sanitizeHtmlToText(rowMatch[1]) ?? "").trim().toLowerCase();
    tableRows.set(label, rowMatch[2]);
  }

  const agency =
    sanitizeHtmlToText(tableRows.get("sponsoring agency") ?? "")?.trim() ||
    "U.S. Federal Agency (GSA Challenges)";
  const openDate = parseChallengeEtDate(tableRows.get("start date") ?? "");
  const closeDate = parseChallengeEtDate(tableRows.get("end date") ?? "");

  const typesTd = tableRows.get("challenge type") ?? "";
  const challengeTypes = Array.from(
    typesTd.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)
  )
    .map((m) => sanitizeHtmlToText(m[1])?.trim() ?? "")
    .filter(Boolean);
  if (challengeTypes.length === 0) {
    const plainType = sanitizeHtmlToText(typesTd)?.trim();
    if (plainType) challengeTypes.push(plainType);
  }

  const prizeRaw =
    sanitizeHtmlToText(tableRows.get("prizes") ?? "")?.trim() ?? "";
  const prizeAmountUsd = extractTotalCashPrize(prizeRaw);
  const contact =
    sanitizeHtmlToText(tableRows.get("contact") ?? "")?.trim() ?? "";

  const btnMatch = mainHtml.match(
    /<a[^>]*class="[^"]*usa-button[^"]*"[^>]*href="([^"]+)"/i
  );
  const rawBtnUrl = btnMatch?.[1]?.trim() ?? "";
  const officialApplicationUrl = /^https?:\/\//i.test(rawBtnUrl)
    ? rawBtnUrl
    : undefined;

  const pathSlug = path
    .replace(/^\/challenges\//, "")
    .replace(/\/+$/, "")
    .trim();

  return {
    pathSlug,
    externalId: `tts-challenge-${pathSlug}`,
    sourceUrl: `${TTS_BASE_URL}${path}`,
    officialApplicationUrl,
    title: title.slice(0, 220),
    overview,
    agency: agency.slice(0, 175),
    openDate,
    closeDate,
    challengeTypes,
    prizeRaw,
    prizeAmountUsd,
    contact,
  };
}

function buildChallengeSlug(pathSlug: string): string {
  const clean = `federal-challenge-${toSlug(pathSlug)}`.replace(/-+/g, "-");
  if (clean.length <= 115) return clean;
  return clean.slice(0, 115).replace(/-+$/g, "");
}

/**
 * Syncs live active Federal Prize Competitions from GSA TTS
 * (https://tts.gsa.gov/challenges/find-active-challenge/, the official replacement
 * for Challenge.gov after its March 30, 2026 sunset) across Categories 01-17.
 */
export async function syncFederalPrizeChallenges(options?: {
  dryRun?: boolean;
}): Promise<FederalChallengesSyncResult> {
  const startedAt = Date.now();
  const dryRun = Boolean(options?.dryRun);

  await connectToDatabase();

  const lock = await acquireSourceLock({
    sourceKey: SOURCE_KEY,
    category: CATEGORY_KEY,
    dryRun,
  });

  if (!lock.acquired) {
    return {
      dryRun,
      skippedAlreadyRunning: true,
      challengesDiscovered: 0,
      activeParsedCount: 0,
      insertedCount: 0,
      updatedCount: 0,
      unchangedSkipped: 0,
      closedMarkedCount: 0,
      quarantinedCount: 0,
      categoryBreakdown: {},
      errors: [],
      durationMs: Date.now() - startedAt,
    };
  }

  let challengesDiscovered = 0;
  let activeParsedCount = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  let unchangedSkipped = 0;
  let closedMarkedCount = 0;
  const categoryBreakdown: Record<string, number> = {};
  const errors: QuarantineError[] = [];

  try {
    const indexHtml = await fetchHtml(CHALLENGES_INDEX_URL);
    const pathSet = new Set<string>();

    for (const match of indexHtml.matchAll(
      /<li class="service usa-card[^>]*>[\s\S]*?href="(\/challenges\/[^"]+)"/gi
    )) {
      const p = match[1]?.trim();
      if (p) pathSet.add(p);
    }

    const paths = Array.from(pathSet);
    challengesDiscovered = paths.length;

    const details: ParsedChallengeDetail[] = [];
    const CONCURRENCY = 5;
    let cursor = 0;
    await Promise.all(
      Array.from({ length: Math.min(CONCURRENCY, paths.length) }, async () => {
        while (cursor < paths.length) {
          const idx = cursor;
          cursor += 1;
          const p = paths[idx];
          try {
            const detailHtml = await fetchHtml(`${TTS_BASE_URL}${p}`);
            const parsed = parseChallengeDetailHtml(p, detailHtml);
            if (parsed) {
              details.push(parsed);
            }
          } catch (err) {
            errors.push({
              externalId: p,
              fieldPath: "detailFetch",
              reason: err instanceof Error ? err.message : String(err),
            });
          }
        }
      })
    );

    const now = new Date();
    const seenExternalIds = new Set<string>();

    for (const item of details) {
      activeParsedCount += 1;
      seenExternalIds.add(item.externalId);

      const stage = await checkAndStageRawPayload({
        sourceKey: SOURCE_KEY,
        externalId: item.externalId,
        payload: {
          title: item.title,
          agency: item.agency,
          closeDate: item.closeDate?.toISOString() ?? null,
          prizeAmountUsd: item.prizeAmountUsd,
          prizeRaw: item.prizeRaw,
          officialApplicationUrl: item.officialApplicationUrl ?? null,
        },
        mapperVersion: MAPPER_VERSION,
        dryRun,
        compactPayload: true,
      });

      const classification = classifyOpportunity({
        title: item.title,
        description: `${item.overview} ${item.challengeTypes.join(" ")}`,
        agencyName: item.agency,
        isBusinessEligible: true,
        isIndividualEligible: true,
        isNonprofitEligible: true,
        isStudentEligible: true,
      });

      const primaryCategory = classification.primaryCategory;
      categoryBreakdown[primaryCategory] =
        (categoryBreakdown[primaryCategory] ?? 0) + 1;

      if (!stage.shouldProcess) {
        unchangedSkipped += 1;
        continue;
      }

      const validOpenDate =
        item.openDate &&
        (!item.closeDate || item.closeDate.getTime() >= item.openDate.getTime())
          ? item.openDate
          : null;

      const isClosed = Boolean(
        item.closeDate && item.closeDate.getTime() < now.getTime()
      );

      const crossListed = Array.from(
        new Set([...classification.crossListedCategories, "10", "17"])
      ).filter((c) => c !== primaryCategory);

      const audiences = Array.from(
        new Set([...classification.audienceTypes, "business", "individual"])
      );

      const prizeDisplay = formatCashDisplay(item.prizeAmountUsd, item.prizeRaw);
      const summaryText = buildShortSummary(
        `${item.overview || item.title} (${prizeDisplay}; Sponsor: ${item.agency})`,
        245
      );

      const descriptionParts = [
        item.overview || item.title,
        `Sponsoring Agency: ${item.agency}.`,
        item.prizeRaw ? `Prize Structure: ${item.prizeRaw}.` : null,
        item.challengeTypes.length > 0
          ? `Challenge Type: ${item.challengeTypes.join(", ")}.`
          : null,
        item.contact ? `Program Contact: ${item.contact}.` : null,
        "Conducted pursuant to the America COMPETES Reauthorization Act (informational listing only; verify official rules and eligibility directly on the hosting agency's portal).",
      ].filter(Boolean);

      const outcome = await upsertCanonicalOpportunity(
        {
          canonicalKey: `challenge:tts-gsa:${item.pathSlug}`.slice(0, 140),
          slug: buildChallengeSlug(item.pathSlug),
          sourceKey: SOURCE_KEY,
          externalId: item.externalId,
          fieldOwnership: "api_authoritative",
          primaryCategory,
          crossListedCategories: crossListed,
          subsection: classification.subsection,
          tags: [
            "federal-prize-challenge",
            "america-competes",
            "tts-gsa",
            "challenge-gov-successor",
          ],
          entityType: "opportunity",
          sourceClassification: "government",
          title: item.title,
          summary: summaryText,
          description: descriptionParts.join("\n\n").slice(0, 14000),
          department: item.agency,
          geography: {
            country: "US",
            scope: "nationwide",
            states: ["ALL"],
            level: "federal",
          },
          audienceTypes: audiences,
          assistanceType: "grant",
          isLoanNotGrant: false,
          benefitAmount: item.prizeAmountUsd
            ? {
                displayText: prizeDisplay,
                minAmount: null,
                maxAmount: item.prizeAmountUsd,
                kind: "fixed_or_cap",
              }
            : {
                displayText: prizeDisplay,
                minAmount: null,
                maxAmount: null,
                kind: "variable",
              },
          eligibility: {
            summary:
              "America COMPETES federal prize competitions generally accept eligible U.S. individuals, teams, startups, small businesses, universities, and nonprofits; see hosting agency official rules.",
          },
          dates: {
            openDate: validOpenDate,
            closeDate: item.closeDate,
            isOngoing: !item.closeDate,
          },
          status: isClosed ? "closed" : "open",
          officialApplicationUrl: item.officialApplicationUrl,
          officialSourceUrl: item.sourceUrl,
          keyFacts: [
            { label: "Sponsoring Agency", value: item.agency, tone: "neutral" },
            { label: "Total Cash Prizes", value: prizeDisplay, tone: "highlight" },
            ...(item.challengeTypes.length > 0
              ? [
                  {
                    label: "Competition Format",
                    value: item.challengeTypes.join(", ").slice(0, 150),
                    tone: "neutral" as const,
                  },
                ]
              : []),
            ...(item.contact
              ? [
                  {
                    label: "Agency Contact",
                    value: item.contact.slice(0, 150),
                    tone: "neutral" as const,
                  },
                ]
              : []),
          ],
          categorySpecificData: {
            sourcePortal: "tts.gsa.gov/challenges (Challenge.gov successor)",
            challengeTypes: item.challengeTypes,
            prizeRaw: item.prizeRaw,
            contact: item.contact || null,
          },
          mapperVersion: MAPPER_VERSION,
          lastVerifiedAt: now,
        },
        dryRun
      );

      if (outcome.action === "quarantined") {
        errors.push(...outcome.errors);
      } else if (outcome.action === "inserted") {
        insertedCount += 1;
      } else {
        updatedCount += 1;
      }
    }

    if (!dryRun && details.length > 0) {
      const closeRes = await OpportunityModel.updateMany(
        {
          sourceKey: SOURCE_KEY,
          status: "open",
          $or: [
            { "dates.closeDate": { $lt: now } },
            { externalId: { $nin: Array.from(seenExternalIds) } },
          ],
        },
        { $set: { status: "closed", lastVerifiedAt: now } }
      );
      closedMarkedCount = closeRes.modifiedCount ?? 0;
    }

    const result: FederalChallengesSyncResult = {
      dryRun,
      skippedAlreadyRunning: false,
      challengesDiscovered,
      activeParsedCount,
      insertedCount,
      updatedCount,
      unchangedSkipped,
      closedMarkedCount,
      quarantinedCount: errors.length,
      categoryBreakdown,
      errors: errors.slice(0, 20),
      durationMs: Date.now() - startedAt,
    };

    if (!dryRun) {
      await finalizeSourceRun({
        runId: lock.runId,
        result: {
          sourceKey: SOURCE_KEY,
          dryRun: false,
          status:
            errors.length > 0 && activeParsedCount === 0
              ? "failed"
              : "completed",
          fetchedCount: challengesDiscovered,
          unchangedSkipped,
          insertedCount,
          updatedCount,
          needsReviewCount: 0,
          quarantinedCount: errors.length,
          errors: errors.slice(0, 20),
          durationMs: result.durationMs,
        },
      });
    }

    return result;
  } catch (err) {
    if (!dryRun) {
      await finalizeSourceRun({
        runId: lock.runId,
        result: {
          sourceKey: SOURCE_KEY,
          dryRun: false,
          status: "failed",
          fetchedCount: challengesDiscovered,
          unchangedSkipped,
          insertedCount,
          updatedCount,
          needsReviewCount: 0,
          quarantinedCount: 1,
          errors: [
            {
              externalId: "fatal",
              fieldPath: "syncFederalPrizeChallenges",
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
