import { Readable, Transform } from "node:stream";
import type { ReadableStream as NodeWebReadableStream } from "node:stream/web";
import { parse } from "csv-parse";
import { connectToDatabase } from "@/lib/db/mongodb";
import {
  buildRfpSlug,
  capRfpOverview,
  cleanText,
  mapRfpIndustryCategory,
  normalizeSolNumberKey,
  parseSamDate,
  resolveRfpState,
} from "@/lib/rfps/normalize-rfp";
import { RfpModel } from "@/models/Rfp";
import {
  acquireSourceLock,
  finalizeSourceRun,
} from "@/services/ingestion/lib/ingestion-lock";
import { invalidateRfpQueryCaches } from "@/services/rfps/rfp-query.service";

export const SAM_CONTRACT_OPPS_CSV_URL =
  "https://s3.amazonaws.com/falextracts/Contract%20Opportunities/datagov/ContractOpportunitiesFullCSV.csv";
export const SAM_OPPS_V2_API_URL =
  "https://api.sam.gov/opportunities/v2/search";

const ALLOWED_OPEN_NOTICE_TYPES = new Map<string, string>([
  ["combined synopsis/solicitation", "Combined Synopsis/Solicitation"],
  ["solicitation", "Solicitation"],
  ["presolicitation", "Presolicitation"],
  ["sources sought", "Sources Sought"],
]);

const NOTICE_TYPE_PRIORITY: Record<string, number> = {
  "Combined Synopsis/Solicitation": 4,
  Solicitation: 3,
  Presolicitation: 2,
  "Sources Sought": 1,
};

const SYNC_BATCH_SIZE = 500;
const FETCH_TIMEOUT_MS = 240_000;
const EVENT_LOOP_YIELD_EVERY_ROWS = 2000;
const DEFAULT_CLOSED_RETENTION_DAYS = 30;

interface NormalizedRfpPayload {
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
  primaryContact: {
    name: string;
    email: string;
    phone: string;
  };
  samUrl: string;
  source: "sam.gov";
}

interface AmendmentTrackerEntry {
  noticeId: string;
  solicitationNumber: string;
  postedMs: number;
  priority: number;
  deadlineMs: number;
}

function normalizeCsvNoticeType(
  rawType: string,
  rawBaseType: string
): string | null {
  const candidates = [rawType, rawBaseType];
  for (const candidate of candidates) {
    const key = cleanText(candidate).toLowerCase();
    if (key && ALLOWED_OPEN_NOTICE_TYPES.has(key)) {
      return ALLOWED_OPEN_NOTICE_TYPES.get(key) ?? null;
    }
  }
  return null;
}

function isCsvRowActive(rawActive: unknown): boolean {
  const val = cleanText(rawActive).toLowerCase();
  return val === "yes" || val === "y" || val === "true" || val === "1";
}

function shouldReplaceAmendmentMeta(
  existing: AmendmentTrackerEntry,
  incoming: AmendmentTrackerEntry
): boolean {
  if (incoming.postedMs !== existing.postedMs) {
    return incoming.postedMs > existing.postedMs;
  }
  if (incoming.priority !== existing.priority) {
    return incoming.priority > existing.priority;
  }
  return incoming.deadlineMs >= existing.deadlineMs;
}

function createWindows1252Transform(): Transform {
  const decoder = new TextDecoder("windows-1252");
  return new Transform({
    transform(chunk: Buffer | Uint8Array, _encoding, callback) {
      try {
        const decoded = decoder.decode(chunk, { stream: true });
        if (decoded) {
          this.push(decoded);
        }
        callback();
      } catch (err) {
        callback(err as Error);
      }
    },
    flush(callback) {
      try {
        const remainder = decoder.decode();
        if (remainder) {
          this.push(remainder);
        }
        callback();
      } catch (err) {
        callback(err as Error);
      }
    },
  });
}

function yieldEventLoop(): Promise<void> {
  return new Promise((resolve) => setImmediate(resolve));
}

async function flushUpsertBatch(
  batch: NormalizedRfpPayload[],
  overviewOnInsertOnly = false
): Promise<{ upserted: number; modified: number }> {
  if (batch.length === 0) return { upserted: 0, modified: 0 };
  const bulkOps = batch.map((doc) => {
    if (!overviewOnInsertOnly) {
      return {
        updateOne: {
          filter: { noticeId: doc.noticeId },
          update: { $set: doc },
          upsert: true,
        },
      };
    }
    const { overview, ...rest } = doc;
    return {
      updateOne: {
        filter: { noticeId: doc.noticeId },
        update: {
          $set: rest,
          $setOnInsert: { overview },
        },
        upsert: true,
      },
    };
  });
  const res = await RfpModel.bulkWrite(bulkOps, { ordered: false });
  return {
    upserted: res.upsertedCount ?? 0,
    modified: res.modifiedCount ?? 0,
  };
}

async function finalizeRfpLifecycle(params: {
  supersededNoticeIds: Set<string>;
  seenBySol: Map<string, AmendmentTrackerEntry>;
  now: Date;
  retentionDays: number;
}): Promise<{ closedPastDeadlineCount: number; prunedOldClosedCount: number }> {
  const supersededList = Array.from(params.supersededNoticeIds);
  for (let i = 0; i < supersededList.length; i += SYNC_BATCH_SIZE) {
    const chunk = supersededList.slice(i, i + SYNC_BATCH_SIZE);
    await RfpModel.updateMany(
      { noticeId: { $in: chunk }, status: "open" },
      { $set: { status: "closed" } }
    );
  }

  const winnerEntries = Array.from(params.seenBySol.values()).filter(
    (m) => m.solicitationNumber.length > 0
  );
  for (let i = 0; i < winnerEntries.length; i += SYNC_BATCH_SIZE) {
    const slice = winnerEntries.slice(i, i + SYNC_BATCH_SIZE);
    const supOps = slice.map((m) => ({
      updateMany: {
        filter: {
          solicitationNumber: m.solicitationNumber,
          noticeId: { $ne: m.noticeId },
          status: "open",
        },
        update: { $set: { status: "closed" } },
      },
    }));
    if (supOps.length > 0) {
      await RfpModel.bulkWrite(supOps, { ordered: false });
    }
  }

  const closeRes = await RfpModel.updateMany(
    {
      status: "open",
      responseDeadline: { $ne: null, $lt: params.now },
    },
    { $set: { status: "closed" } }
  );
  const closedPastDeadlineCount = closeRes.modifiedCount ?? 0;

  let prunedOldClosedCount = 0;
  if (params.retentionDays > 0) {
    const cutoff = new Date(
      params.now.getTime() - params.retentionDays * 24 * 60 * 60 * 1000
    );
    const pruneRes = await RfpModel.deleteMany({
      status: "closed",
      responseDeadline: { $ne: null, $lt: cutoff },
    });
    prunedOldClosedCount = pruneRes.deletedCount ?? 0;
  }

  invalidateRfpQueryCaches();
  return { closedPastDeadlineCount, prunedOldClosedCount };
}

export interface SamRfpSyncResult {
  dryRun: boolean;
  skippedAlreadyRunning: boolean;
  csvRowsScanned: number;
  filteredOpenCandidates: number;
  dedupedWinnersWritten: number;
  supersededAmendmentsSkippedOrClosed: number;
  upsertedCount: number;
  modifiedCount: number;
  closedPastDeadlineCount: number;
  prunedOldClosedCount: number;
  durationMs: number;
}

/**
 * Constant-memory streaming SAM.gov ContractOpportunitiesFullCSV sync:
 * - Acquires distributed MongoDB lock to prevent overlapping CSV streams.
 * - Decodes Windows-1252 chunks on the fly without retaining raw CSV blobs.
 * - Tracks tiny Sol# amendment metadata (~80B/entry) and flushes 500-doc bulkWrite
 *   batches while streaming, yielding periodically so live HTTP visitors never stall.
 * - Closes past-deadline RFPs and prunes closed notices older than 30 days.
 */
export async function syncSamRfpsFromFeed(options?: {
  dryRun?: boolean;
  csvUrl?: string;
  closedRetentionDays?: number;
}): Promise<SamRfpSyncResult> {
  const startedAt = Date.now();
  const dryRun = Boolean(options?.dryRun);
  const csvUrl = options?.csvUrl?.trim() || SAM_CONTRACT_OPPS_CSV_URL;
  const retentionDays =
    options?.closedRetentionDays ?? DEFAULT_CLOSED_RETENTION_DAYS;
  const now = new Date();

  await connectToDatabase();

  const lock = await acquireSourceLock({
    sourceKey: "sam_rfp_csv_sync",
    category: "rfps",
    dryRun,
  });

  if (!lock.acquired) {
    return {
      dryRun,
      skippedAlreadyRunning: true,
      csvRowsScanned: 0,
      filteredOpenCandidates: 0,
      dedupedWinnersWritten: 0,
      supersededAmendmentsSkippedOrClosed: 0,
      upsertedCount: 0,
      modifiedCount: 0,
      closedPastDeadlineCount: 0,
      prunedOldClosedCount: 0,
      durationMs: Date.now() - startedAt,
    };
  }

  let csvRowsScanned = 0;
  let filteredOpenCandidates = 0;
  let dedupedWinnersWritten = 0;
  let upsertedCount = 0;
  let modifiedCount = 0;
  let closedPastDeadlineCount = 0;
  let prunedOldClosedCount = 0;
  let supersededAmendmentsCount = 0;

  try {
    if (!dryRun) {
      await RfpModel.syncIndexes();
    }

    const response = await fetch(csvUrl, {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        Accept: "text/csv,application/octet-stream,*/*",
      },
    });

    if (!response.ok || !response.body) {
      throw new Error(
        `Failed to fetch SAM.gov CSV feed: HTTP ${response.status} ${response.statusText}`
      );
    }

    const seenBySol = new Map<string, AmendmentTrackerEntry>();
    const supersededNoticeIds = new Set<string>();
    const pendingByNoticeId = new Map<string, NormalizedRfpPayload>();

    const webBody = response.body as unknown as NodeWebReadableStream<Uint8Array>;
    const nodeStream = Readable.fromWeb(webBody);
    const win1252Transform = createWindows1252Transform();
    const csvParser = parse({
      columns: true,
      bom: true,
      relax_quotes: true,
      relax_column_count: true,
      skip_empty_lines: true,
      trim: true,
    });

    nodeStream.on("error", (err) => {
      win1252Transform.destroy(err);
    });
    win1252Transform.on("error", (err) => {
      csvParser.destroy(err);
    });

    nodeStream.pipe(win1252Transform).pipe(csvParser);

    for await (const rawRow of csvParser) {
      const row = rawRow as Record<string, string | undefined>;
      csvRowsScanned++;

      if (csvRowsScanned % EVENT_LOOP_YIELD_EVERY_ROWS === 0) {
        await yieldEventLoop();
      }

      if (!isCsvRowActive(row.Active)) continue;

      const noticeType = normalizeCsvNoticeType(
        row.Type ?? "",
        row.BaseType ?? ""
      );
      if (!noticeType) continue;

      const responseDeadline = parseSamDate(row.ResponseDeadLine);
      if (!responseDeadline || responseDeadline.getTime() <= now.getTime()) {
        continue;
      }

      const noticeId = cleanText(row.NoticeId);
      const title = cleanText(row.Title, 400);
      if (!noticeId || !title) continue;

      filteredOpenCandidates++;

      const solicitationNumber = cleanText(row["Sol#"], 120);
      const postedDate = parseSamDate(row.PostedDate);
      const normSol = normalizeSolNumberKey(solicitationNumber);
      const isMeaningfulSol =
        normSol.length >= 4 && !["NONE", "TBD", "UNKNOWN"].includes(normSol);

      const meta: AmendmentTrackerEntry = {
        noticeId,
        solicitationNumber,
        postedMs: postedDate?.getTime() ?? 0,
        priority: NOTICE_TYPE_PRIORITY[noticeType] ?? 0,
        deadlineMs: responseDeadline.getTime(),
      };

      if (isMeaningfulSol) {
        const existingMeta = seenBySol.get(normSol);
        if (existingMeta) {
          if (!shouldReplaceAmendmentMeta(existingMeta, meta)) {
            supersededAmendmentsCount++;
            continue;
          }
          // New row beats previously seen amendment: discard unsent old batch entry or mark old DB row superseded
          pendingByNoticeId.delete(existingMeta.noticeId);
          supersededNoticeIds.add(existingMeta.noticeId);
          supersededAmendmentsCount++;
        }
        seenBySol.set(normSol, meta);
      }

      const naicsCode = cleanText(row.NaicsCode, 20);
      const { popState, stateName } = resolveRfpState(row.PopState);
      const samUrl =
        cleanText(row.Link, 400) ||
        `https://sam.gov/opp/${encodeURIComponent(noticeId)}/view`;

      const payload: NormalizedRfpPayload = {
        noticeId,
        solicitationNumber,
        title,
        slug: buildRfpSlug(title, noticeId),
        overview: capRfpOverview(row.Description, 1200),
        agency: cleanText(row["Department/Ind.Agency"], 200),
        subTier: cleanText(row["Sub-Tier"], 200),
        office: cleanText(row.Office, 200),
        noticeType,
        naicsCode,
        industryCategory: mapRfpIndustryCategory(naicsCode, title),
        setAsideCode: cleanText(row.SetASideCode, 40),
        setAside: cleanText(row.SetASide, 200),
        popCity: cleanText(row.PopCity, 120),
        popState,
        stateName,
        popZip: cleanText(row.PopZip, 20),
        postedDate,
        responseDeadline,
        status: "open",
        primaryContact: {
          name: cleanText(row.PrimaryContactFullname, 240),
          email: cleanText(row.PrimaryContactEmail, 160),
          phone: cleanText(row.PrimaryContactPhone, 60),
        },
        samUrl,
        source: "sam.gov",
      };

      pendingByNoticeId.set(noticeId, payload);

      if (pendingByNoticeId.size >= SYNC_BATCH_SIZE) {
        const batch = Array.from(pendingByNoticeId.values());
        pendingByNoticeId.clear();
        dedupedWinnersWritten += batch.length;

        if (!dryRun) {
          const res = await flushUpsertBatch(batch);
          upsertedCount += res.upserted;
          modifiedCount += res.modified;
        }
        await yieldEventLoop();
      }
    }

    if (pendingByNoticeId.size > 0) {
      const batch = Array.from(pendingByNoticeId.values());
      pendingByNoticeId.clear();
      dedupedWinnersWritten += batch.length;

      if (!dryRun) {
        const res = await flushUpsertBatch(batch);
        upsertedCount += res.upserted;
        modifiedCount += res.modified;
      }
    }

    if (!dryRun) {
      const lifecycle = await finalizeRfpLifecycle({
        supersededNoticeIds,
        seenBySol,
        now,
        retentionDays,
      });
      closedPastDeadlineCount = lifecycle.closedPastDeadlineCount;
      prunedOldClosedCount = lifecycle.prunedOldClosedCount;
    }

    await finalizeSourceRun({
      runId: lock.runId,
      result: {
        sourceKey: "sam_rfp_csv_sync",
        dryRun,
        status: "completed",
        fetchedCount: csvRowsScanned,
        insertedCount: upsertedCount,
        updatedCount: modifiedCount + closedPastDeadlineCount,
        unchangedSkipped: Math.max(
          0,
          dedupedWinnersWritten - upsertedCount - modifiedCount
        ),
        needsReviewCount: 0,
        quarantinedCount: 0,
        errors: [],
        durationMs: Date.now() - startedAt,
      },
    });

    return {
      dryRun,
      skippedAlreadyRunning: false,
      csvRowsScanned,
      filteredOpenCandidates,
      dedupedWinnersWritten,
      supersededAmendmentsSkippedOrClosed: supersededAmendmentsCount,
      upsertedCount,
      modifiedCount,
      closedPastDeadlineCount,
      prunedOldClosedCount,
      durationMs: Date.now() - startedAt,
    };
  } catch (err) {
    await finalizeSourceRun({
      runId: lock.runId,
      result: {
        sourceKey: "sam_rfp_csv_sync",
        dryRun,
        status: "failed",
        fetchedCount: csvRowsScanned,
        insertedCount: upsertedCount,
        updatedCount: modifiedCount,
        unchangedSkipped: 0,
        needsReviewCount: 0,
        quarantinedCount: 1,
        errors: [
          {
            externalId: "sam_rfp_csv_sync",
            fieldPath: "stream",
            reason: err instanceof Error ? err.message : String(err),
          },
        ],
        durationMs: Date.now() - startedAt,
      },
    }).catch(() => undefined);
    throw err;
  }
}

interface SamApiV2Record {
  noticeId?: string;
  title?: string;
  solicitationNumber?: string;
  fullParentPathName?: string;
  postedDate?: string;
  type?: string;
  baseType?: string;
  typeOfSetAside?: string | null;
  typeOfSetAsideDescription?: string | null;
  responseDeadLine?: string | null;
  naicsCode?: string | null;
  active?: string;
  uiLink?: string | null;
  placeOfPerformance?: {
    city?: { name?: string | null } | null;
    state?: { code?: string | null; name?: string | null } | null;
    zip?: string | null;
  } | null;
  officeAddress?: {
    city?: string | null;
    state?: string | null;
    zipcode?: string | null;
  } | null;
  pointOfContact?: Array<{
    type?: string;
    fullName?: string | null;
    email?: string | null;
    phone?: string | null;
  }> | null;
}

interface SamApiV2Response {
  totalRecords?: number;
  opportunitiesData?: SamApiV2Record[];
}

function formatSamApiDateMmDdYyyy(date: Date): string {
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(date.getUTCDate()).padStart(2, "0");
  const yyyy = String(date.getUTCFullYear());
  return `${mm}/${dd}/${yyyy}`;
}

function splitParentHierarchy(raw: string | undefined): {
  agency: string;
  subTier: string;
  office: string;
} {
  const parts = cleanText(raw)
    .split(".")
    .map((p) => p.trim())
    .filter(Boolean);
  const agency = (parts[0] ?? "").slice(0, 200);
  const subTier = (parts[1] ?? "").slice(0, 200);
  const office = (parts.slice(2).join(" · ") || parts[parts.length - 1] || "").slice(
    0,
    200
  );
  return { agency, subTier, office };
}

async function fetchSamApiJsonWithRetry(url: string): Promise<SamApiV2Response> {
  const maxAttempts = 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const res = await fetch(url, {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(45_000),
    });

    if (res.ok) {
      return (await res.json()) as SamApiV2Response;
    }

    if (res.status === 429) {
      const rawBody = await res.text().catch(() => "");
      let nextAccessTime: string | undefined;
      let isDailyQuota = false;

      if (rawBody) {
        try {
          const parsed = JSON.parse(rawBody) as {
            code?: string;
            description?: string;
            message?: string;
            nextAccessTime?: string;
          };
          nextAccessTime = parsed.nextAccessTime;
          const combined = `${parsed.code ?? ""} ${parsed.message ?? ""} ${parsed.description ?? ""}`.toLowerCase();
          isDailyQuota =
            parsed.code === "900804" ||
            combined.includes("exceeded your quota") ||
            Boolean(parsed.nextAccessTime);
        } catch {
          isDailyQuota = rawBody.toLowerCase().includes("exceeded your quota");
        }
      }

      const retryAfterHeader = res.headers.get("retry-after")?.trim() ?? "";
      const retryAfterSec = Number(retryAfterHeader);
      const isShortRetryAfter =
        Number.isFinite(retryAfterSec) && retryAfterSec > 0 && retryAfterSec <= 15;

      if (isDailyQuota || !isShortRetryAfter || attempt >= maxAttempts) {
        const resetInfo = nextAccessTime
          ? ` (next access: ${nextAccessTime})`
          : retryAfterHeader
            ? ` (retry-after: ${retryAfterHeader})`
            : "";
        throw new Error(
          `SAM.gov API v2 daily quota exceeded${resetInfo}. Use Full CSV Sync instead or retry after quota reset.`
        );
      }

      await new Promise((resolve) => setTimeout(resolve, retryAfterSec * 1000));
      continue;
    }

    if (res.status >= 500 && attempt < maxAttempts) {
      const retryAfterSec = Number(res.headers.get("retry-after"));
      const delayMs =
        Number.isFinite(retryAfterSec) && retryAfterSec > 0
          ? Math.min(15_000, retryAfterSec * 1000)
          : 1500 * attempt;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      continue;
    }

    throw new Error(
      `SAM.gov Opportunities v2 API HTTP ${res.status} ${res.statusText}`
    );
  }
  throw new Error("SAM.gov Opportunities v2 API retry limit exceeded.");
}

/**
 * Fast incremental SAM.gov Opportunities v2 API sync (default last 7 days, ptype=o,k,p,r).
 * Finishes in seconds with minimal memory while preserving richer existing CSV/JSONL overviews
 * via $setOnInsert.
 */
export async function syncSamRfpsViaApi(options?: {
  dryRun?: boolean;
  lookbackDays?: number;
  maxPages?: number;
  closedRetentionDays?: number;
}): Promise<SamRfpSyncResult> {
  const startedAt = Date.now();
  const dryRun = Boolean(options?.dryRun);
  const lookbackDays = Math.min(30, Math.max(1, options?.lookbackDays ?? 7));
  const maxPages = Math.min(10, Math.max(1, options?.maxPages ?? 2));
  const retentionDays =
    options?.closedRetentionDays ?? DEFAULT_CLOSED_RETENTION_DAYS;
  const now = new Date();

  const apiKey = process.env.SAM_GOV_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "SAM_GOV_API_KEY is not configured in environment variables."
    );
  }

  await connectToDatabase();

  const lock = await acquireSourceLock({
    sourceKey: "sam_rfp_csv_sync",
    category: "rfps",
    dryRun,
  });

  if (!lock.acquired) {
    return {
      dryRun,
      skippedAlreadyRunning: true,
      csvRowsScanned: 0,
      filteredOpenCandidates: 0,
      dedupedWinnersWritten: 0,
      supersededAmendmentsSkippedOrClosed: 0,
      upsertedCount: 0,
      modifiedCount: 0,
      closedPastDeadlineCount: 0,
      prunedOldClosedCount: 0,
      durationMs: Date.now() - startedAt,
    };
  }

  let scannedCount = 0;
  let filteredOpenCandidates = 0;
  let dedupedWinnersWritten = 0;
  let upsertedCount = 0;
  let modifiedCount = 0;
  let closedPastDeadlineCount = 0;
  let prunedOldClosedCount = 0;
  let supersededAmendmentsCount = 0;

  try {
    if (!dryRun) {
      await RfpModel.syncIndexes();
    }

    const fromDate = new Date(now.getTime() - lookbackDays * 86_400_000);
    const postedFrom = formatSamApiDateMmDdYyyy(fromDate);
    const postedTo = formatSamApiDateMmDdYyyy(now);

    const seenBySol = new Map<string, AmendmentTrackerEntry>();
    const supersededNoticeIds = new Set<string>();
    const pendingByNoticeId = new Map<string, NormalizedRfpPayload>();

    const PAGE_LIMIT = 1000;

    for (let page = 0; page < maxPages; page++) {
      const url = new URL(SAM_OPPS_V2_API_URL);
      url.searchParams.set("api_key", apiKey);
      url.searchParams.set("postedFrom", postedFrom);
      url.searchParams.set("postedTo", postedTo);
      url.searchParams.set("ptype", "o,k,p,r");
      url.searchParams.set("limit", String(PAGE_LIMIT));
      url.searchParams.set("offset", String(page));

      if (page > 0) {
        await new Promise((resolve) => setTimeout(resolve, 650));
      }

      const data = await fetchSamApiJsonWithRetry(url.toString());
      const rows = data.opportunitiesData ?? [];
      if (rows.length === 0) break;

      for (const row of rows) {
        scannedCount += 1;
        if (!isCsvRowActive(row.active)) continue;

        const noticeType = normalizeCsvNoticeType(
          row.type ?? "",
          row.baseType ?? ""
        );
        if (!noticeType) continue;

        const responseDeadline = parseSamDate(row.responseDeadLine);
        if (!responseDeadline || responseDeadline.getTime() <= now.getTime()) {
          continue;
        }

        const noticeId = cleanText(row.noticeId);
        const title = cleanText(row.title, 400);
        if (!noticeId || !title) continue;

        filteredOpenCandidates += 1;

        const solicitationNumber = cleanText(row.solicitationNumber, 120);
        const postedDate = parseSamDate(row.postedDate);
        const normSol = normalizeSolNumberKey(solicitationNumber);
        const isMeaningfulSol =
          normSol.length >= 4 && !["NONE", "TBD", "UNKNOWN"].includes(normSol);

        const meta: AmendmentTrackerEntry = {
          noticeId,
          solicitationNumber,
          postedMs: postedDate?.getTime() ?? 0,
          priority: NOTICE_TYPE_PRIORITY[noticeType] ?? 0,
          deadlineMs: responseDeadline.getTime(),
        };

        if (isMeaningfulSol) {
          const existingMeta = seenBySol.get(normSol);
          if (existingMeta) {
            if (!shouldReplaceAmendmentMeta(existingMeta, meta)) {
              supersededAmendmentsCount += 1;
              continue;
            }
            pendingByNoticeId.delete(existingMeta.noticeId);
            supersededNoticeIds.add(existingMeta.noticeId);
            supersededAmendmentsCount += 1;
          }
          seenBySol.set(normSol, meta);
        }

        const { agency, subTier, office } = splitParentHierarchy(
          row.fullParentPathName
        );
        const naicsCode = cleanText(row.naicsCode, 20);
        const rawState =
          row.placeOfPerformance?.state?.code ??
          row.officeAddress?.state ??
          "";
        const rawCity =
          row.placeOfPerformance?.city?.name ?? row.officeAddress?.city ?? "";
        const rawZip =
          row.placeOfPerformance?.zip ?? row.officeAddress?.zipcode ?? "";
        const { popState, stateName } = resolveRfpState(rawState);

        const primaryPoc =
          row.pointOfContact?.find((p) => p.type === "primary") ??
          row.pointOfContact?.[0];

        const fallbackOverview = capRfpOverview(
          `${noticeType} issued by ${agency || "U.S. Federal Government"}${office ? ` (${office})` : ""}${naicsCode ? ` · NAICS ${naicsCode}` : ""}. Open the official SAM.gov notice link to view the full Statement of Work and solicitation attachments.`,
          1200
        );

        const payload: NormalizedRfpPayload = {
          noticeId,
          solicitationNumber,
          title,
          slug: buildRfpSlug(title, noticeId),
          overview: fallbackOverview,
          agency,
          subTier,
          office,
          noticeType,
          naicsCode,
          industryCategory: mapRfpIndustryCategory(naicsCode, title),
          setAsideCode: cleanText(row.typeOfSetAside, 40),
          setAside: cleanText(row.typeOfSetAsideDescription, 200),
          popCity: cleanText(rawCity, 120),
          popState,
          stateName,
          popZip: cleanText(rawZip, 20),
          postedDate,
          responseDeadline,
          status: "open",
          primaryContact: {
            name: cleanText(primaryPoc?.fullName, 240),
            email: cleanText(primaryPoc?.email, 160),
            phone: cleanText(primaryPoc?.phone, 60),
          },
          samUrl:
            cleanText(row.uiLink, 400) ||
            `https://sam.gov/opp/${encodeURIComponent(noticeId)}/view`,
          source: "sam.gov",
        };

        pendingByNoticeId.set(noticeId, payload);

        if (pendingByNoticeId.size >= SYNC_BATCH_SIZE) {
          const batch = Array.from(pendingByNoticeId.values());
          pendingByNoticeId.clear();
          dedupedWinnersWritten += batch.length;
          if (!dryRun) {
            const batchRes = await flushUpsertBatch(batch, true);
            upsertedCount += batchRes.upserted;
            modifiedCount += batchRes.modified;
          }
        }
      }

      const totalRecords = Number(data.totalRecords ?? 0);
      if ((page + 1) * PAGE_LIMIT >= totalRecords || rows.length < PAGE_LIMIT) {
        break;
      }
    }

    if (pendingByNoticeId.size > 0) {
      const batch = Array.from(pendingByNoticeId.values());
      pendingByNoticeId.clear();
      dedupedWinnersWritten += batch.length;
      if (!dryRun) {
        const batchRes = await flushUpsertBatch(batch, true);
        upsertedCount += batchRes.upserted;
        modifiedCount += batchRes.modified;
      }
    }

    if (!dryRun) {
      const lifecycle = await finalizeRfpLifecycle({
        supersededNoticeIds,
        seenBySol,
        now,
        retentionDays,
      });
      closedPastDeadlineCount = lifecycle.closedPastDeadlineCount;
      prunedOldClosedCount = lifecycle.prunedOldClosedCount;
    }

    await finalizeSourceRun({
      runId: lock.runId,
      result: {
        sourceKey: "sam_rfp_csv_sync",
        dryRun,
        status: "completed",
        fetchedCount: scannedCount,
        insertedCount: upsertedCount,
        updatedCount: modifiedCount + closedPastDeadlineCount,
        unchangedSkipped: Math.max(
          0,
          dedupedWinnersWritten - upsertedCount - modifiedCount
        ),
        needsReviewCount: 0,
        quarantinedCount: 0,
        errors: [],
        durationMs: Date.now() - startedAt,
      },
    });

    return {
      dryRun,
      skippedAlreadyRunning: false,
      csvRowsScanned: scannedCount,
      filteredOpenCandidates,
      dedupedWinnersWritten,
      supersededAmendmentsSkippedOrClosed: supersededAmendmentsCount,
      upsertedCount,
      modifiedCount,
      closedPastDeadlineCount,
      prunedOldClosedCount,
      durationMs: Date.now() - startedAt,
    };
  } catch (err) {
    await finalizeSourceRun({
      runId: lock.runId,
      result: {
        sourceKey: "sam_rfp_csv_sync",
        dryRun,
        status: "failed",
        fetchedCount: scannedCount,
        insertedCount: upsertedCount,
        updatedCount: modifiedCount,
        unchangedSkipped: 0,
        needsReviewCount: 0,
        quarantinedCount: 1,
        errors: [
          {
            externalId: "sam_rfp_api_sync",
            fieldPath: "api",
            reason: err instanceof Error ? err.message : String(err),
          },
        ],
        durationMs: Date.now() - startedAt,
      },
    }).catch(() => undefined);
    throw err;
  }
}
