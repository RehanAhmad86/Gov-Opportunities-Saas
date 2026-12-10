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
  batch: NormalizedRfpPayload[]
): Promise<{ upserted: number; modified: number }> {
  if (batch.length === 0) return { upserted: 0, modified: 0 };
  const bulkOps = batch.map((doc) => ({
    updateOne: {
      filter: { noticeId: doc.noticeId },
      update: { $set: doc },
      upsert: true,
    },
  }));
  const res = await RfpModel.bulkWrite(bulkOps, { ordered: false });
  return {
    upserted: res.upsertedCount ?? 0,
    modified: res.modifiedCount ?? 0,
  };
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
      // Close any superseded amendment noticeIds already persisted earlier in the stream or previous syncs
      const supersededList = Array.from(supersededNoticeIds);
      for (let i = 0; i < supersededList.length; i += SYNC_BATCH_SIZE) {
        const chunk = supersededList.slice(i, i + SYNC_BATCH_SIZE);
        await RfpModel.updateMany(
          { noticeId: { $in: chunk }, status: "open" },
          { $set: { status: "closed" } }
        );
      }

      // Close older open amendments in DB sharing the exact Solicitation # of a newer winner
      const winnerEntries = Array.from(seenBySol.values()).filter(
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

      // Mark past-deadline open RFPs as closed
      const closeRes = await RfpModel.updateMany(
        {
          status: "open",
          responseDeadline: { $ne: null, $lt: now },
        },
        { $set: { status: "closed" } }
      );
      closedPastDeadlineCount = closeRes.modifiedCount ?? 0;

      // Prune stale closed RFPs older than retention window to protect Atlas M0 512MB quota
      if (retentionDays > 0) {
        const cutoff = new Date(
          now.getTime() - retentionDays * 24 * 60 * 60 * 1000
        );
        const pruneRes = await RfpModel.deleteMany({
          status: "closed",
          responseDeadline: { $ne: null, $lt: cutoff },
        });
        prunedOldClosedCount = pruneRes.deletedCount ?? 0;
      }

      invalidateRfpQueryCaches();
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
