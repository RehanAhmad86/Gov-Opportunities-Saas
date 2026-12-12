import { createHash } from "node:crypto";
import { connectToDatabase } from "@/lib/db/mongodb";
import {
  buildRfpSlug,
  capRfpOverview,
  cleanText,
  mapRfpIndustryCategory,
  resolveRfpState,
} from "@/lib/rfps/normalize-rfp";
import { RfpModel } from "@/models/Rfp";
import {
  acquireSourceLock,
  finalizeSourceRun,
} from "@/services/ingestion/lib/ingestion-lock";
import { invalidateRfpQueryCaches } from "@/services/rfps/rfp-query.service";

const USASPENDING_AWARDS_SEARCH_URL =
  "https://api.usaspending.gov/api/v2/search/spending_by_award/";
const SOURCE_KEY = "usaspending_recompete_radar";
const CATEGORY_KEY = "rfps_recompete";
const NOTICE_TYPE_RECOMPETE = "Re-compete Signal (Expiring Contract)";

interface UsaSpendingAwardRow {
  "Award ID"?: string | null;
  "Recipient Name"?: string | null;
  "Start Date"?: string | null;
  "End Date"?: string | null;
  "Award Amount"?: number | null;
  "Awarding Agency"?: string | null;
  "Awarding Sub Agency"?: string | null;
  Description?: string | null;
  "Place of Performance State Code"?: string | null;
  "NAICS Code"?: string | null;
  generated_internal_id?: string | null;
}

interface UsaSpendingSearchResponse {
  results?: UsaSpendingAwardRow[];
  page_metadata?: {
    hasNext?: boolean;
    page?: number;
  };
}

export interface UsaspendingRecompeteSyncResult {
  dryRun: boolean;
  skippedAlreadyRunning: boolean;
  apiProbes: number;
  rowsEvaluated: number;
  windowMatchedCount: number;
  upsertedCount: number;
  modifiedCount: number;
  closedPastDeadlineCount: number;
  prunedOldClosedCount: number;
  cohortsScanned: number;
  errors: string[];
  durationMs: number;
}

const REQUEST_FIELDS = [
  "Award ID",
  "Recipient Name",
  "Start Date",
  "End Date",
  "Award Amount",
  "Awarding Agency",
  "Awarding Sub Agency",
  "Description",
  "Place of Performance State Code",
  "NAICS Code",
  "generated_internal_id",
];

function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function parseYyyyMmDdUtc(raw: unknown): Date | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
  const dt = new Date(`${trimmed}T00:00:00.000Z`);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function cleanContractDescription(raw: unknown): string {
  const str = cleanText(raw);
  if (!str) return "";
  return str
    .replace(/^IGF::[A-Z]{2}::IGF\s*/i, "")
    .replace(/^IGF::[A-Z]{2}\s*/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

function formatObligationCompact(amount: number | null | undefined): string {
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
    return "Public federal award";
  }
  if (amount >= 1_000_000) {
    return `$${(amount / 1_000_000).toFixed(2)}M`;
  }
  if (amount >= 1_000) {
    return `$${Math.round(amount / 1_000).toLocaleString("en-US")}K`;
  }
  return `$${Math.round(amount).toLocaleString("en-US")}`;
}

function toHumanTitleFragment(raw: string): string {
  if (!raw) return "";
  const letters = raw.replace(/[^a-zA-Z]/g, "");
  const upperRatio =
    letters.length > 0
      ? letters.replace(/[^A-Z]/g, "").length / letters.length
      : 0;
  if (upperRatio < 0.72) {
    return raw;
  }
  return raw
    .toLowerCase()
    .replace(/\b([a-z])/g, (_, ch: string) => ch.toUpperCase())
    .replace(/\b(Us|Va|Dod|Doe|Dhs|Hhs|It|Ai|Hvac|Rfp|Idiq|Bpa)\b/g, (m) =>
      m.toUpperCase()
    );
}

function getMonthlyCohortBounds(now: Date, monthsAgo: number): {
  startDate: string;
  endDate: string;
} {
  const year = now.getUTCFullYear();
  const monthIndex = now.getUTCMonth() - monthsAgo;
  const start = new Date(Date.UTC(year, monthIndex, 1));
  const end = new Date(Date.UTC(year, monthIndex + 1, 0));
  return {
    startDate: toIsoDate(start),
    endDate: toIsoDate(end),
  };
}

async function queryUsaSpendingPage(params: {
  cohortStart: string;
  cohortEnd: string;
  page: number;
  limit?: number;
  minAmount?: number;
  maxAmount?: number;
}): Promise<UsaSpendingSearchResponse> {
  const payload = {
    fields: REQUEST_FIELDS,
    filters: {
      award_type_codes: ["A", "B", "C", "D"],
      time_period: [
        {
          start_date: params.cohortStart,
          end_date: params.cohortEnd,
          date_type: "new_awards_only",
        },
      ],
      award_amounts: [
        {
          lower_bound: params.minAmount ?? 250_000,
          upper_bound: params.maxAmount ?? 100_000_000,
        },
      ],
    },
    limit: params.limit ?? 100,
    page: params.page,
    sort: "End Date",
    order: "asc",
  };

  let lastErr: unknown;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(USASPENDING_AWARDS_SEARCH_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "GrabGrantBot/1.0 (+https://grabgrant.com)",
        },
        body: JSON.stringify(payload),
        cache: "no-store",
        signal: AbortSignal.timeout(25_000),
      });

      if (res.ok) {
        return (await res.json()) as UsaSpendingSearchResponse;
      }

      if ((res.status === 429 || res.status >= 500) && attempt < 3) {
        await new Promise((r) => setTimeout(r, 1200 * attempt));
        continue;
      }

      throw new Error(`USAspending HTTP ${res.status} ${res.statusText}`);
    } catch (err) {
      lastErr = err;
      if (attempt < 3) {
        await new Promise((r) => setTimeout(r, 900 * attempt));
        continue;
      }
    }
  }

  throw lastErr instanceof Error
    ? lastErr
    : new Error("USAspending request failed");
}

function buildRecompeteDocument(row: UsaSpendingAwardRow): {
  noticeId: string;
  solicitationNumber: string;
  title: string;
  slug: string;
  overview: string;
  agency: string;
  subTier: string;
  office: string;
  noticeType: string;
  naicsCode: string;
  industryCategory: string;
  setAsideCode: string;
  setAside: string;
  popCity: string;
  popState: string;
  stateName: string;
  popZip: string;
  postedDate: Date | null;
  responseDeadline: Date;
  status: "open";
  primaryContact: { name: string; email: string; phone: string };
  samUrl: string;
  source: "usaspending.gov";
} | null {
  const endDate = parseYyyyMmDdUtc(row["End Date"]);
  if (!endDate) return null;

  const awardId = cleanText(row["Award ID"], 100);
  const internalId = cleanText(row.generated_internal_id, 180);
  if (!awardId && !internalId) return null;

  const noticeId = `USASPENDING-${(internalId || awardId).slice(0, 140)}`;
  const agency = cleanText(row["Awarding Agency"], 180) || "Federal Agency";
  const subTier = cleanText(row["Awarding Sub Agency"], 180);
  const naicsCode = cleanText(row["NAICS Code"], 20);
  const cleanedDesc = cleanContractDescription(row.Description);
  const recipient =
    cleanText(row["Recipient Name"], 140) || "Incumbent Contractor";
  const amountCompact = formatObligationCompact(row["Award Amount"]);
  const { popState, stateName } = resolveRfpState(
    row["Place of Performance State Code"]
  );
  const startDate = parseYyyyMmDdUtc(row["Start Date"]);

  const industryCategory = mapRfpIndustryCategory(
    naicsCode,
    `${cleanedDesc} ${subTier} ${agency}`
  );

  const rawFragment =
    cleanedDesc && cleanedDesc.length >= 8 && !/^[\d\W]+$/.test(cleanedDesc)
      ? toHumanTitleFragment(cleanedDesc).slice(0, 120)
      : `${industryCategory} Contract (${subTier || agency})`;

  const title = cleanText(`Re-compete Signal: ${rawFragment}`, 220);
  const slugHashSuffix = createHash("sha256")
    .update(noticeId)
    .digest("hex")
    .slice(0, 8);
  const slug = buildRfpSlug(title, slugHashSuffix);

  const endStr = row["End Date"] ?? "";
  const startStr = row["Start Date"] ?? "N/A";
  const locText = stateName
    ? `${stateName} (${popState})`
    : popState || "United States";

  const overview = capRfpOverview(
    `Expiring federal contract signal tracked from USAspending.gov (not yet an open solicitation): ` +
      `Award ${awardId || internalId} (${amountCompact}) held by incumbent ${recipient} for ${agency}` +
      `${subTier && subTier !== agency ? ` (${subTier})` : ""} has a current Period of Performance ending ${endStr} ` +
      `(started ${startStr}; location: ${locText}${naicsCode ? `; NAICS ${naicsCode}` : ""}). ` +
      `${cleanedDesc ? `Original scope: ${cleanedDesc}. ` : ""}` +
      `Informational reference only — monitor SAM.gov for pre-solicitation or Sources Sought notices if the agency chooses to re-compete.`,
    1200
  );

  const samUrl = internalId
    ? `https://www.usaspending.gov/award/${encodeURIComponent(internalId)}`
    : "https://www.usaspending.gov/search";

  return {
    noticeId,
    solicitationNumber: awardId || internalId.slice(0, 60),
    title,
    slug,
    overview,
    agency,
    subTier,
    office: "",
    noticeType: NOTICE_TYPE_RECOMPETE,
    naicsCode,
    industryCategory,
    setAsideCode: "",
    setAside: "",
    popCity: "",
    popState,
    stateName,
    popZip: "",
    postedDate: startDate,
    responseDeadline: endDate,
    status: "open",
    primaryContact: { name: "", email: "", phone: "" },
    samUrl,
    source: "usaspending.gov",
  };
}

/**
 * Queries USAspending.gov for expiring federal prime contracts whose Period of Performance
 * ends within the next minDaysOut..maxDaysOut window, using binary page search per monthly
 * new-award cohort to stay fast and M0-light.
 */
export async function syncUsaspendingRecompeteRadar(options?: {
  dryRun?: boolean;
  minDaysOut?: number;
  maxDaysOut?: number;
  maxContracts?: number;
  cohortOffsetsMonths?: number[];
}): Promise<UsaspendingRecompeteSyncResult> {
  const startedAt = Date.now();
  const dryRun = Boolean(options?.dryRun);
  const minDaysOut = Math.max(1, options?.minDaysOut ?? 14);
  const maxDaysOut = Math.max(minDaysOut + 7, options?.maxDaysOut ?? 180);
  const maxContracts = Math.min(1000, Math.max(20, options?.maxContracts ?? 400));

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
      apiProbes: 0,
      rowsEvaluated: 0,
      windowMatchedCount: 0,
      upsertedCount: 0,
      modifiedCount: 0,
      closedPastDeadlineCount: 0,
      prunedOldClosedCount: 0,
      cohortsScanned: 0,
      errors: [],
      durationMs: Date.now() - startedAt,
    };
  }

  let apiProbes = 0;
  let rowsEvaluated = 0;
  let upsertedCount = 0;
  let modifiedCount = 0;
  let closedPastDeadlineCount = 0;
  let prunedOldClosedCount = 0;
  let cohortsScanned = 0;
  const errors: string[] = [];

  try {
    if (!dryRun) {
      await RfpModel.syncIndexes();
    }

    const now = new Date();
    const windowStart = new Date(now.getTime() + minDaysOut * 86_400_000);
    const windowEnd = new Date(now.getTime() + maxDaysOut * 86_400_000);
    const windowStartIso = toIsoDate(windowStart);
    const windowEndIso = toIsoDate(windowEnd);

    const cohortOffsets = options?.cohortOffsetsMonths ?? [10, 11, 12];

    const matchedByNoticeId = new Map<
      string,
      ReturnType<typeof buildRecompeteDocument> extends infer T
        ? Exclude<T, null>
        : never
    >();

    const scanCohort = async (monthsAgo: number) => {
      if (matchedByNoticeId.size >= maxContracts) return;

      const { startDate, endDate } = getMonthlyCohortBounds(now, monthsAgo);
      cohortsScanned += 1;

      try {
        apiProbes += 1;
        const p1 = await queryUsaSpendingPage({
          cohortStart: startDate,
          cohortEnd: endDate,
          page: 1,
        });
        const p1Rows = p1.results ?? [];
        rowsEvaluated += p1Rows.length;
        if (p1Rows.length === 0) return;

        const p1Min = cleanText(p1Rows[0]?.["End Date"]);
        const p1Max = cleanText(p1Rows[p1Rows.length - 1]?.["End Date"]);

        if (p1Min > windowEndIso) {
          return;
        }

        const collectMatches = (rows: UsaSpendingAwardRow[]) => {
          for (const row of rows) {
            if (matchedByNoticeId.size >= maxContracts) break;
            const endStr = cleanText(row["End Date"]);
            if (!endStr || endStr < windowStartIso || endStr > windowEndIso) {
              continue;
            }
            const doc = buildRecompeteDocument(row);
            if (doc && !matchedByNoticeId.has(doc.noticeId)) {
              matchedByNoticeId.set(doc.noticeId, doc);
            }
          }
        };

        let startPage = 1;
        if (p1Max >= windowStartIso) {
          collectMatches(p1Rows);
          startPage = 2;
        } else if (p1.page_metadata?.hasNext) {
          let lo = 2;
          let hi = 70;
          let bestPage: number | null = null;
          let bestRows: UsaSpendingAwardRow[] = [];
          let probes = 0;

          while (lo <= hi && probes < 7) {
            const mid = Math.floor((lo + hi) / 2);
            probes += 1;
            apiProbes += 1;
            const res = await queryUsaSpendingPage({
              cohortStart: startDate,
              cohortEnd: endDate,
              page: mid,
            });
            const rows = res.results ?? [];
            rowsEvaluated += rows.length;

            if (rows.length === 0) {
              hi = mid - 1;
              continue;
            }

            const minEnd = cleanText(rows[0]?.["End Date"]);
            const maxEnd = cleanText(rows[rows.length - 1]?.["End Date"]);

            if (maxEnd < windowStartIso) {
              if (!res.page_metadata?.hasNext) break;
              lo = mid + 1;
            } else {
              bestPage = mid;
              bestRows = rows;
              if (minEnd >= windowStartIso) {
                hi = mid - 1;
              } else {
                break;
              }
            }
          }

          if (bestPage !== null) {
            collectMatches(bestRows);
            startPage = bestPage + 1;
          } else {
            return;
          }
        } else {
          return;
        }

        for (let offset = 0; offset < 2; offset++) {
          if (matchedByNoticeId.size >= maxContracts) break;
          const nextPage = startPage + offset;
          if (nextPage > 100) break;

          apiProbes += 1;
          const res = await queryUsaSpendingPage({
            cohortStart: startDate,
            cohortEnd: endDate,
            page: nextPage,
          });
          const rows = res.results ?? [];
          rowsEvaluated += rows.length;
          if (rows.length === 0) break;

          collectMatches(rows);

          const minEnd = cleanText(rows[0]?.["End Date"]);
          if (minEnd > windowEndIso || !res.page_metadata?.hasNext) {
            break;
          }
        }
      } catch (err) {
        errors.push(
          `Cohort ${startDate}..${endDate}: ${
            err instanceof Error ? err.message : String(err)
          }`
        );
      }
    };

    await Promise.all(cohortOffsets.map((m) => scanCohort(m)));

    const docsToWrite = Array.from(matchedByNoticeId.values());

    if (!dryRun && docsToWrite.length > 0) {
      const BATCH_SIZE = 250;
      for (let i = 0; i < docsToWrite.length; i += BATCH_SIZE) {
        const chunk = docsToWrite.slice(i, i + BATCH_SIZE);
        const ops = chunk.map((doc) => ({
          updateOne: {
            filter: { noticeId: doc.noticeId },
            update: {
              $setOnInsert: {
                noticeId: doc.noticeId,
                slug: doc.slug,
              },
              $set: {
                solicitationNumber: doc.solicitationNumber,
                title: doc.title,
                overview: doc.overview,
                agency: doc.agency,
                subTier: doc.subTier,
                office: doc.office,
                noticeType: doc.noticeType,
                naicsCode: doc.naicsCode,
                industryCategory: doc.industryCategory,
                setAsideCode: doc.setAsideCode,
                setAside: doc.setAside,
                popCity: doc.popCity,
                popState: doc.popState,
                stateName: doc.stateName,
                popZip: doc.popZip,
                postedDate: doc.postedDate,
                responseDeadline: doc.responseDeadline,
                status: doc.status,
                primaryContact: doc.primaryContact,
                samUrl: doc.samUrl,
                source: doc.source,
              },
            },
            upsert: true,
          },
        }));

        const bulkRes = await RfpModel.bulkWrite(ops, { ordered: false });
        upsertedCount += bulkRes.upsertedCount ?? 0;
        modifiedCount += bulkRes.modifiedCount ?? 0;
      }
    }

    if (!dryRun) {
      const closeRes = await RfpModel.updateMany(
        {
          source: "usaspending.gov",
          status: "open",
          responseDeadline: { $lt: now },
        },
        { $set: { status: "closed" } }
      );
      closedPastDeadlineCount = closeRes.modifiedCount ?? 0;

      const pruneCutoff = new Date(now.getTime() - 30 * 86_400_000);
      const pruneRes = await RfpModel.deleteMany({
        source: "usaspending.gov",
        status: "closed",
        responseDeadline: { $lt: pruneCutoff },
      });
      prunedOldClosedCount = pruneRes.deletedCount ?? 0;

      invalidateRfpQueryCaches();
    }

    const result: UsaspendingRecompeteSyncResult = {
      dryRun,
      skippedAlreadyRunning: false,
      apiProbes,
      rowsEvaluated,
      windowMatchedCount: docsToWrite.length,
      upsertedCount,
      modifiedCount,
      closedPastDeadlineCount,
      prunedOldClosedCount,
      cohortsScanned,
      errors,
      durationMs: Date.now() - startedAt,
    };

    if (!dryRun) {
      await finalizeSourceRun({
        runId: lock.runId,
        result: {
          sourceKey: SOURCE_KEY,
          dryRun: false,
          status: errors.length > 0 && docsToWrite.length === 0 ? "failed" : "completed",
          fetchedCount: rowsEvaluated,
          unchangedSkipped: Math.max(
            0,
            docsToWrite.length - upsertedCount - modifiedCount
          ),
          insertedCount: upsertedCount,
          updatedCount: modifiedCount,
          needsReviewCount: 0,
          quarantinedCount: errors.length,
          errors: errors.slice(0, 10).map((msg, idx) => ({
            externalId: `cohort-${idx}`,
            fieldPath: "usaspending",
            reason: msg,
          })),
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
          fetchedCount: rowsEvaluated,
          unchangedSkipped: 0,
          insertedCount: upsertedCount,
          updatedCount: modifiedCount,
          needsReviewCount: 0,
          quarantinedCount: 1,
          errors: [
            {
              externalId: "fatal",
              fieldPath: "syncUsaspendingRecompeteRadar",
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
