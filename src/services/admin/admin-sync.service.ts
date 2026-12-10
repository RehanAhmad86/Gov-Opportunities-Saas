import mongoose from "mongoose";
import { CATEGORY_REGISTRY } from "@/config/categories/category-registry";
import { connectToDatabase } from "@/lib/db/mongodb";
import { IngestionRunModel } from "@/models/IngestionRun";
import { OpportunityModel } from "@/models/Opportunity";
import { RfpModel } from "@/models/Rfp";
import { runCategory01Sync } from "@/services/ingestion/connectors/cat-01/run-cat01-sync";
import { runCategory02Sync } from "@/services/ingestion/connectors/cat-02/run-cat02-sync";
import { runCategory03Sync } from "@/services/ingestion/connectors/cat-03/run-cat03-sync";
import { runCategory04Sync } from "@/services/ingestion/connectors/cat-04/run-cat04-sync";
import { runCategory05Sync } from "@/services/ingestion/connectors/cat-05/run-cat05-sync";
import { runCategory06Sync } from "@/services/ingestion/connectors/cat-06/run-cat06-sync";
import { runCategory07Sync } from "@/services/ingestion/connectors/cat-07/run-cat07-sync";
import { runCategory08Sync } from "@/services/ingestion/connectors/cat-08/run-cat08-sync";
import { runCategory09Sync } from "@/services/ingestion/connectors/cat-09/run-cat09-sync";
import { runCategory10Sync } from "@/services/ingestion/connectors/cat-10/run-cat10-sync";
import { runCategory11Sync } from "@/services/ingestion/connectors/cat-11/run-cat11-sync";
import { runCategory12Sync } from "@/services/ingestion/connectors/cat-12/run-cat12-sync";
import { runCategory13Sync } from "@/services/ingestion/connectors/cat-13/run-cat13-sync";
import { runCategory14Sync } from "@/services/ingestion/connectors/cat-14/run-cat14-sync";
import { runCategory15Sync } from "@/services/ingestion/connectors/cat-15/run-cat15-sync";
import { runCategory16Sync } from "@/services/ingestion/connectors/cat-16/run-cat16-sync";
import { runCategory17Sync } from "@/services/ingestion/connectors/cat-17/run-cat17-sync";
import type { BatchNumber } from "@/services/ingestion/lib/run-category-sync";
import {
  syncSamRfpsFromFeed,
  type SamRfpSyncResult,
} from "@/services/rfps/sam-rfp-sync.service";
import type { SyncSourceResult } from "@/types/ingestion";

type CategoryRunnerFn = (options: {
  dryRun?: boolean;
  sourceFilter?: string;
  batchFilter?: BatchNumber;
}) => Promise<SyncSourceResult[]>;

const CATEGORY_RUNNERS: Record<string, CategoryRunnerFn> = {
  "01": runCategory01Sync,
  "02": runCategory02Sync,
  "03": runCategory03Sync,
  "04": runCategory04Sync,
  "05": runCategory05Sync,
  "06": runCategory06Sync,
  "07": runCategory07Sync,
  "08": runCategory08Sync,
  "09": runCategory09Sync,
  "10": runCategory10Sync,
  "11": runCategory11Sync,
  "12": runCategory12Sync,
  "13": runCategory13Sync,
  "14": runCategory14Sync,
  "15": runCategory15Sync,
  "16": runCategory16Sync,
  "17": runCategory17Sync,
};

export interface AdminIngestionRunSummaryDTO {
  runId: string;
  sourceKey: string;
  status: "running" | "completed" | "failed";
  startedAt: string;
  finishedAt: string | null;
  fetchedCount: number;
  insertedCount: number;
  updatedCount: number;
  quarantinedCount: number;
}

export interface AdminCategorySyncStatusDTO {
  code: string;
  moduleId: string;
  title: string;
  href: string;
  totalPrograms: number;
  activePrograms: number;
  isRunning: boolean;
  lastRun: AdminIngestionRunSummaryDTO | null;
}

export interface AdminSyncOverviewDTO {
  categories: AdminCategorySyncStatusDTO[];
  rfps: {
    total: number;
    open: number;
    closed: number;
    isRunning: boolean;
    lastRun: AdminIngestionRunSummaryDTO | null;
  };
  storage: {
    dataSizeMB: number;
    storageSizeMB: number;
    indexSizeMB: number;
    totalAllocatedMB: number;
    quotaMB: number;
    usagePercent: number;
  };
  generatedAt: string;
}

function serializeRun(
  doc: Record<string, unknown>
): AdminIngestionRunSummaryDTO {
  return {
    runId: String(doc.runId ?? ""),
    sourceKey: String(doc.sourceKey ?? ""),
    status: (doc.status as "running" | "completed" | "failed") || "completed",
    startedAt: doc.startedAt
      ? new Date(String(doc.startedAt)).toISOString()
      : new Date().toISOString(),
    finishedAt: doc.finishedAt
      ? new Date(String(doc.finishedAt)).toISOString()
      : null,
    fetchedCount: Number(doc.fetchedCount ?? 0),
    insertedCount: Number(doc.insertedCount ?? 0),
    updatedCount: Number(doc.updatedCount ?? 0),
    quarantinedCount: Number(doc.quarantinedCount ?? 0),
  };
}

export async function getAdminSyncOverview(): Promise<AdminSyncOverviewDTO> {
  await connectToDatabase();
  const db = mongoose.connection.db;

  const [
    catAgg,
    rfpTotal,
    rfpOpen,
    rfpClosed,
    recentRunsRaw,
    activeLocksRaw,
    dbStats,
  ] = await Promise.all([
    OpportunityModel.aggregate([
      {
        $group: {
          _id: "$primaryCategory",
          total: { $sum: 1 },
          active: {
            $sum: {
              $cond: [{ $ne: ["$status", "closed"] }, 1, 0],
            },
          },
        },
      },
    ]),
    RfpModel.countDocuments({}),
    RfpModel.countDocuments({ status: "open" }),
    RfpModel.countDocuments({ status: "closed" }),
    IngestionRunModel.find(
      { dryRun: false },
      {
        runId: 1,
        sourceKey: 1,
        category: 1,
        status: 1,
        startedAt: 1,
        finishedAt: 1,
        fetchedCount: 1,
        insertedCount: 1,
        updatedCount: 1,
        quarantinedCount: 1,
      }
    )
      .sort({ startedAt: -1 })
      .limit(250)
      .lean(),
    IngestionRunModel.find(
      { status: "running", dryRun: false, lockExpiresAt: { $gt: new Date() } },
      { category: 1, sourceKey: 1 }
    ).lean(),
    db ? db.stats() : Promise.resolve(null),
  ]);

  const countByCat = new Map<string, { total: number; active: number }>();
  for (const row of catAgg as Array<{
    _id: string;
    total: number;
    active: number;
  }>) {
    countByCat.set(String(row._id), {
      total: Number(row.total ?? 0),
      active: Number(row.active ?? 0),
    });
  }

  const runningByCat = new Set<string>();
  let rfpRunning = false;
  for (const lock of activeLocksRaw as Array<Record<string, unknown>>) {
    const cat = String(lock.category ?? "");
    if (cat === "rfps" || String(lock.sourceKey ?? "") === "sam_rfp_csv_sync") {
      rfpRunning = true;
    } else if (cat) {
      runningByCat.add(cat);
    }
  }

  const latestRunByCat = new Map<string, AdminIngestionRunSummaryDTO>();
  let latestRfpRun: AdminIngestionRunSummaryDTO | null = null;
  for (const rawRun of recentRunsRaw as Array<Record<string, unknown>>) {
    const cat = String(rawRun.category ?? "");
    const sourceKey = String(rawRun.sourceKey ?? "");
    if (
      (cat === "rfps" || sourceKey === "sam_rfp_csv_sync") &&
      !latestRfpRun
    ) {
      latestRfpRun = serializeRun(rawRun);
      continue;
    }
    if (cat && !latestRunByCat.has(cat)) {
      latestRunByCat.set(cat, serializeRun(rawRun));
    }
  }

  const categories: AdminCategorySyncStatusDTO[] = CATEGORY_REGISTRY.map(
    (cat) => {
      const counts = countByCat.get(cat.code) ?? { total: 0, active: 0 };
      return {
        code: cat.code,
        moduleId: cat.moduleId,
        title: cat.title,
        href: cat.href,
        totalPrograms: counts.total,
        activePrograms: counts.active,
        isRunning: runningByCat.has(cat.code),
        lastRun: latestRunByCat.get(cat.code) ?? null,
      };
    }
  );

  const mb = (bytes: unknown) =>
    Number((Number(bytes ?? 0) / 1_048_576).toFixed(2));
  const dataSizeMB = mb(dbStats?.dataSize);
  const storageSizeMB = mb(dbStats?.storageSize);
  const indexSizeMB = mb(dbStats?.indexSize);
  const totalAllocatedMB = Number((storageSizeMB + indexSizeMB).toFixed(2));
  const quotaMB = 512;
  const usagePercent = Number(
    Math.min(100, (totalAllocatedMB / quotaMB) * 100).toFixed(1)
  );

  return {
    categories,
    rfps: {
      total: rfpTotal,
      open: rfpOpen,
      closed: rfpClosed,
      isRunning: rfpRunning,
      lastRun: latestRfpRun,
    },
    storage: {
      dataSizeMB,
      storageSizeMB,
      indexSizeMB,
      totalAllocatedMB,
      quotaMB,
      usagePercent,
    },
    generatedAt: new Date().toISOString(),
  };
}

export function isValidCategoryCode(code: string): boolean {
  return Boolean(CATEGORY_RUNNERS[code]);
}

export async function runAdminCategorySync(params: {
  categoryCode: string;
  batch?: BatchNumber;
  dryRun?: boolean;
  sourceFilter?: string;
}): Promise<SyncSourceResult[]> {
  const runner = CATEGORY_RUNNERS[params.categoryCode];
  if (!runner) {
    throw new Error(`Unsupported category code: ${params.categoryCode}`);
  }
  await connectToDatabase();
  return runner({
    dryRun: Boolean(params.dryRun),
    batchFilter: params.batch,
    sourceFilter: params.sourceFilter,
  });
}

export async function runAdminRfpSync(params?: {
  dryRun?: boolean;
}): Promise<SamRfpSyncResult> {
  return syncSamRfpsFromFeed({ dryRun: Boolean(params?.dryRun) });
}
