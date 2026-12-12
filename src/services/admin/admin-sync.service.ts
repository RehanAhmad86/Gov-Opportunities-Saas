import mongoose from "mongoose";
import { CATEGORY_REGISTRY } from "@/config/categories/category-registry";
import { connectToDatabase } from "@/lib/db/mongodb";
import { IngestionRunModel } from "@/models/IngestionRun";
import { OpportunityModel } from "@/models/Opportunity";
import { GlobalFundingOpportunityModel } from "@/models/GlobalFundingOpportunity";
import { ResearchOpportunityModel } from "@/models/ResearchOpportunity";
import { RfpModel } from "@/models/Rfp";
import { ServiceProviderModel } from "@/models/ServiceProvider";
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
  syncSamRfpsViaApi,
  type SamRfpSyncResult,
} from "@/services/rfps/sam-rfp-sync.service";
import {
  runUniversalCatchAllSweep,
  type UniversalCatchAllSweepResult,
} from "@/services/ingestion/connectors/universal/universal-grants-sweep.adapter";
import {
  syncCaliforniaGrantsPortal,
  type CaliforniaGrantsSyncResult,
} from "@/services/ingestion/connectors/universal/california-grants.adapter";
import {
  syncOpenDataStatePortals,
  type StateOpenDataSyncResult,
} from "@/services/ingestion/connectors/universal/state-open-data-grants.adapter";
import {
  syncUsaspendingRecompeteRadar,
  type UsaspendingRecompeteSyncResult,
} from "@/services/rfps/usaspending-recompete.service";
import {
  sync50StateFoundations,
  type ProPublica50StateSyncResult,
} from "@/services/ingestion/connectors/cat-11/propublica-foundations.adapter";
import {
  syncFederalPrizeChallenges,
  type FederalChallengesSyncResult,
} from "@/services/ingestion/connectors/universal/federal-challenges.adapter";
import {
  syncActiveResearchOpportunities,
  type ResearchSyncResult,
} from "@/services/research/research-sync.service";
import {
  syncActiveGlobalFunding,
  type GlobalFundingSyncResult,
} from "@/services/global-funding/global-funding-sync.service";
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
  universal: {
    catchAllGeneralCount: number;
    isRunning: boolean;
    lastRun: AdminIngestionRunSummaryDTO | null;
  };
  stateGrants: {
    totalCaPortal: number;
    totalOpenDataStates: number;
    isRunning: boolean;
    lastRun: AdminIngestionRunSummaryDTO | null;
  };
  usaspendingRecompetes: {
    totalOpen: number;
    isRunning: boolean;
    lastRun: AdminIngestionRunSummaryDTO | null;
  };
  foundations: {
    totalProviders: number;
    totalFoundationOpps: number;
    isRunning: boolean;
    lastRun: AdminIngestionRunSummaryDTO | null;
  };
  challenges: {
    totalActive: number;
    isRunning: boolean;
    lastRun: AdminIngestionRunSummaryDTO | null;
  };
  research: {
    totalActive: number;
    openCount: number;
    forecastedCount: number;
    isRunning: boolean;
    lastRun: AdminIngestionRunSummaryDTO | null;
  };
  globalFunding: {
    totalActive: number;
    openCount: number;
    pipelineCount: number;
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
    catchAllGeneralCount,
    totalCaPortal,
    totalOpenDataStates,
    rfpTotal,
    rfpOpen,
    rfpClosed,
    recompeteOpen,
    foundationProvidersCount,
    foundationOppsCount,
    challengesActiveCount,
    researchOpenCount,
    researchForecastedCount,
    gfOpenCount,
    gfPipelineCount,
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
    OpportunityModel.countDocuments({
      primaryCategory: "17",
      subsection: "general_federal_other_grants",
    }),
    OpportunityModel.countDocuments({
      sourceKey: "ca_grants_portal_state",
    }),
    OpportunityModel.countDocuments({
      sourceKey: "state_open_data_ny_md_or",
    }),
    RfpModel.countDocuments({}),
    RfpModel.countDocuments({ status: "open" }),
    RfpModel.countDocuments({ status: "closed" }),
    RfpModel.countDocuments({ source: "usaspending.gov", status: "open" }),
    ServiceProviderModel.countDocuments({
      sourceKey: "cat11_providers",
      externalId: /^pp990-/,
    }),
    OpportunityModel.countDocuments({
      sourceKey: "cat11_providers",
      subsection: "foundation_direct_opportunities",
    }),
    OpportunityModel.countDocuments({
      sourceKey: "gsa_federal_challenges",
      status: { $ne: "closed" },
    }),
    ResearchOpportunityModel.countDocuments({
      opportunityStatus: "open",
    }),
    ResearchOpportunityModel.countDocuments({
      opportunityStatus: "forecasted",
    }),
    GlobalFundingOpportunityModel.countDocuments({
      fundingStatus: "open",
    }),
    GlobalFundingOpportunityModel.countDocuments({
      fundingStatus: "pipeline",
    }),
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
  let universalRunning = false;
  let stateGrantsRunning = false;
  let recompeteRunning = false;
  let foundationsRunning = false;
  let challengesRunning = false;
  let researchRunning = false;
  let globalFundingRunning = false;
  for (const lock of activeLocksRaw as Array<Record<string, unknown>>) {
    const cat = String(lock.category ?? "");
    const sk = String(lock.sourceKey ?? "");
    if (cat === "rfps" || sk === "sam_rfp_csv_sync") {
      rfpRunning = true;
    } else if (
      cat === "rfps_recompete" ||
      sk === "usaspending_recompete_radar"
    ) {
      recompeteRunning = true;
    } else if (
      cat === "foundations_990" ||
      sk === "propublica_foundations_50states"
    ) {
      foundationsRunning = true;
    } else if (
      cat === "federal_challenges" ||
      sk === "gsa_federal_challenges"
    ) {
      challengesRunning = true;
    } else if (
      cat === "research_academic" ||
      sk === "research_active_sync"
    ) {
      researchRunning = true;
    } else if (
      cat === "global_funding" ||
      sk === "global_funding_active_sync"
    ) {
      globalFundingRunning = true;
    } else if (cat === "universal" || sk === "universal_catchall_sweep") {
      universalRunning = true;
    } else if (
      cat === "state_grants" ||
      cat === "state_open_data" ||
      sk === "ca_grants_portal_state" ||
      sk === "state_open_data_ny_md_or"
    ) {
      stateGrantsRunning = true;
    } else if (cat) {
      runningByCat.add(cat);
    }
  }

  const latestRunByCat = new Map<string, AdminIngestionRunSummaryDTO>();
  let latestRfpRun: AdminIngestionRunSummaryDTO | null = null;
  let latestUniversalRun: AdminIngestionRunSummaryDTO | null = null;
  let latestStateGrantsRun: AdminIngestionRunSummaryDTO | null = null;
  let latestRecompeteRun: AdminIngestionRunSummaryDTO | null = null;
  let latestFoundationsRun: AdminIngestionRunSummaryDTO | null = null;
  let latestChallengesRun: AdminIngestionRunSummaryDTO | null = null;
  let latestResearchRun: AdminIngestionRunSummaryDTO | null = null;
  let latestGlobalFundingRun: AdminIngestionRunSummaryDTO | null = null;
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
    if (
      (cat === "rfps_recompete" ||
        sourceKey === "usaspending_recompete_radar") &&
      !latestRecompeteRun
    ) {
      latestRecompeteRun = serializeRun(rawRun);
      continue;
    }
    if (
      (cat === "foundations_990" ||
        sourceKey === "propublica_foundations_50states") &&
      !latestFoundationsRun
    ) {
      latestFoundationsRun = serializeRun(rawRun);
      continue;
    }
    if (
      (cat === "federal_challenges" ||
        sourceKey === "gsa_federal_challenges") &&
      !latestChallengesRun
    ) {
      latestChallengesRun = serializeRun(rawRun);
      continue;
    }
    if (
      (cat === "research_academic" ||
        sourceKey === "research_active_sync") &&
      !latestResearchRun
    ) {
      latestResearchRun = serializeRun(rawRun);
      continue;
    }
    if (
      (cat === "global_funding" ||
        sourceKey === "global_funding_active_sync") &&
      !latestGlobalFundingRun
    ) {
      latestGlobalFundingRun = serializeRun(rawRun);
      continue;
    }
    if (
      (cat === "universal" || sourceKey === "universal_catchall_sweep") &&
      !latestUniversalRun
    ) {
      latestUniversalRun = serializeRun(rawRun);
      continue;
    }
    if (
      (cat === "state_grants" ||
        cat === "state_open_data" ||
        sourceKey === "ca_grants_portal_state" ||
        sourceKey === "state_open_data_ny_md_or") &&
      !latestStateGrantsRun
    ) {
      latestStateGrantsRun = serializeRun(rawRun);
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
    universal: {
      catchAllGeneralCount,
      isRunning: universalRunning,
      lastRun: latestUniversalRun,
    },
    stateGrants: {
      totalCaPortal,
      totalOpenDataStates,
      isRunning: stateGrantsRunning,
      lastRun: latestStateGrantsRun,
    },
    usaspendingRecompetes: {
      totalOpen: recompeteOpen,
      isRunning: recompeteRunning,
      lastRun: latestRecompeteRun,
    },
    foundations: {
      totalProviders: foundationProvidersCount,
      totalFoundationOpps: foundationOppsCount,
      isRunning: foundationsRunning,
      lastRun: latestFoundationsRun,
    },
    challenges: {
      totalActive: challengesActiveCount,
      isRunning: challengesRunning,
      lastRun: latestChallengesRun,
    },
    research: {
      totalActive: researchOpenCount + researchForecastedCount,
      openCount: researchOpenCount,
      forecastedCount: researchForecastedCount,
      isRunning: researchRunning,
      lastRun: latestResearchRun,
    },
    globalFunding: {
      totalActive: gfOpenCount + gfPipelineCount,
      openCount: gfOpenCount,
      pipelineCount: gfPipelineCount,
      isRunning: globalFundingRunning,
      lastRun: latestGlobalFundingRun,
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
  mode?: "api" | "csv";
  lookbackDays?: number;
}): Promise<SamRfpSyncResult> {
  if (params?.mode === "csv") {
    return syncSamRfpsFromFeed({ dryRun: Boolean(params.dryRun) });
  }
  return syncSamRfpsViaApi({
    dryRun: Boolean(params?.dryRun),
    lookbackDays: params?.lookbackDays ?? 7,
  });
}

export async function runAdminUniversalSweep(params?: {
  dryRun?: boolean;
  includeGrantsGov?: boolean;
  includeSamAln?: boolean;
}): Promise<UniversalCatchAllSweepResult> {
  return runUniversalCatchAllSweep({
    dryRun: Boolean(params?.dryRun),
    includeGrantsGov: params?.includeGrantsGov !== false,
    includeSamAln: params?.includeSamAln !== false,
    maxNewGrantsGov: 150,
    maxNewSamAln: 300,
  });
}

export interface CombinedStateGrantsSyncResult {
  dryRun: boolean;
  scope: "all" | "ca" | "open_data";
  skippedAlreadyRunning: boolean;
  activeOrForecastedCount: number;
  openDataDiscoveredCount: number;
  insertedCount: number;
  updatedCount: number;
  closedMarkedCount: number;
  durationMs: number;
  ca: CaliforniaGrantsSyncResult | null;
  openData: StateOpenDataSyncResult | null;
}

export async function runAdminStateGrantsSync(params?: {
  dryRun?: boolean;
  scope?: "all" | "ca" | "open_data";
}): Promise<CombinedStateGrantsSyncResult> {
  const dryRun = Boolean(params?.dryRun);
  const scope = params?.scope ?? "all";
  const startedAt = Date.now();

  const [ca, openData] = await Promise.all([
    scope === "open_data"
      ? Promise.resolve(null)
      : syncCaliforniaGrantsPortal({ dryRun }),
    scope === "ca"
      ? Promise.resolve(null)
      : syncOpenDataStatePortals({ dryRun }),
  ]);

  return {
    dryRun,
    scope,
    skippedAlreadyRunning:
      Boolean(ca?.skippedAlreadyRunning) &&
      Boolean(openData?.skippedAlreadyRunning),
    activeOrForecastedCount: ca?.activeOrForecastedCount ?? 0,
    openDataDiscoveredCount: openData?.programsDiscovered ?? 0,
    insertedCount: (ca?.insertedCount ?? 0) + (openData?.insertedCount ?? 0),
    updatedCount: (ca?.updatedCount ?? 0) + (openData?.updatedCount ?? 0),
    closedMarkedCount: ca?.closedMarkedCount ?? 0,
    durationMs: Date.now() - startedAt,
    ca,
    openData,
  };
}

export async function runAdminRecompeteSync(params?: {
  dryRun?: boolean;
  minDaysOut?: number;
  maxDaysOut?: number;
  maxContracts?: number;
}): Promise<UsaspendingRecompeteSyncResult> {
  return syncUsaspendingRecompeteRadar({
    dryRun: Boolean(params?.dryRun),
    minDaysOut: params?.minDaysOut,
    maxDaysOut: params?.maxDaysOut,
    maxContracts: params?.maxContracts,
  });
}

export async function runAdminFoundationsSync(params?: {
  dryRun?: boolean;
  perStateLimit?: number;
  enrichLimit?: number;
}): Promise<ProPublica50StateSyncResult> {
  return sync50StateFoundations({
    dryRun: Boolean(params?.dryRun),
    perStateLimit: params?.perStateLimit,
    enrichLimit: params?.enrichLimit,
  });
}

export async function runAdminChallengesSync(params?: {
  dryRun?: boolean;
}): Promise<FederalChallengesSyncResult> {
  return syncFederalPrizeChallenges({
    dryRun: Boolean(params?.dryRun),
  });
}

export async function runAdminResearchSync(params?: {
  dryRun?: boolean;
}): Promise<ResearchSyncResult> {
  return syncActiveResearchOpportunities({
    dryRun: Boolean(params?.dryRun),
  });
}

export async function runAdminGlobalFundingSync(params?: {
  dryRun?: boolean;
}): Promise<GlobalFundingSyncResult> {
  return syncActiveGlobalFunding({
    dryRun: Boolean(params?.dryRun),
  });
}
