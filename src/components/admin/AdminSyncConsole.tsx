"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import {
  AlertCircleIcon,
  CalendarIcon,
  CheckCircleIcon,
  ExternalLinkIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import type {
  AdminCategorySyncStatusDTO,
  AdminSyncOverviewDTO,
} from "@/services/admin/admin-sync.service";

interface AdminSyncConsoleProps {
  initialOverview: AdminSyncOverviewDTO;
  adminEmail: string;
}

type QueueStatus = "idle" | "queued" | "running" | "done" | "error";

interface CategoryRunUiState {
  status: QueueStatus;
  detail: string;
}

interface ActivityLogItem {
  id: string;
  time: string;
  label: string;
  ok: boolean;
  summary: string;
}

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "Never";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Never";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
}

export default function AdminSyncConsole({
  initialOverview,
  adminEmail,
}: AdminSyncConsoleProps) {
  const [overview, setOverview] = useState<AdminSyncOverviewDTO>(initialOverview);
  const [dryRun, setDryRun] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [rfpSyncing, setRfpSyncing] = useState(false);
  const [rfpStatusMsg, setRfpStatusMsg] = useState<string | null>(null);

  const [universalSyncing, setUniversalSyncing] = useState(false);
  const [universalStatusMsg, setUniversalStatusMsg] = useState<string | null>(null);

  const [stateGrantsSyncing, setStateGrantsSyncing] = useState(false);
  const [stateGrantsMsg, setStateGrantsMsg] = useState<string | null>(null);

  const [recompeteSyncing, setRecompeteSyncing] = useState(false);
  const [recompeteMsg, setRecompeteMsg] = useState<string | null>(null);

  const [foundationsSyncing, setFoundationsSyncing] = useState(false);
  const [foundationsMsg, setFoundationsMsg] = useState<string | null>(null);

  const [challengesSyncing, setChallengesSyncing] = useState(false);
  const [challengesMsg, setChallengesMsg] = useState<string | null>(null);

  const [researchSyncing, setResearchSyncing] = useState(false);
  const [researchMsg, setResearchMsg] = useState<string | null>(null);

  const [gfSyncing, setGfSyncing] = useState(false);
  const [gfMsg, setGfMsg] = useState<string | null>(null);

  const [alertsSyncing, setAlertsSyncing] = useState(false);
  const [alertsStatusMsg, setAlertsStatusMsg] = useState<string | null>(null);

  const [queueActive, setQueueActive] = useState(false);
  const cancelQueueRef = useRef(false);
  const logSeqRef = useRef(0);

  const [catStates, setCatStates] = useState<Record<string, CategoryRunUiState>>(
    {}
  );
  const [logs, setLogs] = useState<ActivityLogItem[]>([]);

  const totalCatalogPrograms = overview.categories.reduce(
    (sum, c) => sum + c.totalPrograms,
    0
  );

  const pushLog = (label: string, ok: boolean, summary: string) => {
    logSeqRef.current += 1;
    const entry: ActivityLogItem = {
      id: `log-${logSeqRef.current}`,
      time: new Date().toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }),
      label,
      ok,
      summary,
    };
    setLogs((prev) => [entry, ...prev].slice(0, 30));
  };

  const refreshOverview = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/sync/status", { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as AdminSyncOverviewDTO & { ok?: boolean };
        setOverview({
          categories: json.categories,
          rfps: json.rfps,
          universal: json.universal,
          stateGrants: json.stateGrants,
          usaspendingRecompetes: json.usaspendingRecompetes,
          foundations: json.foundations,
          challenges: json.challenges,
          research: json.research,
          globalFunding: json.globalFunding,
          storage: json.storage,
          generatedAt: json.generatedAt,
        });
      }
    } catch (err) {
      console.error("[AdminSyncConsole] Refresh failed:", err);
    } finally {
      setRefreshing(false);
    }
  };

  const updateCatState = (code: string, state: CategoryRunUiState) => {
    setCatStates((prev) => ({ ...prev, [code]: state }));
  };

  const runCategoryBatches = async (
    cat: AdminCategorySyncStatusDTO,
    singleBatch?: 1 | 2 | 3 | 4
  ): Promise<boolean> => {
    const batches: Array<1 | 2 | 3 | 4> = singleBatch
      ? [singleBatch]
      : [1, 2, 3, 4];
    let totalInserted = 0;
    let totalUpdated = 0;
    let totalQuarantined = 0;

    for (const batchNum of batches) {
      if (cancelQueueRef.current) {
        updateCatState(cat.code, {
          status: "idle",
          detail: "Stopped before batch " + batchNum,
        });
        return false;
      }

      updateCatState(cat.code, {
        status: "running",
        detail: singleBatch
          ? `Running batch ${batchNum}...`
          : `Running batch ${batchNum}/4...`,
      });

      const res = await fetch("/api/admin/sync/category", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryCode: cat.code,
          batch: batchNum,
          dryRun,
        }),
      });

      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        results?: Array<{
          status: string;
          insertedCount: number;
          updatedCount: number;
          quarantinedCount: number;
        }>;
      };

      if (!res.ok || !json.ok) {
        const errText = json.error || `HTTP ${res.status}`;
        updateCatState(cat.code, { status: "error", detail: errText });
        pushLog(`Category ${cat.code} (${cat.title})`, false, errText);
        return false;
      }

      for (const r of json.results ?? []) {
        totalInserted += Number(r.insertedCount ?? 0);
        totalUpdated += Number(r.updatedCount ?? 0);
        totalQuarantined += Number(r.quarantinedCount ?? 0);
      }
    }

    const summary = `${dryRun ? "[Dry Run] " : ""}+${totalInserted} inserted, ${totalUpdated} updated${totalQuarantined > 0 ? `, ${totalQuarantined} quarantined` : ""}`;
    updateCatState(cat.code, { status: "done", detail: summary });
    pushLog(`Category ${cat.code} · ${cat.title}`, true, summary);
    return true;
  };

  const handleSyncSingleCategory = async (
    cat: AdminCategorySyncStatusDTO,
    singleBatch?: 1 | 2 | 3 | 4
  ) => {
    if (queueActive) return;
    cancelQueueRef.current = false;
    setQueueActive(true);
    try {
      await runCategoryBatches(cat, singleBatch);
      await refreshOverview();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Sync failed";
      updateCatState(cat.code, { status: "error", detail: msg });
      pushLog(`Category ${cat.code}`, false, msg);
    } finally {
      setQueueActive(false);
    }
  };

  const handleSyncAllCategories = async () => {
    if (queueActive) return;
    cancelQueueRef.current = false;
    setQueueActive(true);

    const initialMap: Record<string, CategoryRunUiState> = {};
    for (const c of overview.categories) {
      initialMap[c.code] = { status: "queued", detail: "Waiting in queue..." };
    }
    setCatStates(initialMap);

    try {
      for (const cat of overview.categories) {
        if (cancelQueueRef.current) break;
        await runCategoryBatches(cat);
      }
      await refreshOverview();
    } finally {
      setQueueActive(false);
    }
  };

  const handleStopQueue = () => {
    cancelQueueRef.current = true;
    pushLog("Category Queue", false, "Stop requested after current batch finishes.");
  };

  const handleSyncRfps = async (mode: "api" | "csv" = "api") => {
    if (rfpSyncing) return;
    setRfpSyncing(true);
    setRfpStatusMsg(
      mode === "api"
        ? "Fetching latest 7 days of open SAM.gov RFPs via Opportunities v2 API..."
        : "Streaming full SAM.gov ContractOpportunitiesFullCSV.csv (safe constant-memory batching)..."
    );

    try {
      const res = await fetch("/api/admin/sync/rfps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dryRun, mode }),
      });

      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        csvRowsScanned?: number;
        dedupedWinnersWritten?: number;
        upsertedCount?: number;
        modifiedCount?: number;
        closedPastDeadlineCount?: number;
        prunedOldClosedCount?: number;
        durationMs?: number;
      };

      if (!res.ok || !json.ok) {
        const msg = json.error || `Sync failed (HTTP ${res.status})`;
        setRfpStatusMsg(msg);
        pushLog("SAM.gov RFPs", false, msg);
        return;
      }

      const sec = ((json.durationMs ?? 0) / 1000).toFixed(1);
      const msg = `${dryRun ? "[Dry Run] " : ""}Scanned ${(json.csvRowsScanned ?? 0).toLocaleString()} rows → ${json.upsertedCount ?? 0} inserted, ${json.modifiedCount ?? 0} updated, ${json.closedPastDeadlineCount ?? 0} expired closed, ${json.prunedOldClosedCount ?? 0} pruned (${sec}s).`;
      setRfpStatusMsg(msg);
      pushLog("SAM.gov RFPs", true, msg);
      await refreshOverview();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "SAM.gov sync failed.";
      setRfpStatusMsg(msg);
      pushLog("SAM.gov RFPs", false, msg);
    } finally {
      setRfpSyncing(false);
    }
  };

  const handleSyncUniversal = async () => {
    if (universalSyncing) return;
    setUniversalSyncing(true);
    setUniversalStatusMsg(
      "Sweeping uncaptured Grants.gov NOFOs & SAM.gov Assistance Listings across Categories 01-17..."
    );
    try {
      const res = await fetch("/api/admin/sync/universal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dryRun }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        grantsGovInserted?: number;
        grantsGovUpdated?: number;
        grantsGovSkippedExisting?: number;
        samAlnInserted?: number;
        samAlnUpdated?: number;
        routedToCategory17Count?: number;
        durationMs?: number;
      };
      if (!res.ok || !json.ok) {
        const msg = json.error || `Sweep failed (HTTP ${res.status})`;
        setUniversalStatusMsg(msg);
        pushLog("Universal Catch-All Sweep", false, msg);
        return;
      }
      const sec = ((json.durationMs ?? 0) / 1000).toFixed(1);
      const msg = `${dryRun ? "[Dry Run] " : ""}Grants.gov: +${json.grantsGovInserted ?? 0} new / ${json.grantsGovUpdated ?? 0} updated · SAM ALN: +${json.samAlnInserted ?? 0} new · Cat 17 catch-all: ${json.routedToCategory17Count ?? 0} (${sec}s).`;
      setUniversalStatusMsg(msg);
      pushLog("Universal Catch-All Sweep", true, msg);
      await refreshOverview();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Universal sweep failed.";
      setUniversalStatusMsg(msg);
      pushLog("Universal Catch-All Sweep", false, msg);
    } finally {
      setUniversalSyncing(false);
    }
  };

  const handleSyncStateGrants = async (
    scope: "all" | "ca" | "open_data" = "all"
  ) => {
    if (stateGrantsSyncing) return;
    setStateGrantsSyncing(true);
    setStateGrantsMsg(
      scope === "open_data"
        ? "Syncing active state grant programs from New York (data.ny.gov), Maryland (opendata.maryland.gov), and Oregon (data.oregon.gov)..."
        : "Syncing California (data.ca.gov) + New York, Maryland & Oregon state open-data grant portals..."
    );
    try {
      const res = await fetch("/api/admin/sync/state-grants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dryRun, scope }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        activeOrForecastedCount?: number;
        openDataDiscoveredCount?: number;
        insertedCount?: number;
        updatedCount?: number;
        closedMarkedCount?: number;
        durationMs?: number;
      };
      if (!res.ok || !json.ok) {
        const msg = json.error || `Sync failed (HTTP ${res.status})`;
        setStateGrantsMsg(msg);
        pushLog("State Grants Portals", false, msg);
        return;
      }
      const sec = ((json.durationMs ?? 0) / 1000).toFixed(1);
      const parts = [
        json.activeOrForecastedCount ? `${json.activeOrForecastedCount} CA` : null,
        json.openDataDiscoveredCount
          ? `${json.openDataDiscoveredCount} NY/MD/OR`
          : null,
      ]
        .filter(Boolean)
        .join(" + ");
      const msg = `${dryRun ? "[Dry Run] " : ""}${parts || "0"} state grants · +${json.insertedCount ?? 0} new, ${json.updatedCount ?? 0} updated, ${json.closedMarkedCount ?? 0} closed (${sec}s).`;
      setStateGrantsMsg(msg);
      pushLog("State Grants Portals", true, msg);
      await refreshOverview();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "State grants sync failed.";
      setStateGrantsMsg(msg);
      pushLog("State Grants Portals", false, msg);
    } finally {
      setStateGrantsSyncing(false);
    }
  };

  const handleSyncRecompetes = async () => {
    if (recompeteSyncing) return;
    setRecompeteSyncing(true);
    setRecompeteMsg(
      "Scanning USAspending.gov expiring federal contracts (14–180 days out)..."
    );
    try {
      const res = await fetch("/api/admin/sync/recompetes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dryRun }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        windowMatchedCount?: number;
        upsertedCount?: number;
        modifiedCount?: number;
        closedPastDeadlineCount?: number;
        prunedOldClosedCount?: number;
        durationMs?: number;
      };
      if (!res.ok || !json.ok) {
        const msg = json.error || `Sync failed (HTTP ${res.status})`;
        setRecompeteMsg(msg);
        pushLog("USAspending Re-competes", false, msg);
        return;
      }
      const sec = ((json.durationMs ?? 0) / 1000).toFixed(1);
      const msg = `${dryRun ? "[Dry Run] " : ""}${json.windowMatchedCount ?? 0} expiring awards · +${json.upsertedCount ?? 0} inserted, ${json.modifiedCount ?? 0} updated, ${json.closedPastDeadlineCount ?? 0} expired closed (${sec}s).`;
      setRecompeteMsg(msg);
      pushLog("USAspending Re-competes", true, msg);
      await refreshOverview();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Re-compete sync failed.";
      setRecompeteMsg(msg);
      pushLog("USAspending Re-competes", false, msg);
    } finally {
      setRecompeteSyncing(false);
    }
  };

  const handleSyncFoundations = async () => {
    if (foundationsSyncing) return;
    setFoundationsSyncing(true);
    setFoundationsMsg(
      "Sweeping 50 states + DC on ProPublica Nonprofit Explorer (NTEE T) & enriching Form 990/990-PF payout totals..."
    );
    try {
      const res = await fetch("/api/admin/sync/foundations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dryRun }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        statesScanned?: number;
        stateCoverageCount?: number;
        foundationsMatched?: number;
        enriched990PfCount?: number;
        providersInserted?: number;
        providersUpdated?: number;
        opportunitiesInserted?: number;
        opportunitiesUpdated?: number;
        durationMs?: number;
      };
      if (!res.ok || !json.ok) {
        const msg = json.error || `Sync failed (HTTP ${res.status})`;
        setFoundationsMsg(msg);
        pushLog("ProPublica 50-State Foundations", false, msg);
        return;
      }
      const sec = ((json.durationMs ?? 0) / 1000).toFixed(1);
      const msg = `${dryRun ? "[Dry Run] " : ""}${json.foundationsMatched ?? 0} grantmakers (${json.stateCoverageCount ?? 0} states/DC, ${json.enriched990PfCount ?? 0} enriched 990/990-PF) · Providers +${json.providersInserted ?? 0}/${json.providersUpdated ?? 0} upd, Finder +${json.opportunitiesInserted ?? 0}/${json.opportunitiesUpdated ?? 0} upd (${sec}s).`;
      setFoundationsMsg(msg);
      pushLog("ProPublica 50-State Foundations", true, msg);
      await refreshOverview();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Foundations sync failed.";
      setFoundationsMsg(msg);
      pushLog("ProPublica 50-State Foundations", false, msg);
    } finally {
      setFoundationsSyncing(false);
    }
  };

  const handleSyncChallenges = async () => {
    if (challengesSyncing) return;
    setChallengesSyncing(true);
    setChallengesMsg(
      "Fetching active Federal Prize Competitions from GSA TTS (tts.gsa.gov/challenges — official Challenge.gov successor)..."
    );
    try {
      const res = await fetch("/api/admin/sync/challenges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dryRun }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        activeParsedCount?: number;
        insertedCount?: number;
        updatedCount?: number;
        closedMarkedCount?: number;
        durationMs?: number;
      };
      if (!res.ok || !json.ok) {
        const msg = json.error || `Sync failed (HTTP ${res.status})`;
        setChallengesMsg(msg);
        pushLog("GSA Federal Prize Challenges", false, msg);
        return;
      }
      const sec = ((json.durationMs ?? 0) / 1000).toFixed(1);
      const msg = `${dryRun ? "[Dry Run] " : ""}${json.activeParsedCount ?? 0} active prize challenges · +${json.insertedCount ?? 0} new, ${json.updatedCount ?? 0} updated, ${json.closedMarkedCount ?? 0} closed (${sec}s).`;
      setChallengesMsg(msg);
      pushLog("GSA Federal Prize Challenges", true, msg);
      await refreshOverview();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Challenges sync failed.";
      setChallengesMsg(msg);
      pushLog("GSA Federal Prize Challenges", false, msg);
    } finally {
      setChallengesSyncing(false);
    }
  };

  const handleSyncResearch = async () => {
    if (researchSyncing || overview.research.isRunning) return;
    setResearchSyncing(true);
    setResearchMsg(
      "Syncing active-only university, PhD, fellowship, and R&D calls across US federal research agencies, EU Horizon/ERC/MSCA, UKRI, and NSF..."
    );
    try {
      const res = await fetch("/api/admin/sync/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dryRun }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        activeKept?: number;
        insertedCount?: number;
        updatedCount?: number;
        closedRemovedCount?: number;
        breakdown?: {
          grantsGov?: number;
          euSedia?: number;
          ukri?: number;
          nsfRss?: number;
        };
        durationMs?: number;
      };
      if (!res.ok || !json.ok) {
        const msg = json.error || `Sync failed (HTTP ${res.status})`;
        setResearchMsg(msg);
        pushLog("Research & PhD Funding", false, msg);
        return;
      }
      const sec = ((json.durationMs ?? 0) / 1000).toFixed(1);
      const b = json.breakdown ?? {};
      const msg = `${dryRun ? "[Dry Run] " : ""}${json.activeKept ?? 0} active calls (US Fed ${b.grantsGov ?? 0} · EU ${b.euSedia ?? 0} · UKRI ${b.ukri ?? 0} · NSF RSS ${b.nsfRss ?? 0}) · +${json.insertedCount ?? 0} new, ${json.updatedCount ?? 0} updated, ${json.closedRemovedCount ?? 0} expired removed (${sec}s).`;
      setResearchMsg(msg);
      pushLog("Research & PhD Funding", true, msg);
      await refreshOverview();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Research sync failed.";
      setResearchMsg(msg);
      pushLog("Research & PhD Funding", false, msg);
    } finally {
      setResearchSyncing(false);
    }
  };

  const handleSyncGlobalFunding = async () => {
    if (gfSyncing || overview.globalFunding.isRunning) return;
    setGfSyncing(true);
    setGfMsg(
      "Syncing active-only procurement notices, Trust Fund grants, IDB grants & technical cooperation, and active EU public tenders..."
    );
    try {
      const res = await fetch("/api/admin/sync/global-funding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dryRun }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        activeKept?: number;
        insertedCount?: number;
        updatedCount?: number;
        closedRemovedCount?: number;
        breakdown?: {
          wbProcNotices?: number;
          wbGrants?: number;
          idbGrants?: number;
          euTed?: number;
        };
        durationMs?: number;
      };
      if (!res.ok || !json.ok) {
        const msg = json.error || `Sync failed (HTTP ${res.status})`;
        setGfMsg(msg);
        pushLog("Global Development Funding", false, msg);
        return;
      }
      const sec = ((json.durationMs ?? 0) / 1000).toFixed(1);
      const b = json.breakdown ?? {};
      const msg = `${dryRun ? "[Dry Run] " : ""}${json.activeKept ?? 0} active items (WB Proc ${b.wbProcNotices ?? 0} · WB Grants ${b.wbGrants ?? 0} · IDB ${b.idbGrants ?? 0} · EU TED ${b.euTed ?? 0}) · +${json.insertedCount ?? 0} new, ${json.updatedCount ?? 0} updated, ${json.closedRemovedCount ?? 0} expired removed (${sec}s).`;
      setGfMsg(msg);
      pushLog("Global Development Funding", true, msg);
      await refreshOverview();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Global funding sync failed.";
      setGfMsg(msg);
      pushLog("Global Development Funding", false, msg);
    } finally {
      setGfSyncing(false);
    }
  };

  const handleSyncAlerts = async () => {
    if (alertsSyncing) return;
    setAlertsSyncing(true);
    setAlertsStatusMsg("Running scheduled alert & deadline digest matcher...");
    try {
      const res = await fetch("/api/admin/sync/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dryRun }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        digestsSent?: number;
        deadlinesSent?: number;
        renewalsSent?: number;
        usersEvaluated?: number;
      };
      if (!res.ok || !json.ok) {
        const msg = json.error || `Alert run failed (HTTP ${res.status})`;
        setAlertsStatusMsg(msg);
        pushLog("Alert Digests", false, msg);
        return;
      }
      const msg = `${dryRun ? "[Dry Run] " : ""}Evaluated ${json.usersEvaluated ?? 0} users · Digests: ${json.digestsSent ?? 0}, Deadlines: ${json.deadlinesSent ?? 0}, Renewals: ${json.renewalsSent ?? 0}.`;
      setAlertsStatusMsg(msg);
      pushLog("Alert Digests", true, msg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Alert sync failed.";
      setAlertsStatusMsg(msg);
      pushLog("Alert Digests", false, msg);
    } finally {
      setAlertsSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Admin Security & Storage Bar */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Verified Admin Session + Controls */}
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200">
                <ShieldCheckIcon size={16} />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
                  Verified @grabgrant.com Staff Session
                </p>
                <p className="text-sm font-semibold text-[#1f140e]">
                  {adminEmail}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#d6c5af] bg-[#faf6f0] px-3 py-1.5 text-xs font-semibold text-[#3f2d22]">
                <input
                  type="checkbox"
                  checked={dryRun}
                  onChange={(e) => setDryRun(e.target.checked)}
                />
                <span>Dry-Run Mode (Preview Only)</span>
              </label>

              <button
                type="button"
                onClick={() => void refreshOverview()}
                disabled={refreshing}
                className="rounded-full border border-[#cbb8a0] bg-[#ffffff] px-3.5 py-1.5 text-xs font-semibold text-[#3f2d22] transition-colors hover:border-[#b3743c] disabled:opacity-50"
              >
                {refreshing ? "Refreshing..." : "Refresh Stats"}
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-[#f0e7da] bg-[#faf6f0] p-3">
              <p className="text-[11px] font-medium text-[#594436]">
                17-Cat Programs
              </p>
              <p className="mt-0.5 text-lg font-bold text-[#1f140e]">
                {totalCatalogPrograms.toLocaleString("en-US")}
              </p>
            </div>
            <div className="rounded-xl border border-[#f0e7da] bg-[#faf6f0] p-3">
              <p className="text-[11px] font-medium text-[#594436]">
                Open RFPs (SAM)
              </p>
              <p className="mt-0.5 text-lg font-bold text-emerald-800">
                {overview.rfps.open.toLocaleString("en-US")}
              </p>
            </div>
            <div className="rounded-xl border border-[#f0e7da] bg-[#faf6f0] p-3">
              <p className="text-[11px] font-medium text-[#594436]">
                Closed RFPs
              </p>
              <p className="mt-0.5 text-lg font-bold text-[#594436]">
                {overview.rfps.closed.toLocaleString("en-US")}
              </p>
            </div>
            <div className="rounded-xl border border-[#f0e7da] bg-[#faf6f0] p-3">
              <p className="text-[11px] font-medium text-[#594436]">
                Last Snapshot
              </p>
              <p className="mt-1 text-xs font-semibold text-[#3f2d22]">
                {formatDateTime(overview.generatedAt)}
              </p>
            </div>
          </div>
        </div>

        {/* MongoDB Atlas M0 Storage Meter */}
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[#764827]">
              MongoDB Atlas M0 Storage
            </h2>
            <span className="rounded-full bg-[#f3ece2] px-2.5 py-0.5 font-mono text-xs font-bold text-[#5c371d]">
              {overview.storage.totalAllocatedMB} / {overview.storage.quotaMB} MB
            </span>
          </div>

          <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-[#f3ece2]">
            <div
              className={`h-full rounded-full transition-all ${
                overview.storage.usagePercent >= 80
                  ? "bg-amber-600"
                  : "bg-[#5c371d]"
              }`}
              style={{
                width: `${Math.max(2, overview.storage.usagePercent)}%`,
              }}
            />
          </div>

          <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
            <div>
              <dt className="text-[#594436]">Disk Storage</dt>
              <dd className="font-mono font-semibold text-[#1f140e]">
                {overview.storage.storageSizeMB} MB
              </dd>
            </div>
            <div>
              <dt className="text-[#594436]">Index Footprint</dt>
              <dd className="font-mono font-semibold text-[#1f140e]">
                {overview.storage.indexSizeMB} MB
              </dd>
            </div>
            <div>
              <dt className="text-[#594436]">Quota Used</dt>
              <dd className="font-mono font-semibold text-[#5c371d]">
                {overview.storage.usagePercent}%
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Platform Catch-All, State Grants, SAM.gov RFPs & Alerts Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Universal Catch-All Sweep Card */}
        <section className="flex flex-col rounded-2xl border border-[#cbb8a0] bg-[#ffffff] p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3ece2] px-2.5 py-0.5 text-[11px] font-semibold text-[#5c371d]">
                Zero-Drop Catch-All (Grants.gov + SAM ALNs)
              </span>
              <h2 className="mt-2 text-lg font-semibold text-[#1f140e]">
                Universal Grants Catch-All Sweep
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#594436]">
                Sweeps uncaptured Grants.gov NOFOs and SAM Assistance Listings,
                auto-classifying into Categories 01–16 or Category 17{" "}
                <span className="font-semibold">Other Public Grants</span>.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#f0e7da] pt-3 text-xs text-[#594436]">
            <span>
              Cat 17 catch-all:{" "}
              <strong className="text-[#1f140e]">
                {overview.universal.catchAllGeneralCount.toLocaleString("en-US")}
              </strong>
            </span>
            <span>
              Last:{" "}
              <strong className="text-[#1f140e]">
                {formatDateTime(
                  overview.universal.lastRun?.finishedAt ??
                    overview.universal.lastRun?.startedAt
                )}
              </strong>
            </span>
          </div>

          {universalStatusMsg && (
            <p className="mt-3 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] px-3 py-2 text-xs font-medium text-[#3f2d22]">
              {universalStatusMsg}
            </p>
          )}

          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
            <button
              type="button"
              onClick={() => void handleSyncUniversal()}
              disabled={universalSyncing || overview.universal.isRunning}
              className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-[#5c371d] px-4 py-2 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#462915] disabled:opacity-50"
            >
              {universalSyncing || overview.universal.isRunning
                ? "Sweeping Grants..."
                : dryRun
                  ? "Preview Catch-All Sweep"
                  : "Sweep Uncaptured Grants"}
            </button>
            <Link
              href="/grants/categories/other-government-community?subsection=general_federal_other_grants"
              className="text-xs font-semibold text-[#5c371d] hover:underline"
            >
              View Cat 17 →
            </Link>
          </div>
        </section>

        {/* State Grants Portals (CA + NY / MD / OR) Control Card */}
        <section className="flex flex-col rounded-2xl border border-[#cbb8a0] bg-[#ffffff] p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3ece2] px-2.5 py-0.5 text-[11px] font-semibold text-[#5c371d]">
                CA · NY · MD · OR Open Data Feeds
              </span>
              <h2 className="mt-2 text-lg font-semibold text-[#1f140e]">
                State Grants Portals Sync
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#594436]">
                Syncs California (data.ca.gov), New York (data.ny.gov), Maryland
                (opendata.maryland.gov + grants.maryland.gov), and Oregon
                (data.oregon.gov) across Categories 01–17.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#f0e7da] pt-3 text-xs text-[#594436]">
            <span>
              CA:{" "}
              <strong className="text-[#1f140e]">
                {overview.stateGrants.totalCaPortal.toLocaleString("en-US")}
              </strong>{" "}
              · NY/MD/OR:{" "}
              <strong className="text-[#1f140e]">
                {overview.stateGrants.totalOpenDataStates.toLocaleString("en-US")}
              </strong>
            </span>
            <span>
              Last:{" "}
              <strong className="text-[#1f140e]">
                {formatDateTime(
                  overview.stateGrants.lastRun?.finishedAt ??
                    overview.stateGrants.lastRun?.startedAt
                )}
              </strong>
            </span>
          </div>

          {stateGrantsMsg && (
            <p className="mt-3 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] px-3 py-2 text-xs font-medium text-[#3f2d22]">
              {stateGrantsMsg}
            </p>
          )}

          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleSyncStateGrants("all")}
                disabled={stateGrantsSyncing || overview.stateGrants.isRunning}
                className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-[#5c371d] px-4 py-2 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#462915] disabled:opacity-50"
              >
                {stateGrantsSyncing || overview.stateGrants.isRunning
                  ? "Syncing State Grants..."
                  : dryRun
                    ? "Preview 4 State Portals"
                    : "Sync All 4 State Portals"}
              </button>
              <button
                type="button"
                onClick={() => void handleSyncStateGrants("open_data")}
                disabled={stateGrantsSyncing || overview.stateGrants.isRunning}
                className="inline-flex min-h-[40px] items-center justify-center rounded-full border border-[#cbb8a0] bg-[#faf6f0] px-3.5 py-2 text-xs font-semibold text-[#3f2d22] transition-colors hover:border-[#b3743c] disabled:opacity-50"
              >
                {dryRun ? "Preview NY/MD/OR" : "NY · MD · OR Only"}
              </button>
            </div>
            <Link
              href="/grants/finder?stateOnly=true"
              className="text-xs font-semibold text-[#5c371d] hover:underline"
            >
              View State Programs →
            </Link>
          </div>
        </section>

        {/* SAM.gov RFPs Control Card */}
        <section className="flex flex-col rounded-2xl border border-[#cbb8a0] bg-[#ffffff] p-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2b1d14] px-2.5 py-0.5 text-[11px] font-semibold text-[#e7ba8c]">
              SAM.gov Contract Opportunities (API v2 + CSV)
            </span>
            <h2 className="mt-2 text-lg font-semibold text-[#1f140e]">
              Federal RFPs Sync
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#594436]">
              Quick API v2 pulls the latest 7 days in seconds (zero server lag);
              Full CSV streams the complete SAM.gov feed, closes expired notices,
              and prunes &gt;30-day closed items.
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#f0e7da] pt-3 text-xs text-[#594436]">
            <span>
              Last run:{" "}
              <strong className="text-[#1f140e]">
                {formatDateTime(
                  overview.rfps.lastRun?.finishedAt ??
                    overview.rfps.lastRun?.startedAt
                )}
              </strong>
            </span>
            <Link
              href="/rfps"
              className="inline-flex items-center gap-1 font-semibold text-[#5c371d] hover:underline"
            >
              <span>Open /rfps</span>
              <ExternalLinkIcon size={12} />
            </Link>
          </div>

          {rfpStatusMsg && (
            <p className="mt-3 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] px-3 py-2 text-xs font-medium text-[#3f2d22]">
              {rfpStatusMsg}
            </p>
          )}

          <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
            <button
              type="button"
              onClick={() => void handleSyncRfps("api")}
              disabled={rfpSyncing || overview.rfps.isRunning}
              className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-[#5c371d] px-4 py-2 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#462915] disabled:opacity-50"
            >
              {rfpSyncing || overview.rfps.isRunning
                ? "Syncing SAM.gov..."
                : dryRun
                  ? "Preview Quick API Sync"
                  : "Quick API Sync (7d)"}
            </button>
            <button
              type="button"
              onClick={() => void handleSyncRfps("csv")}
              disabled={rfpSyncing || overview.rfps.isRunning}
              className="inline-flex min-h-[40px] items-center justify-center rounded-full border border-[#cbb8a0] bg-[#faf6f0] px-3.5 py-2 text-xs font-semibold text-[#3f2d22] transition-colors hover:border-[#b3743c] disabled:opacity-50"
            >
              {dryRun ? "Preview Full CSV" : "Full CSV Sync"}
            </button>
          </div>
        </section>

        {/* USAspending Re-compete Radar Control Card */}
        <section className="flex flex-col rounded-2xl border border-[#cbb8a0] bg-[#ffffff] p-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2b1d14] px-2.5 py-0.5 text-[11px] font-semibold text-[#e7ba8c]">
              USAspending.gov Award API v2
            </span>
            <h2 className="mt-2 text-lg font-semibold text-[#1f140e]">
              Re-compete Radar Sync
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#594436]">
              Tracks federal contracts ($250K–$100M) expiring in the next 14–180
              days into /rfps with incumbent details, NAICS codes, and Period of
              Performance dates.
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#f0e7da] pt-3 text-xs text-[#594436]">
            <span>
              Open signals:{" "}
              <strong className="text-[#1f140e]">
                {overview.usaspendingRecompetes.totalOpen.toLocaleString("en-US")}
              </strong>
            </span>
            <span>
              Last:{" "}
              <strong className="text-[#1f140e]">
                {formatDateTime(
                  overview.usaspendingRecompetes.lastRun?.finishedAt ??
                    overview.usaspendingRecompetes.lastRun?.startedAt
                )}
              </strong>
            </span>
          </div>

          {recompeteMsg && (
            <p className="mt-3 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] px-3 py-2 text-xs font-medium text-[#3f2d22]">
              {recompeteMsg}
            </p>
          )}

          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
            <button
              type="button"
              onClick={() => void handleSyncRecompetes()}
              disabled={
                recompeteSyncing || overview.usaspendingRecompetes.isRunning
              }
              className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-[#5c371d] px-4 py-2 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#462915] disabled:opacity-50"
            >
              {recompeteSyncing || overview.usaspendingRecompetes.isRunning
                ? "Scanning Awards..."
                : dryRun
                  ? "Preview Re-compete Radar"
                  : "Sync Re-compete Signals"}
            </button>
            <Link
              href="/rfps?noticeType=Re-compete%20Signal%20(Expiring%20Contract)"
              className="text-xs font-semibold text-[#5c371d] hover:underline"
            >
              View Signals →
            </Link>
          </div>
        </section>

        {/* ProPublica 50-State Grantmaking Foundations Control Card */}
        <section className="flex flex-col rounded-2xl border border-[#cbb8a0] bg-[#ffffff] p-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3ece2] px-2.5 py-0.5 text-[11px] font-semibold text-[#5c371d]">
              ProPublica Nonprofit Explorer (NTEE T · 990-PF)
            </span>
            <h2 className="mt-2 text-lg font-semibold text-[#1f140e]">
              50-State Foundations Sync
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#594436]">
              Sweeps grantmaking &amp; community foundations across all 50 states +
              DC, pulls IRS 990/990-PF assets and annual grant payouts, and indexes
              top regional grantmakers in Cat 11 and Global Finder.
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#f0e7da] pt-3 text-xs text-[#594436]">
            <span>
              Providers:{" "}
              <strong className="text-[#1f140e]">
                {overview.foundations.totalProviders.toLocaleString("en-US")}
              </strong>{" "}
              · Finder:{" "}
              <strong className="text-[#1f140e]">
                {overview.foundations.totalFoundationOpps.toLocaleString("en-US")}
              </strong>
            </span>
            <span>
              Last:{" "}
              <strong className="text-[#1f140e]">
                {formatDateTime(
                  overview.foundations.lastRun?.finishedAt ??
                    overview.foundations.lastRun?.startedAt
                )}
              </strong>
            </span>
          </div>

          {foundationsMsg && (
            <p className="mt-3 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] px-3 py-2 text-xs font-medium text-[#3f2d22]">
              {foundationsMsg}
            </p>
          )}

          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
            <button
              type="button"
              onClick={() => void handleSyncFoundations()}
              disabled={
                foundationsSyncing || overview.foundations.isRunning
              }
              className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-[#5c371d] px-4 py-2 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#462915] disabled:opacity-50"
            >
              {foundationsSyncing || overview.foundations.isRunning
                ? "Sweeping 50 States..."
                : dryRun
                  ? "Preview 50-State Sync"
                  : "Sync 50-State Foundations"}
            </button>
            <div className="flex items-center gap-3 text-xs font-semibold text-[#5c371d]">
              <Link
                href="/grants/finder?category=11&q=Foundation"
                className="hover:underline"
              >
                Finder →
              </Link>
              <Link
                href="/grants/categories/nonprofit-and-ngo-funding"
                className="hover:underline"
              >
                Cat 11 →
              </Link>
            </div>
          </div>
        </section>

        {/* GSA TTS Federal Prize Challenges Control Card (Challenge.gov Successor) */}
        <section className="flex flex-col rounded-2xl border border-[#cbb8a0] bg-[#ffffff] p-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3ece2] px-2.5 py-0.5 text-[11px] font-semibold text-[#5c371d]">
              GSA TTS Challenges (ex-Challenge.gov)
            </span>
            <h2 className="mt-2 text-lg font-semibold text-[#1f140e]">
              Federal Prize Challenges Sync
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#594436]">
              Syncs active America COMPETES prize competitions &amp; innovation
              challenges from{" "}
              <code className="text-[11px]">tts.gsa.gov/challenges</code> (the
              official post-sunset replacement for Challenge.gov).
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#f0e7da] pt-3 text-xs text-[#594436]">
            <span>
              Active prizes:{" "}
              <strong className="text-[#1f140e]">
                {overview.challenges.totalActive.toLocaleString("en-US")}
              </strong>
            </span>
            <span>
              Last:{" "}
              <strong className="text-[#1f140e]">
                {formatDateTime(
                  overview.challenges.lastRun?.finishedAt ??
                    overview.challenges.lastRun?.startedAt
                )}
              </strong>
            </span>
          </div>

          {challengesMsg && (
            <p className="mt-3 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] px-3 py-2 text-xs font-medium text-[#3f2d22]">
              {challengesMsg}
            </p>
          )}

          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
            <button
              type="button"
              onClick={() => void handleSyncChallenges()}
              disabled={challengesSyncing || overview.challenges.isRunning}
              className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-[#5c371d] px-4 py-2 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#462915] disabled:opacity-50"
            >
              {challengesSyncing || overview.challenges.isRunning
                ? "Syncing Challenges..."
                : dryRun
                  ? "Preview Prize Challenges"
                  : "Sync Prize Challenges"}
            </button>
            <Link
              href="/grants/finder?q=Challenge"
              className="text-xs font-semibold text-[#5c371d] hover:underline"
            >
              View Challenges →
            </Link>
          </div>
        </section>

        {/* Research, Academic & PhD Funding Control Card */}
        <section className="flex flex-col rounded-2xl border border-[#cbb8a0] bg-[#ffffff] p-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3ece2] px-2.5 py-0.5 text-[11px] font-semibold text-[#5c371d]">
              US · EU · UK Academic &amp; R&amp;D Calls
            </span>
            <h2 className="mt-2 text-lg font-semibold text-[#1f140e]">
              Research &amp; PhD Funding Sync
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#594436]">
              Pulls strictly open and forthcoming calls (auto-purging expired
              notices) across Higher-Ed / Research FOAs, Horizon Europe &amp;
              MSCA/ERC, UKRI councils, and NSF funding feeds.
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#f0e7da] pt-3 text-xs text-[#594436]">
            <span>
              Active calls:{" "}
              <strong className="text-[#1f140e]">
                {overview.research.totalActive.toLocaleString("en-US")}
              </strong>{" "}
              <span className="text-[11px]">
                ({overview.research.openCount.toLocaleString("en-US")} open ·{" "}
                {overview.research.forecastedCount.toLocaleString("en-US")}{" "}
                forthcoming)
              </span>
            </span>
            <span>
              Last:{" "}
              <strong className="text-[#1f140e]">
                {formatDateTime(
                  overview.research.lastRun?.finishedAt ??
                    overview.research.lastRun?.startedAt
                )}
              </strong>
            </span>
          </div>

          {researchMsg && (
            <p className="mt-3 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] px-3 py-2 text-xs font-medium text-[#3f2d22]">
              {researchMsg}
            </p>
          )}

          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
            <button
              type="button"
              onClick={() => void handleSyncResearch()}
              disabled={researchSyncing || overview.research.isRunning}
              className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-[#5c371d] px-4 py-2 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#462915] disabled:opacity-50"
            >
              {researchSyncing || overview.research.isRunning
                ? "Syncing Research Calls..."
                : dryRun
                  ? "Preview Research Sync"
                  : "Sync Active Research"}
            </button>
            <Link
              href="/research"
              className="text-xs font-semibold text-[#5c371d] hover:underline"
            >
              Open /research →
            </Link>
          </div>
        </section>

        {/* Global Development Banks & Institutional Funding Card */}
        <section className="flex flex-col rounded-2xl border border-[#cbb8a0] bg-[#ffffff] p-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3ece2] px-2.5 py-0.5 text-[11px] font-semibold text-[#5c371d]">
              World Bank · IDB · EU TED Tenders
            </span>
            <h2 className="mt-2 text-lg font-semibold text-[#1f140e]">
              Global Institutional Funding Sync
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#594436]">
              Pulls active future-deadline procurement notices, Recipient-Executed
              Trust Fund grants, IDB investment/TC grants, and open European
              public sector calls.
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#f0e7da] pt-3 text-xs text-[#594436]">
            <span>
              Active items:{" "}
              <strong className="text-[#1f140e]">
                {overview.globalFunding.totalActive.toLocaleString("en-US")}
              </strong>{" "}
              <span className="text-[11px]">
                ({overview.globalFunding.openCount.toLocaleString("en-US")} open
                {" · "}
                {overview.globalFunding.pipelineCount.toLocaleString("en-US")}{" "}
                pipeline)
              </span>
            </span>
            <span>
              Last:{" "}
              <strong className="text-[#1f140e]">
                {formatDateTime(
                  overview.globalFunding.lastRun?.finishedAt ??
                    overview.globalFunding.lastRun?.startedAt
                )}
              </strong>
            </span>
          </div>

          {gfMsg && (
            <p className="mt-3 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] px-3 py-2 text-xs font-medium text-[#3f2d22]">
              {gfMsg}
            </p>
          )}

          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
            <button
              type="button"
              onClick={() => void handleSyncGlobalFunding()}
              disabled={gfSyncing || overview.globalFunding.isRunning}
              className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-[#5c371d] px-4 py-2 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#462915] disabled:opacity-50"
            >
              {gfSyncing || overview.globalFunding.isRunning
                ? "Syncing Global Funding..."
                : dryRun
                  ? "Preview Global Sync"
                  : "Sync Global Funding"}
            </button>
            <Link
              href="/global-funding"
              className="text-xs font-semibold text-[#5c371d] hover:underline"
            >
              Open /global-funding →
            </Link>
          </div>
        </section>

        {/* Alerts & Deadline Digests Control Card */}
        <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3ece2] px-2.5 py-0.5 text-[11px] font-semibold text-[#5c371d]">
                <CalendarIcon size={11} />
                <span>Scheduled Member Notifications</span>
              </span>
              <h2 className="mt-2 text-lg font-semibold text-[#1f140e]">
                Alerts, Deadlines &amp; Renewals Digest
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#594436]">
                Evaluates saved alert preferences, upcoming pipeline deadlines,
                and SAM UEI renewal reminders with duplicate-safe NotificationLog
                deduplication.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void handleSyncAlerts()}
              disabled={alertsSyncing}
              className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-full border border-[#5c371d] bg-[#ffffff] px-4 py-2 text-xs font-semibold text-[#5c371d] transition-colors hover:bg-[#faf6f0] disabled:opacity-50"
            >
              {alertsSyncing
                ? "Running Digest..."
                : dryRun
                  ? "Dry-Run Alert Matcher"
                  : "Run Alert Digest Now"}
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#f0e7da] pt-3 text-xs text-[#594436]">
            <span>Concierge &amp; User Feedback</span>
            <Link
              href="/admin/requests"
              className="font-semibold text-[#5c371d] hover:underline"
            >
              Open Concierge Queue (/admin/requests) →
            </Link>
          </div>

          {alertsStatusMsg && (
            <p className="mt-3 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] px-3 py-2 text-xs font-medium text-[#3f2d22]">
              {alertsStatusMsg}
            </p>
          )}
        </section>
      </div>

      {/* All 17 Categories Sequential & Per-Category Sync Controls */}
      <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0e7da] pb-4">
          <div>
            <h2 className="text-lg font-semibold text-[#1f140e]">
              17 Grant &amp; Aid Categories (Batched Sync Controls)
            </h2>
            <p className="mt-0.5 text-xs text-[#594436]">
              Syncs sequentially (batches 1 → 4 per category) so LiteSpeed / Node
              never times out or locks up.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {queueActive && (
              <button
                type="button"
                onClick={handleStopQueue}
                className="rounded-full border border-amber-400 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-100"
              >
                Stop After Current Batch
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleSyncAllCategories()}
              disabled={queueActive}
              className="rounded-full bg-[#2b1d14] px-4 py-2 text-xs font-semibold text-[#fbf7f2] transition-colors hover:bg-[#3c291d] disabled:opacity-50"
            >
              {queueActive
                ? "Sequential Sync Running..."
                : dryRun
                  ? "Dry-Run All 17 Categories"
                  : "Sync All 17 Categories Sequentially"}
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {overview.categories.map((cat) => {
            const ui = catStates[cat.code];
            const isBusy = ui?.status === "running" || cat.isRunning;

            return (
              <div
                key={cat.code}
                className="flex flex-col rounded-2xl border border-[#e4d8c8] bg-[#faf6f0] p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-mono text-[11px] font-bold uppercase text-[#764827]">
                      Category {cat.code}
                    </span>
                    <h3 className="truncate text-sm font-semibold text-[#1f140e]">
                      {cat.title}
                    </h3>
                  </div>
                  <Link
                    href={cat.href}
                    className="shrink-0 rounded-full border border-[#d6c5af] bg-[#ffffff] px-2.5 py-0.5 text-[11px] font-semibold text-[#3f2d22] hover:border-[#b3743c]"
                  >
                    View
                  </Link>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-[#594436]">
                  <span className="rounded bg-[#ffffff] px-2 py-0.5 font-semibold text-[#1f140e] border border-[#e4d8c8]">
                    {cat.totalPrograms} total ({cat.activePrograms} active)
                  </span>
                  <span>
                    Last:{" "}
                    {formatDateTime(
                      cat.lastRun?.finishedAt ?? cat.lastRun?.startedAt
                    )}
                  </span>
                </div>

                {ui && ui.detail && (
                  <p
                    className={`mt-2 flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium ${
                      ui.status === "error"
                        ? "bg-amber-50 text-amber-950 border border-amber-200"
                        : ui.status === "done"
                          ? "bg-emerald-50 text-emerald-900 border border-emerald-200"
                          : "bg-[#ffffff] text-[#3f2d22] border border-[#e4d8c8]"
                    }`}
                  >
                    {ui.status === "done" ? (
                      <CheckCircleIcon size={12} className="shrink-0" />
                    ) : ui.status === "error" ? (
                      <AlertCircleIcon size={12} className="shrink-0" />
                    ) : null}
                    <span className="truncate">{ui.detail}</span>
                  </p>
                )}

                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
                  <button
                    type="button"
                    disabled={queueActive || isBusy}
                    onClick={() => void handleSyncSingleCategory(cat)}
                    className="rounded-full bg-[#5c371d] px-3 py-1.5 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#462915] disabled:opacity-40"
                  >
                    {isBusy
                      ? "Syncing..."
                      : dryRun
                        ? `Dry-Run ${cat.moduleId}`
                        : `Sync ${cat.moduleId}`}
                  </button>

                  <div className="flex items-center gap-1">
                    {([1, 2, 3, 4] as const).map((b) => (
                      <button
                        key={b}
                        type="button"
                        disabled={queueActive || isBusy}
                        onClick={() => void handleSyncSingleCategory(cat, b)}
                        title={`Run only Batch ${b} for Category ${cat.code}`}
                        className="rounded-md border border-[#d6c5af] bg-[#ffffff] px-2 py-1 font-mono text-[10px] font-semibold text-[#3f2d22] hover:border-[#b3743c] disabled:opacity-40"
                      >
                        B{b}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Session Sync Activity Log */}
      {logs.length > 0 && (
        <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[#764827]">
            Live Sync Session Log
          </h2>
          <div className="mt-3 max-h-64 space-y-1.5 overflow-y-auto text-xs">
            {logs.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#f0e7da] bg-[#faf6f0] px-3 py-2"
              >
                <span className="font-semibold text-[#1f140e]">
                  <span className="mr-2 font-mono text-[11px] text-[#764827]">
                    {item.time}
                  </span>
                  {item.label}
                </span>
                <span
                  className={
                    item.ok ? "font-medium text-emerald-800" : "font-medium text-amber-900"
                  }
                >
                  {item.summary}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
