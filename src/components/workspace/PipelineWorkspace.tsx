"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import PdfDownloadButton from "@/components/exports/PdfDownloadButton";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  ExternalLinkIcon,
} from "@/components/ui/Icons";
import {
  CATEGORY_REGISTRY,
  getRegisteredCategoryByCode,
} from "@/config/categories/category-registry";
import {
  formatCompactUsd,
  formatUsd,
  isSafeHttpUrl,
  parseFlexibleUsdInput,
} from "@/lib/formatting/display";
import type {
  DenialReasonCode,
  PipelinePriority,
  PipelineStage,
} from "@/models/PipelineItem";
import {
  DENIAL_REASON_OPTIONS,
  PIPELINE_STAGE_LIST,
  type PipelineItemDTO,
} from "@/types/workspace";

interface PipelineWorkspaceProps {
  initialItems: PipelineItemDTO[];
  limit: number;
  appealNavigatorEnabled: boolean;
  compareMaxItems?: number;
}

interface CatalogSearchHit {
  id: string;
  slug: string;
  title: string;
  department: string;
  primaryCategory: string;
  assistanceType: string;
  isLoanNotGrant: boolean;
  officialUrl: string;
  benefitDisplayText: string | null;
  estimatedAwardUsd: number | null;
  closeDate: string | null;
  isOngoing: boolean;
  status: string;
}

type AmountUnitMultiplier = 1 | 1_000 | 1_000_000 | 1_000_000_000;

const STAGE_LABELS: Record<PipelineStage, string> = {
  shortlisted: "Shortlisted",
  checking_eligibility: "Checking Rules",
  gathering_docs: "Gathering Docs",
  in_progress: "Drafting",
  submitted: "Submitted",
  waitlisted: "Waitlisted",
  awarded: "Awarded",
  archived: "Denied / Archived",
};

function toDateInputValue(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function splitUsdToValueAndUnit(amount: number | null | undefined): {
  raw: string;
  unit: AmountUnitMultiplier;
} {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return { raw: "", unit: 1 };
  }
  if (amount >= 1_000_000_000) {
    return {
      raw: String(Number((amount / 1_000_000_000).toFixed(3))),
      unit: 1_000_000_000,
    };
  }
  if (amount >= 1_000_000) {
    return {
      raw: String(Number((amount / 1_000_000).toFixed(3))),
      unit: 1_000_000,
    };
  }
  if (amount >= 1_000 && amount % 1_000 === 0) {
    return { raw: String(amount / 1_000), unit: 1_000 };
  }
  return { raw: String(amount), unit: 1 };
}

function PipelineItemEditor({
  item,
  busy,
  appealNavigatorEnabled,
  onSavePatch,
  onDelete,
}: {
  item: PipelineItemDTO;
  busy: boolean;
  appealNavigatorEnabled: boolean;
  onSavePatch: (body: Record<string, unknown>) => Promise<boolean>;
  onDelete: () => Promise<void>;
}) {
  const initEst = splitUsdToValueAndUnit(item.estimatedAwardUsd);
  const initAct = splitUsdToValueAndUnit(item.actualAwardUsd);

  // Local form state persists independently of checklist toggles because parent keys strictly by item.id
  const [title, setTitle] = useState(item.title);
  const [department, setDepartment] = useState(item.department);
  const [primaryCategory, setPrimaryCategory] = useState(item.primaryCategory);
  const [officialUrl, setOfficialUrl] = useState(item.officialUrl);
  const [isLoanNotGrant, setIsLoanNotGrant] = useState(item.isLoanNotGrant);
  const [priority, setPriority] = useState<PipelinePriority>(item.priority);

  const [estRaw, setEstRaw] = useState(initEst.raw);
  const [estUnit, setEstUnit] = useState<AmountUnitMultiplier>(initEst.unit);
  const [actRaw, setActRaw] = useState(initAct.raw);
  const [actUnit, setActUnit] = useState<AmountUnitMultiplier>(initAct.unit);

  const [customDeadlineAt, setCustomDeadlineAt] = useState(
    toDateInputValue(item.customDeadlineAt)
  );
  const [remindMeAt, setRemindMeAt] = useState(
    toDateInputValue(item.remindMeAt)
  );
  const [denialReasonCode, setDenialReasonCode] = useState<DenialReasonCode>(
    item.denialReasonCode
  );
  const [appealDeadlineAt, setAppealDeadlineAt] = useState(
    toDateInputValue(item.appealDeadlineAt)
  );
  const [portalSubmissionRef, setPortalSubmissionRef] = useState(
    item.portalSubmissionRef
  );
  const [notes, setNotes] = useState(item.notes);
  const [newTaskLabel, setNewTaskLabel] = useState("");
  const [savedFlag, setSavedFlag] = useState(false);

  const parsedEst = parseFlexibleUsdInput(estRaw, estUnit);
  const parsedAct = parseFlexibleUsdInput(actRaw, actUnit);

  async function saveDetails(e: React.FormEvent) {
    e.preventDefault();
    const ok = await onSavePatch({
      title: title.trim() || item.title,
      department: department.trim(),
      primaryCategory,
      officialUrl: officialUrl.trim(),
      isLoanNotGrant,
      priority,
      estimatedAwardUsd: parsedEst,
      ...(item.stage === "awarded" ? { actualAwardUsd: parsedAct } : {}),
      customDeadlineAt: customDeadlineAt || null,
      remindMeAt: remindMeAt || null,
      ...(item.stage === "archived"
        ? {
            denialReasonCode,
            appealDeadlineAt: appealDeadlineAt || null,
          }
        : {}),
      portalSubmissionRef: portalSubmissionRef.trim(),
      notes,
    });
    if (ok) {
      setSavedFlag(true);
      setTimeout(() => setSavedFlag(false), 2200);
    }
  }

  async function addChecklistTask() {
    const label = newTaskLabel.trim();
    if (!label) return;
    const nextList = [
      ...item.checklistItems,
      {
        id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        label: label.slice(0, 220),
        required: true,
        completed: false,
        completedAt: null,
      },
    ];
    const ok = await onSavePatch({ checklistItems: nextList });
    if (ok) setNewTaskLabel("");
  }

  return (
    <div className="mt-3 border-t border-[#e8dfd1] pt-3.5">
      {item.stage === "archived" ? (
        <div className="mb-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
          {appealNavigatorEnabled && item.appealGuide ? (
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertCircleIcon size={14} />
                <span>
                  Appeal Navigator: {item.appealGuide.programArea} (
                  {item.appealGuide.typicalWindow})
                </span>
              </div>
              <ul className="list-disc space-y-0.5 pl-4">
                {item.appealGuide.actionSteps.map((st) => (
                  <li key={st}>{st}</li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <span className="text-[11px]">
                  {item.appealGuide.scamWarning}
                </span>
                <Link
                  href={item.appealGuide.freeAdvocateHref}
                  className="inline-flex items-center gap-1 font-semibold text-[#8a572a] underline"
                >
                  <span>{item.appealGuide.freeAdvocateLabel}</span>
                  <ArrowRightIcon size={12} />
                </Link>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                Basic ($19+) workspace plans add Denial Appeal Window timelines and
                Free Legal Aid links for tracked programs.
              </span>
              <Link href="/grants/pricing" className="font-semibold text-[#8a572a] underline">
                View Plans →
              </Link>
            </div>
          )}
        </div>
      ) : null}

      {/* Balanced 2-column Workspace: Details & Dates (Left) + Preparation Checklist (Right) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <form onSubmit={saveDetails} className="space-y-2.5 lg:col-span-7">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold text-[#3f2d22]">
                Program Title
              </label>
              <input
                type="text"
                required
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-0.5 h-8 w-full rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-2.5 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#3f2d22]">
                Agency / Department
              </label>
              <input
                type="text"
                maxLength={160}
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g. U.S. Dept. of Energy"
                className="mt-0.5 h-8 w-full rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-2.5 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#3f2d22]">
                Category
              </label>
              <select
                value={primaryCategory}
                onChange={(e) => setPrimaryCategory(e.target.value)}
                className="mt-0.5 h-8 w-full rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-2 text-xs"
              >
                {CATEGORY_REGISTRY.map((cat) => (
                  <option key={cat.code} value={cat.code}>
                    {cat.code} · {cat.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#3f2d22]">
                Official Portal URL
              </label>
              <input
                type="url"
                required
                value={officialUrl}
                onChange={(e) => setOfficialUrl(e.target.value)}
                className="mt-0.5 h-8 w-full rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-2.5 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#3f2d22]">
                Estimated Award{" "}
                {parsedEst !== null ? (
                  <span className="font-normal text-[#8a572a]">
                    ({formatCompactUsd(parsedEst)})
                  </span>
                ) : null}
              </label>
              <div className="mt-0.5 flex gap-1">
                <input
                  type="text"
                  value={estRaw}
                  onChange={(e) => setEstRaw(e.target.value)}
                  placeholder="e.g. 5000 or 2.5"
                  className="h-8 min-w-0 flex-1 rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-2.5 text-xs"
                />
                <select
                  aria-label="Estimated award unit"
                  value={estUnit}
                  onChange={(e) =>
                    setEstUnit(Number(e.target.value) as AmountUnitMultiplier)
                  }
                  className="h-8 rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-1.5 text-xs font-semibold"
                >
                  <option value={1}>$ Exact</option>
                  <option value={1000}>K</option>
                  <option value={1000000}>M</option>
                  <option value={1000000000}>B</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#3f2d22]">
                Priority &amp; Type
              </label>
              <div className="mt-0.5 flex items-center gap-2">
                <select
                  aria-label="Priority"
                  value={priority}
                  onChange={(e) =>
                    setPriority(e.target.value as PipelinePriority)
                  }
                  className="h-8 flex-1 rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-2 text-xs"
                >
                  <option value="high">High Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="low">Low Priority</option>
                </select>
                <label className="flex shrink-0 cursor-pointer items-center gap-1 text-[11px] text-[#3f2d22]">
                  <input
                    type="checkbox"
                    checked={isLoanNotGrant}
                    onChange={(e) => setIsLoanNotGrant(e.target.checked)}
                  />
                  <span>Loan</span>
                </label>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#3f2d22]">
                Deadline Date
              </label>
              <input
                type="date"
                value={customDeadlineAt}
                onChange={(e) => setCustomDeadlineAt(e.target.value)}
                className="mt-0.5 h-8 w-full rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#3f2d22]">
                Reminder Date
              </label>
              <input
                type="date"
                value={remindMeAt}
                onChange={(e) => setRemindMeAt(e.target.value)}
                className="mt-0.5 h-8 w-full rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-2 text-xs"
              />
            </div>

            <div className={item.stage === "awarded" ? "" : "sm:col-span-2"}>
              <label className="block text-[11px] font-semibold text-[#3f2d22]">
                Confirmation / Tracking Ref #
              </label>
              <input
                type="text"
                maxLength={80}
                value={portalSubmissionRef}
                onChange={(e) => setPortalSubmissionRef(e.target.value)}
                placeholder="Optional agency confirmation ID"
                className="mt-0.5 h-8 w-full rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-2.5 text-xs"
              />
            </div>

            {item.stage === "awarded" ? (
              <div>
                <label className="block text-[11px] font-semibold text-[#3f2d22]">
                  Actual Awarded{" "}
                  {parsedAct !== null ? (
                    <span className="font-normal text-[#8a572a]">
                      ({formatCompactUsd(parsedAct)})
                    </span>
                  ) : null}
                </label>
                <div className="mt-0.5 flex gap-1">
                  <input
                    type="text"
                    value={actRaw}
                    onChange={(e) => setActRaw(e.target.value)}
                    placeholder="Awarded amount"
                    className="h-8 min-w-0 flex-1 rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-2.5 text-xs"
                  />
                  <select
                    aria-label="Actual award unit"
                    value={actUnit}
                    onChange={(e) =>
                      setActUnit(Number(e.target.value) as AmountUnitMultiplier)
                    }
                    className="h-8 rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-1.5 text-xs font-semibold"
                  >
                    <option value={1}>$ Exact</option>
                    <option value={1000}>K</option>
                    <option value={1000000}>M</option>
                    <option value={1000000000}>B</option>
                  </select>
                </div>
              </div>
            ) : null}

            {item.stage === "archived" ? (
              <>
                <div>
                  <label className="block text-[11px] font-semibold text-[#3f2d22]">
                    Denial / Archive Reason
                  </label>
                  <select
                    value={denialReasonCode}
                    onChange={(e) =>
                      setDenialReasonCode(e.target.value as DenialReasonCode)
                    }
                    className="mt-0.5 h-8 w-full rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-2 text-xs"
                  >
                    {DENIAL_REASON_OPTIONS.map((opt) => (
                      <option key={opt.code} value={opt.code}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#3f2d22]">
                    Appeal Deadline
                  </label>
                  <input
                    type="date"
                    value={appealDeadlineAt}
                    onChange={(e) => setAppealDeadlineAt(e.target.value)}
                    className="mt-0.5 h-8 w-full rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-2 text-xs"
                  />
                </div>
              </>
            ) : null}

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-[#3f2d22]">
                Notes ({notes.length}/2000)
              </label>
              <textarea
                rows={2}
                maxLength={2000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Non-PII planning notes..."
                className="mt-0.5 w-full rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              disabled={busy}
              onClick={() => void onDelete()}
              className="text-xs font-medium text-red-700 hover:underline"
            >
              Remove Grant
            </button>

            <div className="flex items-center gap-2">
              {savedFlag ? (
                <span className="text-xs font-semibold text-emerald-700">
                  Saved ✓
                </span>
              ) : null}
              <button
                type="submit"
                disabled={busy}
                className="h-8 rounded-full bg-[#b3743c] px-4 text-xs font-semibold text-[#ffffff] hover:bg-[#9c612e] disabled:opacity-50"
              >
                {busy ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </form>

        {/* Independent Right Column: Checklist */}
        <div className="flex flex-col justify-between rounded-xl border border-[#ece3d5] bg-[#faf6f0] p-3 lg:col-span-5">
          <div>
            <p className="text-xs font-semibold text-[#1f140e]">
              Preparation Checklist (
              {item.checklistItems.filter((c) => c.completed).length}/
              {item.checklistItems.length})
            </p>

            <div className="mt-2 max-h-60 space-y-1.5 overflow-y-auto pr-0.5">
              {item.checklistItems.map((chk) => (
                <div
                  key={chk.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#e8dfd1] bg-[#ffffff] px-2.5 py-1.5 text-xs text-[#1f140e]"
                >
                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={chk.completed}
                      onChange={() => {
                        const nextList = item.checklistItems.map((c) =>
                          c.id === chk.id
                            ? { ...c, completed: !c.completed }
                            : c
                        );
                        void onSavePatch({ checklistItems: nextList });
                      }}
                    />
                    <span
                      className={`truncate ${
                        chk.completed ? "line-through opacity-60" : ""
                      }`}
                    >
                      {chk.label}
                    </span>
                  </label>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {chk.completed ? (
                      <CheckCircleIcon size={12} className="text-emerald-700" />
                    ) : null}
                    <button
                      type="button"
                      aria-label="Remove checklist task"
                      onClick={() => {
                        const nextList = item.checklistItems.filter(
                          (c) => c.id !== chk.id
                        );
                        void onSavePatch({ checklistItems: nextList });
                      }}
                      className="text-xs font-bold text-[#7a6557] hover:text-red-700"
                    >
                      ×
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-2.5 flex gap-1.5 border-t border-[#e8dfd1] pt-2.5">
            <input
              type="text"
              maxLength={220}
              value={newTaskLabel}
              onChange={(e) => setNewTaskLabel(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void addChecklistTask();
                }
              }}
              placeholder="Add checklist step..."
              className="h-8 min-w-0 flex-1 rounded-lg border border-[#cbb8a0] bg-[#ffffff] px-2.5 text-xs"
            />
            <button
              type="button"
              disabled={busy || !newTaskLabel.trim()}
              onClick={() => void addChecklistTask()}
              className="h-8 shrink-0 rounded-full bg-[#231710] px-3 text-xs font-semibold text-[#fbf7f2] disabled:opacity-50"
            >
              + Add
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PipelineWorkspace({
  initialItems,
  limit,
  appealNavigatorEnabled,
  compareMaxItems = 4,
}: PipelineWorkspaceProps) {
  const [items, setItems] = useState<PipelineItemDTO[]>(initialItems);
  const [stageFilter, setStageFilter] = useState<"all" | PipelineStage>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [textFilter, setTextFilter] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(
    initialItems[0]?.id ?? null
  );
  const [compareIds, setCompareIds] = useState<string[]>([]);

  // Add Drawer (Search Stored Grants vs Custom Grant)
  const [showAddDrawer, setShowAddDrawer] = useState(false);
  const [addMode, setAddMode] = useState<"catalog" | "custom">("catalog");

  // Search-triggered catalog lookup (never pre-loads all grants when unopened/empty)
  const [catSearchQ, setCatSearchQ] = useState("");
  const [catSearchCategory, setCatSearchCategory] = useState("all");
  const [hasSearchedCatalog, setHasSearchedCatalog] = useState(false);
  const [catalogHits, setCatalogHits] = useState<CatalogSearchHit[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [savingOppId, setSavingOppId] = useState<string | null>(null);

  // Custom Grant state
  const [manualTitle, setManualTitle] = useState("");
  const [manualDept, setManualDept] = useState("");
  const [manualUrl, setManualUrl] = useState("");
  const [manualCat, setManualCat] = useState("01");
  const [manualPriority, setManualPriority] =
    useState<PipelinePriority>("medium");
  const [manualIsLoan, setManualIsLoan] = useState(false);
  const [manualEstimateRaw, setManualEstimateRaw] = useState("");
  const [manualEstimateUnit, setManualEstimateUnit] =
    useState<AmountUnitMultiplier>(1);
  const [manualDeadline, setManualDeadline] = useState("");
  const [manualNotes, setManualNotes] = useState("");

  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const runCatalogSearch = useCallback(
    async (qVal: string, catVal: string) => {
      setHasSearchedCatalog(true);
      setCatalogLoading(true);
      try {
        const sp = new URLSearchParams();
        if (qVal.trim()) sp.set("q", qVal.trim());
        sp.set("category", catVal);
        sp.set("limit", "8");
        const res = await fetch(`/api/workspace/catalog-search?${sp.toString()}`);
        if (!res.ok) return;
        const data = (await res.json()) as {
          ok?: boolean;
          items?: CatalogSearchHit[];
        };
        if (data.ok && data.items) setCatalogHits(data.items);
      } catch {
        // ignore network hiccup
      } finally {
        setCatalogLoading(false);
      }
    },
    []
  );

  const savedOppIdSet = useMemo(
    () =>
      new Set(
        items
          .map((i) => i.opportunityId)
          .filter((id): id is string => Boolean(id))
      ),
    [items]
  );

  const visibleItems = useMemo(() => {
    const q = textFilter.trim().toLowerCase();
    return items.filter((item) => {
      if (stageFilter !== "all" && item.stage !== stageFilter) return false;
      if (categoryFilter !== "all" && item.primaryCategory !== categoryFilter) {
        return false;
      }
      if (q) {
        const hay = `${item.title} ${item.department} ${item.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, stageFilter, categoryFilter, textFilter]);

  const awardedTotal = items
    .filter((i) => i.stage === "awarded")
    .reduce((sum, i) => sum + (i.actualAwardUsd ?? i.estimatedAwardUsd ?? 0), 0);

  const parsedCustomEstimate = parseFlexibleUsdInput(
    manualEstimateRaw,
    manualEstimateUnit
  );

  function toggleCompare(id: string) {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= compareMaxItems) return prev;
      return [...prev, id];
    });
  }

  async function addCatalogGrant(hit: CatalogSearchHit) {
    setErrorMsg(null);
    setSavingOppId(hit.id);
    try {
      const res = await fetch("/api/workspace/pipeline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ opportunityId: hit.id }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        item?: PipelineItemDTO;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.item) {
        setErrorMsg(data.error || "Unable to add stored grant.");
        return;
      }
      setItems((prev) =>
        prev.some((p) => p.id === data.item!.id)
          ? prev
          : [data.item!, ...prev]
      );
      setShowAddDrawer(false);
      setStageFilter("all");
      setCategoryFilter("all");
      setExpandedId(data.item.id);
      window.dispatchEvent(new Event("fga-auth-changed"));
    } catch {
      setErrorMsg("Network error adding stored grant.");
    } finally {
      setSavingOppId(null);
    }
  }

  async function addCustomGrant(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setBusyId("create");
    try {
      const res = await fetch("/api/workspace/pipeline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: manualTitle.trim(),
          department: manualDept.trim(),
          officialUrl: manualUrl.trim(),
          primaryCategory: manualCat,
          priority: manualPriority,
          isLoanNotGrant: manualIsLoan,
          estimatedAwardUsd: parsedCustomEstimate,
          customDeadlineAt: manualDeadline || null,
          notes: manualNotes.trim(),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        item?: PipelineItemDTO;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.item) {
        setErrorMsg(data.error || "Unable to add custom grant.");
        return;
      }
      setItems((prev) => [data.item!, ...prev]);
      setStageFilter("all");
      setCategoryFilter("all");
      setExpandedId(data.item.id);
      setManualTitle("");
      setManualDept("");
      setManualUrl("");
      setManualEstimateRaw("");
      setManualDeadline("");
      setManualNotes("");
      setShowAddDrawer(false);
      window.dispatchEvent(new Event("fga-auth-changed"));
    } catch {
      setErrorMsg("Network error creating pipeline item.");
    } finally {
      setBusyId(null);
    }
  }

  async function patchItem(
    id: string,
    body: Record<string, unknown>
  ): Promise<boolean> {
    setBusyId(id);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/workspace/pipeline/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        item?: PipelineItemDTO;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.item) {
        setErrorMsg(data.error || "Unable to update pipeline item.");
        return false;
      }
      setItems((prev) => prev.map((it) => (it.id === id ? data.item! : it)));
      return true;
    } catch {
      setErrorMsg("Network error updating item.");
      return false;
    } finally {
      setBusyId(null);
    }
  }

  async function deleteItem(id: string) {
    setBusyId(id);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/workspace/pipeline/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setItems((prev) => prev.filter((it) => it.id !== id));
        setCompareIds((prev) => prev.filter((x) => x !== id));
        if (expandedId === id) setExpandedId(null);
        window.dispatchEvent(new Event("fga-auth-changed"));
      }
    } catch {
      setErrorMsg("Network error deleting item.");
    } finally {
      setBusyId(null);
    }
  }

  const pipelineExportParams = new URLSearchParams();
  if (stageFilter !== "all") pipelineExportParams.set("stages", stageFilter);
  if (categoryFilter !== "all") {
    pipelineExportParams.set("categories", categoryFilter);
  }
  const pipelineExportUrl = `/api/exports/pdf/pipeline${
    pipelineExportParams.toString() ? `?${pipelineExportParams.toString()}` : ""
  }`;

  return (
    <div className="space-y-3">
      {/* Compact Header Summary & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e4d8c8] bg-[#ffffff] px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
          <span>
            <strong className="text-sm text-[#1f140e]">{items.length}</strong>{" "}
            <span className="text-[#594436]">
              / {limit === -1 ? "∞" : limit} Saved
            </span>
          </span>
          <span>
            <strong className="text-sm text-[#1f140e]">
              {
                items.filter((i) =>
                  ["in_progress", "submitted", "waitlisted"].includes(i.stage)
                ).length
              }
            </strong>{" "}
            <span className="text-[#594436]">Active / Submitted</span>
          </span>
          <span title={formatUsd(awardedTotal)}>
            <strong className="text-sm text-[#8a572a]">
              {awardedTotal >= 1_000_000
                ? formatCompactUsd(awardedTotal)
                : formatUsd(awardedTotal)}
            </strong>{" "}
            <span className="text-[#594436]">Awarded</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddDrawer((prev) => !prev)}
            className="inline-flex h-9 items-center justify-center rounded-full bg-[#b3743c] px-4 text-xs font-semibold text-[#ffffff] hover:bg-[#9c612e]"
          >
            {showAddDrawer ? "Close Add Panel" : "+ Add Grant"}
          </button>
          <PdfDownloadButton
            endpointUrl={pipelineExportUrl}
            label="Export Pipeline PDF"
            variant="secondary"
            onErrorMsg={setErrorMsg}
          />
        </div>
      </div>

      {errorMsg ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-medium text-red-800"
        >
          {errorMsg}
        </div>
      ) : null}

      {/* Focused Add Drawer (Search Stored Grants vs Add Custom Grant) */}
      {showAddDrawer ? (
        <div className="rounded-xl border border-[#d6c5af] bg-[#ffffff] p-4 shadow-xs">
          <div className="flex flex-wrap items-center gap-2 border-b border-[#f0e7da] pb-2.5">
            <button
              type="button"
              onClick={() => setAddMode("catalog")}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold ${
                addMode === "catalog"
                  ? "bg-[#231710] text-[#fbf7f2]"
                  : "border border-[#d6c5af] bg-[#faf6f0] text-[#594436]"
              }`}
            >
              Search Site Catalog
            </button>
            <button
              type="button"
              onClick={() => setAddMode("custom")}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold ${
                addMode === "custom"
                  ? "bg-[#231710] text-[#fbf7f2]"
                  : "border border-[#d6c5af] bg-[#faf6f0] text-[#594436]"
              }`}
            >
              Add Custom Grant
            </button>
          </div>

          {addMode === "catalog" ? (
            <div className="mt-3 space-y-2.5">
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={catSearchQ}
                  onChange={(e) => setCatSearchQ(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void runCatalogSearch(catSearchQ, catSearchCategory);
                    }
                  }}
                  placeholder="Search stored grants (e.g. SNAP, Pell, LIHEAP, SBIR, FEMA)..."
                  className="h-9 min-w-0 flex-1 rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-3 text-xs"
                />
                <select
                  aria-label="Filter catalog category"
                  value={catSearchCategory}
                  onChange={(e) => {
                    const nextCat = e.target.value;
                    setCatSearchCategory(nextCat);
                    void runCatalogSearch(catSearchQ, nextCat);
                  }}
                  className="h-9 rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-2.5 text-xs sm:w-56"
                >
                  <option value="all">All Categories</option>
                  {CATEGORY_REGISTRY.map((cat) => (
                    <option key={cat.code} value={cat.code}>
                      {cat.code} · {cat.title}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() =>
                    void runCatalogSearch(catSearchQ, catSearchCategory)
                  }
                  className="h-9 shrink-0 rounded-full bg-[#231710] px-4 text-xs font-semibold text-[#fbf7f2]"
                >
                  Search
                </button>
              </div>

              {!hasSearchedCatalog ? (
                <p className="text-xs text-[#594436]">
                  Type a keyword or choose a category above to find grants stored
                  in the GrabGrant catalog.
                </p>
              ) : catalogLoading ? (
                <p className="py-2 text-xs text-[#594436]">Searching...</p>
              ) : catalogHits.length === 0 ? (
                <p className="py-2 text-xs text-[#594436]">
                  No stored programs matched. Try another keyword or switch to
                  Add Custom Grant.
                </p>
              ) : (
                <div className="max-h-56 divide-y divide-[#f0e7da] overflow-y-auto rounded-lg border border-[#e4d8c8]">
                  {catalogHits.map((hit) => {
                    const cat = getRegisteredCategoryByCode(hit.primaryCategory);
                    const alreadyAdded = savedOppIdSet.has(hit.id);
                    return (
                      <div
                        key={hit.id}
                        className="flex items-center justify-between gap-3 px-3 py-2 text-xs hover:bg-[#faf6f0]"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#1f140e]">
                            {hit.title}
                          </p>
                          <p className="truncate text-[11px] text-[#594436]">
                            {hit.primaryCategory} · {cat?.title || "Program"} ·{" "}
                            {hit.department}
                            {hit.benefitDisplayText
                              ? ` · ${hit.benefitDisplayText}`
                              : hit.estimatedAwardUsd
                                ? ` · ${formatCompactUsd(hit.estimatedAwardUsd)}`
                                : ""}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={alreadyAdded || savingOppId === hit.id}
                          onClick={() => void addCatalogGrant(hit)}
                          className={`h-7 shrink-0 rounded-full px-3 text-[11px] font-semibold ${
                            alreadyAdded
                              ? "bg-emerald-700 text-[#ffffff]"
                              : "bg-[#b3743c] text-[#ffffff] hover:bg-[#9c612e]"
                          }`}
                        >
                          {alreadyAdded
                            ? "Added ✓"
                            : savingOppId === hit.id
                              ? "..."
                              : "+ Add"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <form
              onSubmit={addCustomGrant}
              className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-6"
            >
              <div className="lg:col-span-2">
                <label className="block text-[11px] font-semibold text-[#3f2d22]">
                  Grant / Program Title *
                </label>
                <input
                  type="text"
                  required
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  placeholder="e.g. Clean Hydrogen Regional Grant"
                  className="mt-0.5 h-8 w-full rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#3f2d22]">
                  Category *
                </label>
                <select
                  value={manualCat}
                  onChange={(e) => setManualCat(e.target.value)}
                  className="mt-0.5 h-8 w-full rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-2 text-xs"
                >
                  {CATEGORY_REGISTRY.map((cat) => (
                    <option key={cat.code} value={cat.code}>
                      {cat.code} · {cat.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2">
                <label className="block text-[11px] font-semibold text-[#3f2d22]">
                  Official Portal URL *
                </label>
                <input
                  type="url"
                  required
                  value={manualUrl}
                  onChange={(e) => setManualUrl(e.target.value)}
                  placeholder="https://official.gov/program"
                  className="mt-0.5 h-8 w-full rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#3f2d22]">
                  Priority
                </label>
                <select
                  value={manualPriority}
                  onChange={(e) =>
                    setManualPriority(e.target.value as PipelinePriority)
                  }
                  className="mt-0.5 h-8 w-full rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-2 text-xs"
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>

              <div className="lg:col-span-2">
                <label className="block text-[11px] font-semibold text-[#3f2d22]">
                  Agency / Department
                </label>
                <input
                  type="text"
                  value={manualDept}
                  onChange={(e) => setManualDept(e.target.value)}
                  placeholder="e.g. U.S. Dept. of Energy"
                  className="mt-0.5 h-8 w-full rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-2.5 text-xs"
                />
              </div>

              <div className="lg:col-span-2">
                <label className="block text-[11px] font-semibold text-[#3f2d22]">
                  Est. Award{" "}
                  {parsedCustomEstimate !== null ? (
                    <span className="font-normal text-[#8a572a]">
                      ({formatCompactUsd(parsedCustomEstimate)})
                    </span>
                  ) : null}
                </label>
                <div className="mt-0.5 flex gap-1">
                  <input
                    type="text"
                    value={manualEstimateRaw}
                    onChange={(e) => setManualEstimateRaw(e.target.value)}
                    placeholder="e.g. 5000 or 2.5"
                    className="h-8 min-w-0 flex-1 rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-2.5 text-xs"
                  />
                  <select
                    aria-label="Custom grant amount unit"
                    value={manualEstimateUnit}
                    onChange={(e) =>
                      setManualEstimateUnit(
                        Number(e.target.value) as AmountUnitMultiplier
                      )
                    }
                    className="h-8 rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-1.5 text-xs font-semibold"
                  >
                    <option value={1}>$ Exact</option>
                    <option value={1000}>K</option>
                    <option value={1000000}>M</option>
                    <option value={1000000000}>B</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#3f2d22]">
                  Deadline Date
                </label>
                <input
                  type="date"
                  value={manualDeadline}
                  onChange={(e) => setManualDeadline(e.target.value)}
                  className="mt-0.5 h-8 w-full rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-2 text-xs"
                />
              </div>

              <div className="flex items-end pb-1">
                <label className="flex cursor-pointer items-center gap-1.5 text-xs text-[#3f2d22]">
                  <input
                    type="checkbox"
                    checked={manualIsLoan}
                    onChange={(e) => setManualIsLoan(e.target.checked)}
                  />
                  <span>Repayable Loan</span>
                </label>
              </div>

              <div className="sm:col-span-2 lg:col-span-5">
                <input
                  type="text"
                  maxLength={2000}
                  value={manualNotes}
                  onChange={(e) => setManualNotes(e.target.value)}
                  placeholder="Optional non-PII notes..."
                  className="h-8 w-full rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-2.5 text-xs"
                />
              </div>

              <div>
                <button
                  type="submit"
                  disabled={busyId === "create"}
                  className="h-8 w-full rounded-full bg-[#231710] px-4 text-xs font-semibold text-[#fbf7f2] hover:bg-[#3c291d]"
                >
                  {busyId === "create" ? "Saving..." : "Save to Pipeline"}
                </button>
              </div>
            </form>
          )}
        </div>
      ) : null}

      {/* Single Clean Filter & Compare Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e4d8c8] bg-[#ffffff] px-3 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by stage"
            value={stageFilter}
            onChange={(e) =>
              setStageFilter(e.target.value as "all" | PipelineStage)
            }
            className="h-8 rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-2.5 text-xs font-medium"
          >
            <option value="all">All Stages ({items.length})</option>
            {PIPELINE_STAGE_LIST.map((st) => (
              <option key={st} value={st}>
                {STAGE_LABELS[st]} ({items.filter((i) => i.stage === st).length})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-8 rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-2.5 text-xs font-medium"
          >
            <option value="all">All Categories</option>
            {CATEGORY_REGISTRY.map((cat) => {
              const count = items.filter(
                (i) => i.primaryCategory === cat.code
              ).length;
              return (
                <option key={cat.code} value={cat.code}>
                  {cat.code} · {cat.title} ({count})
                </option>
              );
            })}
          </select>

          <input
            type="text"
            value={textFilter}
            onChange={(e) => setTextFilter(e.target.value)}
            placeholder="Search saved grants..."
            className="h-8 rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-2.5 text-xs"
          />
        </div>

        {items.length >= 2 ? (
          <div className="flex items-center gap-2 text-xs">
            {compareIds.length > 0 ? (
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="font-medium text-[#594436] hover:underline"
              >
                Clear ({compareIds.length})
              </button>
            ) : null}
            <PdfDownloadButton
              endpointUrl={`/api/exports/pdf/compare?ids=${encodeURIComponent(
                compareIds.join(",")
              )}`}
              label={`Compare PDF (${compareIds.length}/${compareMaxItems})`}
              variant="outline"
              disabled={compareIds.length < 2}
              onErrorMsg={setErrorMsg}
            />
          </div>
        ) : null}
      </div>

      {/* Saved Pipeline Cards */}
      {visibleItems.length === 0 ? (
        <div className="rounded-xl border border-[#e4d8c8] bg-[#ffffff] p-6 text-center text-xs text-[#594436]">
          No saved grants match this filter. Click{" "}
          <strong>+ Add Grant</strong> above to search our catalog or add a
          custom program.
        </div>
      ) : (
        <div className="space-y-2.5">
          {visibleItems.map((item) => {
            const expanded = expandedId === item.id;
            const cat = getRegisteredCategoryByCode(item.primaryCategory);
            const doneCount = item.checklistItems.filter((c) => c.completed).length;
            const safeUrl = isSafeHttpUrl(item.officialUrl)
              ? item.officialUrl
              : null;
            const amountLabel =
              item.stage === "awarded" && item.actualAwardUsd !== null
                ? `Awarded ${formatCompactUsd(item.actualAwardUsd)}`
                : item.estimatedAwardUsd !== null
                  ? `Est. ${formatCompactUsd(item.estimatedAwardUsd)}`
                  : null;
            const deadline = item.customDeadlineAt ?? item.agencyCloseDate;

            return (
              <div
                key={item.id}
                className="rounded-xl border border-[#e4d8c8] bg-[#ffffff] p-4"
              >
                <div className="flex flex-col justify-between gap-2.5 lg:flex-row lg:items-center">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="truncate text-sm font-semibold text-[#1f140e]">
                        {item.title}
                      </h3>
                      {item.isLoanNotGrant ? (
                        <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                          Loan
                        </span>
                      ) : null}
                    </div>

                    <p className="mt-0.5 truncate text-xs text-[#594436]">
                      {item.primaryCategory} · {cat?.title || "Program"}
                      {item.department ? ` · ${item.department}` : ""}
                      {amountLabel ? ` · ${amountLabel}` : ""}
                      {deadline ? ` · Due ${deadline.slice(0, 10)}` : ""}
                      {` · Checklist ${doneCount}/${item.checklistItems.length}`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <select
                      aria-label="Update stage"
                      value={item.stage}
                      disabled={busyId === item.id}
                      onChange={(e) =>
                        void patchItem(item.id, { stage: e.target.value })
                      }
                      className="h-8 rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-2 text-xs font-medium text-[#1f140e]"
                    >
                      {PIPELINE_STAGE_LIST.map((st) => (
                        <option key={st} value={st}>
                          {STAGE_LABELS[st]}
                        </option>
                      ))}
                    </select>

                    {safeUrl ? (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 items-center gap-1 rounded-full border border-[#d6c5af] px-2.5 text-xs font-medium text-[#3f2d22] hover:border-[#b3743c]"
                      >
                        <span>Portal</span>
                        <ExternalLinkIcon size={11} />
                      </a>
                    ) : null}

                    <label className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-xs font-medium text-[#3f2d22]">
                      <input
                        type="checkbox"
                        checked={compareIds.includes(item.id)}
                        onChange={() => toggleCompare(item.id)}
                      />
                      <span>Compare</span>
                    </label>

                    <PdfDownloadButton
                      endpointUrl={`/api/exports/pdf/opportunity/${encodeURIComponent(
                        item.id
                      )}`}
                      label="PDF"
                      variant="outline"
                      onErrorMsg={setErrorMsg}
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(expanded ? null : item.id)
                      }
                      className="h-8 rounded-full bg-[#231710] px-3 text-xs font-semibold text-[#fbf7f2] hover:bg-[#3c291d]"
                    >
                      {expanded ? "Hide" : "Edit & Checklist"}
                    </button>
                  </div>
                </div>

                {expanded ? (
                  <PipelineItemEditor
                    key={item.id}
                    item={item}
                    busy={busyId === item.id}
                    appealNavigatorEnabled={appealNavigatorEnabled}
                    onSavePatch={(body) => patchItem(item.id, body)}
                    onDelete={() => deleteItem(item.id)}
                  />
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
