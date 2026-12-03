"use client";

import Link from "next/link";
import { useState } from "react";
import PdfDownloadButton from "@/components/exports/PdfDownloadButton";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  ExternalLinkIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import { CATEGORY_REGISTRY } from "@/config/categories/category-registry";
import { isSafeHttpUrl } from "@/lib/formatting/display";
import type { PipelineStage } from "@/models/PipelineItem";
import { PIPELINE_STAGE_LIST, type PipelineItemDTO } from "@/types/workspace";

interface PipelineWorkspaceProps {
  initialItems: PipelineItemDTO[];
  limit: number;
  appealNavigatorEnabled: boolean;
  compareMaxItems?: number;
}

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

export default function PipelineWorkspace({
  initialItems,
  limit,
  appealNavigatorEnabled,
  compareMaxItems = 4,
}: PipelineWorkspaceProps) {
  const [items, setItems] = useState<PipelineItemDTO[]>(initialItems);
  const [stageFilter, setStageFilter] = useState<"all" | PipelineStage>("all");
  const [expandedId, setExpandedId] = useState<string | null>(
    initialItems[0]?.id ?? null
  );
  const [showAddForm, setShowAddForm] = useState(false);
  const [manualTitle, setManualTitle] = useState("");
  const [manualUrl, setManualUrl] = useState("");
  const [manualCat, setManualCat] = useState("01");
  const [manualEstimate, setManualEstimate] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  function toggleCompare(id: string) {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= compareMaxItems) return prev;
      return [...prev, id];
    });
  }

  const visibleItems =
    stageFilter === "all"
      ? items
      : items.filter((i) => i.stage === stageFilter);

  const awardedTotal = items
    .filter((i) => i.stage === "awarded")
    .reduce((sum, i) => sum + (i.actualAwardUsd ?? i.estimatedAwardUsd ?? 0), 0);

  async function addManualProgram(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setBusyId("create");
    try {
      const res = await fetch("/api/workspace/pipeline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: manualTitle,
          officialUrl: manualUrl,
          primaryCategory: manualCat,
          estimatedAwardUsd: manualEstimate ? Number(manualEstimate) : null,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        item?: PipelineItemDTO;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.item) {
        setErrorMsg(data.error || "Unable to add program.");
        setBusyId(null);
        return;
      }
      setItems((prev) => [data.item!, ...prev]);
      setExpandedId(data.item.id);
      setManualTitle("");
      setManualUrl("");
      setManualEstimate("");
      setShowAddForm(false);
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
  ): Promise<void> {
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
        setBusyId(null);
        return;
      }
      setItems((prev) => prev.map((it) => (it.id === id ? data.item! : it)));
    } catch {
      setErrorMsg("Network error updating item.");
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
        window.dispatchEvent(new Event("fga-auth-changed"));
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* KPI & Controls Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4">
          <p className="text-xs font-medium text-[#594436]">Saved Grants</p>
          <p className="mt-1 text-2xl font-bold text-[#1f140e]">
            {items.length} / {limit === -1 ? "∞" : limit}
          </p>
        </div>
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4">
          <p className="text-xs font-medium text-[#594436]">Submitted / Active</p>
          <p className="mt-1 text-2xl font-bold text-[#1f140e]">
            {
              items.filter((i) =>
                ["in_progress", "submitted", "waitlisted"].includes(i.stage)
              ).length
            }
          </p>
        </div>
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4">
          <p className="text-xs font-medium text-[#594436]">Total Awarded</p>
          <p className="mt-1 text-2xl font-bold text-[#8a572a]">
            ${awardedTotal.toLocaleString("en-US")}
          </p>
        </div>
        <div className="flex flex-col justify-center gap-2 rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4">
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-full bg-[#b3743c] px-4 py-1.5 text-xs font-semibold text-[#ffffff] hover:bg-[#9c612e]"
          >
            <span>{showAddForm ? "Close Form" : "+ Add Custom Grant"}</span>
          </button>
          <PdfDownloadButton
            endpointUrl={`/api/exports/pdf/pipeline${
              stageFilter !== "all"
                ? `?stages=${encodeURIComponent(stageFilter)}`
                : ""
            }`}
            label="Export Pipeline PDF"
            variant="secondary"
            fullWidth
            onErrorMsg={setErrorMsg}
          />
        </div>
      </div>

      {/* Compare Tray Bar */}
      {items.length >= 2 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e4d8c8] bg-[#ffffff] px-4 py-3 text-xs">
          <span className="text-[#594436]">
            Select <strong>2–{compareMaxItems}</strong> programs via{" "}
            <strong>Compare</strong> to export a side-by-side decision matrix PDF (
            {compareIds.length} selected).
          </span>
          <div className="flex items-center gap-2">
            {compareIds.length > 0 ? (
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="font-semibold text-[#594436] hover:underline"
              >
                Clear
              </button>
            ) : null}
            <PdfDownloadButton
              endpointUrl={`/api/exports/pdf/compare?ids=${encodeURIComponent(
                compareIds.join(",")
              )}`}
              label={`Export Compare PDF (${compareIds.length})`}
              variant="outline"
              disabled={compareIds.length < 2}
              onErrorMsg={setErrorMsg}
            />
          </div>
        </div>
      ) : null}

      {/* Zero PII Guardrail */}
      <div className="flex items-start gap-2 rounded-xl border border-[#d6c5af] bg-[#ffffff] px-4 py-3 text-xs text-[#594436]">
        <ShieldCheckIcon size={15} className="mt-0.5 shrink-0 text-[#8a572a]" />
        <span>
          <strong>Privacy Notice:</strong> Never store SSNs, tax return files,
          bank numbers, or `.gov` portal passwords inside notes or reference
          fields. Use public agency tracking numbers only.
        </span>
      </div>

      {errorMsg ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
        >
          {errorMsg}
        </div>
      ) : null}

      {showAddForm ? (
        <form
          onSubmit={addManualProgram}
          className="grid grid-cols-1 gap-3 rounded-2xl border border-[#d6c5af] bg-[#ffffff] p-5 sm:grid-cols-2 lg:grid-cols-6"
        >
          <input
            type="text"
            required
            value={manualTitle}
            onChange={(e) => setManualTitle(e.target.value)}
            placeholder="Program Name (e.g. City Rental Relief)"
            className="h-10 rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3 text-sm lg:col-span-2"
          />
          <input
            type="url"
            required
            value={manualUrl}
            onChange={(e) => setManualUrl(e.target.value)}
            placeholder="https://official.gov/program"
            className="h-10 rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3 text-sm"
          />
          <select
            aria-label="Category"
            value={manualCat}
            onChange={(e) => setManualCat(e.target.value)}
            className="h-10 rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3 text-sm"
          >
            {CATEGORY_REGISTRY.map((cat) => (
              <option key={cat.code} value={cat.code}>
                {cat.title}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={0}
            value={manualEstimate}
            onChange={(e) => setManualEstimate(e.target.value)}
            placeholder="Est. Amount ($)"
            className="h-10 rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3 text-sm"
          />
          <button
            type="submit"
            disabled={busyId === "create"}
            className="h-10 rounded-full bg-[#231710] px-4 text-xs font-semibold text-[#fbf7f2] hover:bg-[#3c291d]"
          >
            {busyId === "create" ? "Saving..." : "Save to Pipeline"}
          </button>
        </form>
      ) : null}

      {/* Stage Filter Pills */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setStageFilter("all")}
          className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
            stageFilter === "all"
              ? "bg-[#231710] text-[#fbf7f2]"
              : "border border-[#d6c5af] bg-[#ffffff] text-[#594436]"
          }`}
        >
          All ({items.length})
        </button>
        {PIPELINE_STAGE_LIST.map((st) => {
          const count = items.filter((i) => i.stage === st).length;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStageFilter(st)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                stageFilter === st
                  ? "bg-[#b3743c] text-[#ffffff]"
                  : "border border-[#d6c5af] bg-[#ffffff] text-[#594436]"
              }`}
            >
              {STAGE_LABELS[st]} ({count})
            </button>
          );
        })}
      </div>

      {/* Pipeline Cards */}
      {visibleItems.length === 0 ? (
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-8 text-center">
          <p className="text-base font-semibold text-[#1f140e]">
            No programs in this pipeline stage yet
          </p>
          <p className="mt-1 text-xs text-[#594436]">
            Browse{" "}
            <Link href="/finder" className="font-semibold text-[#8a572a] underline">
              Aid &amp; Grant Matcher
            </Link>{" "}
            and click &ldquo;Save&rdquo; on any grant to track deadlines and checklists.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleItems.map((item) => {
            const expanded = expandedId === item.id;
            const doneCount = item.checklistItems.filter((c) => c.completed).length;
            const safeUrl = isSafeHttpUrl(item.officialUrl)
              ? item.officialUrl
              : null;

            return (
              <div
                key={item.id}
                className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                      <span className="rounded-full bg-[#f7efe3] px-2.5 py-0.5 text-[#8a572a]">
                        {STAGE_LABELS[item.stage]}
                      </span>
                      {item.isLoanNotGrant ? (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-900">
                          Repayable Loan
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-emerald-800">
                          Grant / Aid
                        </span>
                      )}
                      <span className="text-[#594436]">
                        Checklist: {doneCount}/{item.checklistItems.length}
                      </span>
                    </div>

                    <h3 className="mt-2 text-base font-semibold text-[#1f140e]">
                      {item.title}
                    </h3>
                    {item.department ? (
                      <p className="text-xs text-[#594436]">{item.department}</p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="Update stage"
                      value={item.stage}
                      disabled={busyId === item.id}
                      onChange={(e) =>
                        void patchItem(item.id, { stage: e.target.value })
                      }
                      className="h-9 rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-2.5 text-xs font-semibold text-[#1f140e]"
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
                        className="inline-flex h-9 items-center gap-1 rounded-full border border-[#d6c5af] px-3 text-xs font-semibold text-[#3f2d22] hover:border-[#b3743c]"
                      >
                        <span>Portal</span>
                        <ExternalLinkIcon size={12} />
                      </a>
                    ) : null}

                    <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#d6c5af] bg-[#faf6f0] px-3 text-xs font-semibold text-[#3f2d22]">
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
                      label="Packet PDF"
                      variant="outline"
                      onErrorMsg={setErrorMsg}
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(expanded ? null : item.id)
                      }
                      className="h-9 rounded-full bg-[#231710] px-3.5 text-xs font-semibold text-[#fbf7f2]"
                    >
                      {expanded ? "Hide Details" : "Checklists & Notes"}
                    </button>
                  </div>
                </div>

                {/* Denial Troubleshooting & Appeal Navigator Banner */}
                {item.stage === "archived" ? (
                  <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
                    {item.appealGuide ? (
                      <div className="space-y-2">
                        <div className="flex items-center gap-1.5 font-semibold">
                          <AlertCircleIcon size={15} />
                          <span>
                            Denial Troubleshooting &amp; Appeal Navigator:{" "}
                            {item.appealGuide.programArea}
                          </span>
                        </div>
                        <p>
                          <strong>Typical Reconsideration Window:</strong>{" "}
                          {item.appealGuide.typicalWindow}
                        </p>
                        <ul className="list-disc space-y-1 pl-5">
                          {item.appealGuide.actionSteps.map((st) => (
                            <li key={st}>{st}</li>
                          ))}
                        </ul>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <span className="text-[11px] font-medium text-amber-900">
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
                          Need appeal windows and free Legal Aid / VSO routing
                          for denied programs?
                        </span>
                        {!appealNavigatorEnabled ? (
                          <Link
                            href="/pricing"
                            className="font-semibold text-[#8a572a] underline"
                          >
                            Unlock Appeal Navigator (Basic+) →
                          </Link>
                        ) : null}
                      </div>
                    )}
                  </div>
                ) : null}

                {expanded ? (
                  <div className="mt-4 space-y-4 border-t border-[#f0e7da] pt-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#8a572a]">
                        Preparation Checklist
                      </p>
                      <div className="mt-2 space-y-2">
                        {item.checklistItems.map((chk) => (
                          <label
                            key={chk.id}
                            className="flex cursor-pointer items-center gap-2.5 rounded-lg bg-[#faf6f0] px-3 py-2 text-xs text-[#1f140e]"
                          >
                            <input
                              type="checkbox"
                              checked={chk.completed}
                              onChange={() => {
                                const nextList = item.checklistItems.map((c) =>
                                  c.id === chk.id
                                    ? { ...c, completed: !c.completed }
                                    : c
                                );
                                void patchItem(item.id, {
                                  checklistItems: nextList,
                                });
                              }}
                            />
                            <span
                              className={
                                chk.completed ? "line-through opacity-60" : ""
                              }
                            >
                              {chk.label}
                            </span>
                            {chk.completed ? (
                              <CheckCircleIcon
                                size={13}
                                className="ml-auto shrink-0 text-emerald-700"
                              />
                            ) : null}
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-[#3f2d22]">
                          Agency Confirmation / Reference #
                        </label>
                        <input
                          type="text"
                          defaultValue={item.portalSubmissionRef}
                          onBlur={(e) => {
                            if (e.target.value !== item.portalSubmissionRef) {
                              void patchItem(item.id, {
                                portalSubmissionRef: e.target.value,
                              });
                            }
                          }}
                          placeholder="Optional public tracking ID"
                          className="mt-1 h-9 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3 text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#3f2d22]">
                          Notes
                        </label>
                        <input
                          type="text"
                          defaultValue={item.notes}
                          onBlur={(e) => {
                            if (e.target.value !== item.notes) {
                              void patchItem(item.id, { notes: e.target.value });
                            }
                          }}
                          placeholder="Add non-sensitive reminders..."
                          className="mt-1 h-9 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3 text-xs"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => void deleteItem(item.id)}
                        className="text-xs font-semibold text-red-700 hover:underline"
                      >
                        Remove from Pipeline
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
