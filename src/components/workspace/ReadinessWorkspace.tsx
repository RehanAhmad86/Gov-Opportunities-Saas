"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import PdfDownloadButton from "@/components/exports/PdfDownloadButton";
import { CheckCircleIcon, ShieldCheckIcon } from "@/components/ui/Icons";
import CompactReadinessContactCard from "@/components/workspace/CompactReadinessContactCard";
import { getQuizQuestionsForTrack } from "@/config/compliance/readiness-quiz";
import type { ReadinessStatus, ReadinessTrack } from "@/models/DocumentReadiness";
import type {
  DocumentReadinessDTO,
  ReadinessCustomFieldDTO,
} from "@/types/workspace";

interface ReadinessWorkspaceProps {
  initialItems: DocumentReadinessDTO[];
  accessLevel: "none" | "household" | "household_and_track_b";
  initialAuthenticated?: boolean;
  initialUser?: {
    fullName: string;
    email: string;
  };
}

type StatusFilterKey = "all" | "ready" | "missing" | "attention";

function checkGrantsGovFilenameLocal(raw: string): {
  valid: boolean;
  issues: string[];
  suggested: string;
} {
  const trimmed = raw.trim();
  const issues: string[] = [];
  if (!trimmed) issues.push("Enter a PDF filename to validate.");
  if (trimmed.length >= 50) {
    issues.push(`Too long (${trimmed.length} chars) — must be < 50 characters.`);
  }
  if (/\s/.test(trimmed)) issues.push("Spaces are disallowed on federal portals.");
  if (/[^A-Za-z0-9._-]/.test(trimmed)) {
    issues.push("Use only A–Z, a–z, 0–9, dots, hyphens, or underscores.");
  }
  if (trimmed && !/\.pdf$/i.test(trimmed)) {
    issues.push("Should end with .pdf extension.");
  }
  const cleanBase = trimmed
    .replace(/\s+/g, "_")
    .replace(/[^A-Za-z0-9._-]/g, "")
    .slice(0, 44);
  const suggested = cleanBase.toLowerCase().endsWith(".pdf")
    ? cleanBase
    : `${cleanBase.replace(/\.+$/, "") || "narrative_attachment"}.pdf`;

  return { valid: issues.length === 0 && Boolean(trimmed), issues, suggested };
}

export default function ReadinessWorkspace({
  initialItems,
  accessLevel,
  initialAuthenticated = true,
  initialUser,
}: ReadinessWorkspaceProps) {
  const [items, setItems] = useState<DocumentReadinessDTO[]>(initialItems);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilterKey>("all");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Interactive 10-question quiz state
  const [quizTrack, setQuizTrack] = useState<ReadinessTrack>("household");
  const [quizAnswers, setQuizAnswers] = useState<
    Record<string, Record<string, boolean>>
  >(() => {
    const map: Record<string, Record<string, boolean>> = {
      household: {},
      track_b_org: {},
    };
    for (const it of initialItems) {
      map[it.track][it.itemKey] = it.status === "ready";
    }
    return map;
  });
  const [syncingQuiz, setSyncingQuiz] = useState(false);

  // Add custom document form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [newTrack, setNewTrack] = useState<ReadinessTrack>("household");
  const [newCategoryTag, setNewCategoryTag] = useState("Custom");
  const [newRequiredFor, setNewRequiredFor] = useState("");
  const [newStatus, setNewStatus] = useState<ReadinessStatus>("missing");
  const [newFreshDate, setNewFreshDate] = useState("");
  const [newNotes, setNewNotes] = useState("");
  const [newCustomFields, setNewCustomFields] = useState<
    ReadinessCustomFieldDTO[]
  >([]);
  const [creatingDoc, setCreatingDoc] = useState(false);

  // Inline editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editCategoryTag, setEditCategoryTag] = useState("");
  const [editRequiredFor, setEditRequiredFor] = useState("");
  const [editReminderDays, setEditReminderDays] = useState(14);
  const [editNotes, setEditNotes] = useState("");
  const [editCustomFields, setEditCustomFields] = useState<
    ReadinessCustomFieldDTO[]
  >([]);

  const [filenameInput, setFilenameInput] = useState(
    "Project Narrative (Final v2)!.pdf"
  );

  const quizQuestions = useMemo(
    () => getQuizQuestionsForTrack(quizTrack),
    [quizTrack]
  );
  const activeAnswers = quizAnswers[quizTrack] ?? {};
  const answeredCount = quizQuestions.filter(
    (q) => activeAnswers[q.itemKey] !== undefined
  ).length;
  const quizHaveList = quizQuestions.filter(
    (q) => activeAnswers[q.itemKey] === true
  );
  const quizMissingList = quizQuestions.filter(
    (q) => activeAnswers[q.itemKey] === false
  );

  const canSaveTrackInQuiz =
    accessLevel === "household_and_track_b" ||
    (accessLevel === "household" && quizTrack === "household");

  const readyItemsCount = items.filter((i) => i.status === "ready").length;
  const missingItemsCount = items.filter((i) => i.status === "missing").length;
  const attentionItemsCount = items.filter(
    (i) => i.status === "expiring" || i.status === "expired"
  ).length;
  const completionPct =
    items.length > 0 ? Math.round((readyItemsCount / items.length) * 100) : 0;

  const filteredItems = useMemo(() => {
    if (statusFilter === "ready") return items.filter((i) => i.status === "ready");
    if (statusFilter === "missing")
      return items.filter((i) => i.status === "missing");
    if (statusFilter === "attention")
      return items.filter(
        (i) => i.status === "expiring" || i.status === "expired"
      );
    return items;
  }, [items, statusFilter]);

  const householdItems = filteredItems.filter((i) => i.track === "household");
  const orgItems = filteredItems.filter((i) => i.track === "track_b_org");
  const filenameCheck = checkGrantsGovFilenameLocal(filenameInput);

  function setQuizAnswer(itemKey: string, ready: boolean) {
    setQuizAnswers((prev) => ({
      ...prev,
      [quizTrack]: {
        ...(prev[quizTrack] ?? {}),
        [itemKey]: ready,
      },
    }));
  }

  async function handleSyncQuizToChecklist() {
    if (!canSaveTrackInQuiz) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    const payloadAnswers = quizQuestions
      .filter((q) => activeAnswers[q.itemKey] !== undefined)
      .map((q) => ({
        itemKey: q.itemKey,
        label: q.docTitle,
        categoryTag: q.categoryTag,
        notes: q.helperTip,
        ready: Boolean(activeAnswers[q.itemKey]),
      }));

    if (payloadAnswers.length === 0) {
      setErrorMsg("Answer at least one quiz question first.");
      return;
    }

    setSyncingQuiz(true);
    try {
      const res = await fetch("/api/workspace/readiness/quiz-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ track: quizTrack, answers: payloadAnswers }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        items?: DocumentReadinessDTO[];
        error?: string;
      };
      if (!res.ok || !data.ok || !data.items) {
        setErrorMsg(data.error || "Unable to sync quiz answers.");
      } else {
        setItems(data.items);
        setSuccessMsg(
          `Synced ${payloadAnswers.length} quiz checks into your tracked checklist.`
        );
      }
    } catch {
      setErrorMsg("Network error while syncing quiz answers.");
    } finally {
      setSyncingQuiz(false);
    }
  }

  async function updateStatus(id: string, status: ReadinessStatus) {
    setBusyId(id);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`/api/workspace/readiness/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        item?: DocumentReadinessDTO;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.item) {
        setErrorMsg(data.error || "Unable to update status.");
      } else {
        setItems((prev) => prev.map((it) => (it.id === id ? data.item! : it)));
      }
    } finally {
      setBusyId(null);
    }
  }

  async function updateExpiryDate(id: string, dateVal: string) {
    setBusyId(id);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/workspace/readiness/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ freshUntilDate: dateVal || null }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        item?: DocumentReadinessDTO;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.item) {
        setErrorMsg(data.error || "Unable to save expiration date.");
      } else {
        setItems((prev) => prev.map((it) => (it.id === id ? data.item! : it)));
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreateCustomDoc(e: React.FormEvent) {
    e.preventDefault();
    if (!newLabel.trim()) return;
    setCreatingDoc(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const cleanCustomFields = newCustomFields
        .map((f) => ({ label: f.label.trim(), value: f.value.trim() }))
        .filter((f) => f.label.length > 0);

      const res = await fetch("/api/workspace/readiness", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          track: accessLevel === "household_and_track_b" ? newTrack : "household",
          label: newLabel.trim(),
          categoryTag: newCategoryTag.trim() || "Custom",
          requiredFor: newRequiredFor.trim(),
          status: newStatus,
          freshUntilDate: newFreshDate || null,
          notes: newNotes.trim(),
          customFields: cleanCustomFields,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        item?: DocumentReadinessDTO;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.item) {
        setErrorMsg(data.error || "Unable to add custom document.");
      } else {
        setItems((prev) => [...prev, data.item!]);
        setNewLabel("");
        setNewRequiredFor("");
        setNewFreshDate("");
        setNewNotes("");
        setNewCustomFields([]);
        setShowAddForm(false);
        setSuccessMsg("Custom document added to your checklist.");
      }
    } catch {
      setErrorMsg("Network error while adding custom document.");
    } finally {
      setCreatingDoc(false);
    }
  }

  function startEditing(item: DocumentReadinessDTO) {
    setEditingId(item.id);
    setEditLabel(item.label);
    setEditCategoryTag(item.categoryTag || "");
    setEditRequiredFor(item.requiredFor || "");
    setEditReminderDays(item.reminderDaysBefore || 14);
    setEditNotes(item.notes || "");
    setEditCustomFields(
      item.customFields.length > 0
        ? item.customFields.map((f) => ({ ...f }))
        : []
    );
  }

  async function saveEdits(id: string) {
    if (!editLabel.trim()) {
      setErrorMsg("Document name cannot be empty.");
      return;
    }
    setBusyId(id);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const cleanCustomFields = editCustomFields
        .map((f) => ({ label: f.label.trim(), value: f.value.trim() }))
        .filter((f) => f.label.length > 0);

      const res = await fetch(`/api/workspace/readiness/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: editLabel.trim(),
          categoryTag: editCategoryTag.trim(),
          requiredFor: editRequiredFor.trim(),
          reminderDaysBefore: Number(editReminderDays) || 14,
          notes: editNotes.trim(),
          customFields: cleanCustomFields,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        item?: DocumentReadinessDTO;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.item) {
        setErrorMsg(data.error || "Unable to save changes.");
      } else {
        setItems((prev) => prev.map((it) => (it.id === id ? data.item! : it)));
        setEditingId(null);
        setSuccessMsg("Document changes saved.");
      }
    } catch {
      setErrorMsg("Network error while saving changes.");
    } finally {
      setBusyId(null);
    }
  }

  async function removeDocument(id: string) {
    setBusyId(id);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`/api/workspace/readiness/${id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || "Unable to remove document.");
      } else {
        setItems((prev) => prev.filter((it) => it.id !== id));
        if (editingId === id) setEditingId(null);
        setSuccessMsg("Document removed from checklist.");
      }
    } catch {
      setErrorMsg("Network error while removing document.");
    } finally {
      setBusyId(null);
    }
  }

  function renderDocumentRow(item: DocumentReadinessDTO) {
    const isEditing = editingId === item.id;
    const isReady = item.status === "ready";

    return (
      <div
        key={item.id}
        className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-4"
      >
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div className="flex min-w-0 items-start gap-3">
            {/* Quick Tick / Untick Toggle */}
            <button
              type="button"
              disabled={busyId === item.id}
              onClick={() =>
                void updateStatus(item.id, isReady ? "missing" : "ready")
              }
              aria-label={isReady ? `Unmark ${item.label}` : `Mark ${item.label} ready`}
              className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border transition-colors ${
                isReady
                  ? "border-emerald-600 bg-emerald-600 text-[#ffffff]"
                  : "border-[#cbb8a0] bg-[#ffffff] text-transparent hover:border-[#b3743c]"
              }`}
            >
              <CheckCircleIcon size={13} />
            </button>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <p
                  className={`text-sm font-semibold ${
                    isReady ? "text-[#1f140e]" : "text-[#1f140e]"
                  }`}
                >
                  {item.label}
                </p>
                {item.categoryTag ? (
                  <span className="rounded-full bg-[#efe4d4] px-2 py-0.5 text-[10px] font-semibold text-[#5c371d]">
                    {item.categoryTag}
                  </span>
                ) : null}
                {item.isCustom ? (
                  <span className="rounded-full border border-[#d6c5af] bg-[#ffffff] px-2 py-0.5 text-[10px] font-medium text-[#8a572a]">
                    Custom
                  </span>
                ) : null}
              </div>

              {item.requiredFor ? (
                <p className="mt-1 text-xs font-medium text-[#8a572a]">
                  Required for: {item.requiredFor}
                </p>
              ) : null}

              {item.notes ? (
                <p className="mt-0.5 text-xs text-[#594436]">{item.notes}</p>
              ) : null}

              {item.customFields.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {item.customFields.map((cf, idx) => (
                    <span
                      key={`${cf.label}-${idx}`}
                      className="rounded-lg border border-[#e4d8c8] bg-[#ffffff] px-2 py-0.5 text-[11px] text-[#3f2d22]"
                    >
                      <strong className="font-semibold text-[#5c371d]">
                        {cf.label}:
                      </strong>{" "}
                      {cf.value || "—"}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              aria-label="Fresh until date"
              defaultValue={
                item.freshUntilDate ? item.freshUntilDate.slice(0, 10) : ""
              }
              onBlur={(e) => void updateExpiryDate(item.id, e.target.value)}
              className="h-9 rounded-lg border border-[#cbb8a0] bg-[#ffffff] px-2.5 text-xs"
            />
            <select
              aria-label="Readiness status"
              value={item.status}
              disabled={busyId === item.id}
              onChange={(e) =>
                void updateStatus(item.id, e.target.value as ReadinessStatus)
              }
              className="h-9 rounded-lg border border-[#cbb8a0] bg-[#ffffff] px-2.5 text-xs font-semibold"
            >
              <option value="missing">Missing</option>
              <option value="ready">Ready</option>
              <option value="expiring">Expiring Soon</option>
              <option value="expired">Needs Refresh</option>
            </select>
            <button
              type="button"
              onClick={() =>
                isEditing ? setEditingId(null) : startEditing(item)
              }
              className="h-9 rounded-lg border border-[#d6c5af] bg-[#ffffff] px-3 text-xs font-semibold text-[#3f2d22] hover:border-[#b3743c]"
            >
              {isEditing ? "Cancel" : "Edit"}
            </button>
            <button
              type="button"
              disabled={busyId === item.id}
              onClick={() => void removeDocument(item.id)}
              className="h-9 rounded-lg border border-red-200 bg-[#ffffff] px-2.5 text-xs font-semibold text-red-700 hover:bg-red-50"
            >
              Remove
            </button>
          </div>
        </div>

        {/* Full Inline Editor for Document Details + Custom Fields */}
        {isEditing ? (
          <div className="mt-4 space-y-3 border-t border-[#e4d8c8] pt-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold uppercase text-[#594436]">
                  Document Name
                </label>
                <input
                  type="text"
                  maxLength={140}
                  value={editLabel}
                  onChange={(e) => setEditLabel(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-[#cbb8a0] bg-[#ffffff] px-2.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#594436]">
                  Category Tag
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={editCategoryTag}
                  onChange={(e) => setEditCategoryTag(e.target.value)}
                  placeholder="e.g. Income, Identity"
                  className="mt-1 h-9 w-full rounded-lg border border-[#cbb8a0] bg-[#ffffff] px-2.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#594436]">
                  Required For Grant
                </label>
                <input
                  type="text"
                  maxLength={140}
                  value={editRequiredFor}
                  onChange={(e) => setEditRequiredFor(e.target.value)}
                  placeholder="Optional grant name"
                  className="mt-1 h-9 w-full rounded-lg border border-[#cbb8a0] bg-[#ffffff] px-2.5 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div className="sm:col-span-3">
                <label className="block text-[11px] font-semibold uppercase text-[#594436]">
                  Notes
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Add agency instructions or format rules..."
                  className="mt-1 h-9 w-full rounded-lg border border-[#cbb8a0] bg-[#ffffff] px-2.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#594436]">
                  Remind Days Before
                </label>
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={editReminderDays}
                  onChange={(e) => setEditReminderDays(Number(e.target.value))}
                  className="mt-1 h-9 w-full rounded-lg border border-[#cbb8a0] bg-[#ffffff] px-2.5 text-xs"
                />
              </div>
            </div>

            {/* Flexible Custom Key-Value Fields */}
            <div className="rounded-xl border border-[#e4d8c8] bg-[#ffffff] p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5c371d]">
                  Custom Fields ({editCustomFields.length}/10)
                </p>
                {editCustomFields.length < 10 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setEditCustomFields((prev) => [
                        ...prev,
                        { label: "", value: "" },
                      ])
                    }
                    className="rounded-full border border-[#d6c5af] bg-[#faf6f0] px-2.5 py-1 text-[11px] font-semibold text-[#5c371d] hover:border-[#b3743c]"
                  >
                    + Add Custom Field
                  </button>
                ) : null}
              </div>

              {editCustomFields.length > 0 ? (
                <div className="mt-2.5 space-y-2">
                  {editCustomFields.map((cf, idx) => (
                    <div key={idx} className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        maxLength={60}
                        value={cf.label}
                        onChange={(e) =>
                          setEditCustomFields((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, label: e.target.value } : row
                            )
                          )
                        }
                        placeholder="Field label (e.g. Issuing Agency)"
                        className="h-8 min-w-[140px] flex-1 rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-2.5 text-xs"
                      />
                      <input
                        type="text"
                        maxLength={160}
                        value={cf.value}
                        onChange={(e) =>
                          setEditCustomFields((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, value: e.target.value } : row
                            )
                          )
                        }
                        placeholder="Value (e.g. State Dept of Health)"
                        className="h-8 min-w-[160px] flex-1 rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-2.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setEditCustomFields((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                        className="h-8 rounded-lg border border-red-200 px-2 text-xs text-red-700 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-1.5 text-[11px] text-[#594436]">
                  Optional: track portal links, accepted file types, issuing office, or renewal cadence.
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="h-9 rounded-full border border-[#cbb8a0] bg-[#ffffff] px-4 text-xs font-semibold text-[#594436]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === item.id}
                onClick={() => void saveEdits(item.id)}
                className="h-9 rounded-full bg-[#231710] px-5 text-xs font-semibold text-[#fbf7f2] hover:bg-[#3c291d] disabled:opacity-60"
              >
                {busyId === item.id ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Zero-PII Safeguard + Top Export Action */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="flex items-start gap-2.5 text-xs text-[#594436]">
          <ShieldCheckIcon size={16} className="mt-0.5 shrink-0 text-[#8a572a]" />
          <div>
            <p className="font-semibold text-[#1f140e]">
              Zero Raw PII Stored
            </p>
            <p className="mt-0.5">
              Save status, custom fields, and expiration dates safely without uploading SSNs, tax transcripts, or bank numbers.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {accessLevel !== "none" ? (
            <PdfDownloadButton
              endpointUrl="/api/exports/pdf/readiness"
              label="Export Readiness PDF"
              variant="primary"
              onErrorMsg={setErrorMsg}
            />
          ) : (
            <>
              {!initialAuthenticated ? (
                <Link
                  href="/login?next=/grants/readiness"
                  className="inline-flex min-h-[40px] items-center justify-center rounded-full border border-[#d6c5af] bg-[#faf6f0] px-4 text-xs font-semibold text-[#1f140e] hover:border-[#b3743c]"
                >
                  Sign In
                </Link>
              ) : null}
              <Link
                href="/grants/pricing"
                className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-[#b3743c] px-5 text-xs font-semibold text-[#ffffff] hover:bg-[#9c612e]"
              >
                Upgrade to Save &amp; Export PDF →
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Paid Plan Summary Strip */}
      {accessLevel !== "none" ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8a572a]">
              Tracked Docs
            </p>
            <p className="mt-1 text-2xl font-bold text-[#1f140e]">
              {items.length}
            </p>
          </div>
          <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
              Ready (Ticked)
            </p>
            <p className="mt-1 text-2xl font-bold text-[#1f140e]">
              {readyItemsCount} ({completionPct}%)
            </p>
          </div>
          <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">
              Missing
            </p>
            <p className="mt-1 text-2xl font-bold text-[#1f140e]">
              {missingItemsCount}
            </p>
          </div>
          <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-700">
              Needs Refresh
            </p>
            <p className="mt-1 text-2xl font-bold text-[#1f140e]">
              {attentionItemsCount}
            </p>
          </div>
        </div>
      ) : null}

      {errorMsg ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
        >
          {errorMsg}
        </div>
      ) : null}

      {successMsg ? (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900"
        >
          {successMsg}
        </div>
      ) : null}

      {/* SECTION 1: 10-Question Interactive Document Readiness Quiz */}
      <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0e7da] pb-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8a572a]">
              10-Question Check
            </span>
            <h2 className="mt-0.5 text-lg font-semibold text-[#1f140e]">
              Document Readiness Quiz
            </h2>
            <p className="mt-0.5 text-xs text-[#594436]">
              Answer 10 quick yes/no checks to see which grant documents you already have and which ones you are missing.
            </p>
          </div>

          <div
            role="group"
            aria-label="Quiz track"
            className="inline-flex rounded-full border border-[#d6c5af] bg-[#faf6f0] p-1"
          >
            <button
              type="button"
              onClick={() => setQuizTrack("household")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                quizTrack === "household"
                  ? "bg-[#231710] text-[#fbf7f2]"
                  : "text-[#594436] hover:text-[#1f140e]"
              }`}
            >
              Household &amp; Individual
            </button>
            <button
              type="button"
              onClick={() => setQuizTrack("track_b_org")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                quizTrack === "track_b_org"
                  ? "bg-[#231710] text-[#fbf7f2]"
                  : "text-[#594436] hover:text-[#1f140e]"
              }`}
            >
              Business &amp; Nonprofit
            </button>
          </div>
        </div>

        {/* 10 Questions Grid */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {quizQuestions.map((q, idx) => {
            const val = activeAnswers[q.itemKey];
            return (
              <div
                key={q.itemKey}
                className="flex flex-col justify-between gap-2.5 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-3.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#8a572a]">
                      Q{idx + 1} · {q.categoryTag}
                    </span>
                    {val !== undefined ? (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          val
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        {val ? "Have It" : "Missing"}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-xs font-semibold text-[#1f140e] sm:text-[13px]">
                    {q.question}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#594436]">{q.helperTip}</p>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setQuizAnswer(q.itemKey, true)}
                    className={`flex-1 rounded-full border py-1.5 text-xs font-semibold transition-colors ${
                      val === true
                        ? "border-emerald-700 bg-emerald-600 text-[#ffffff]"
                        : "border-[#d6c5af] bg-[#ffffff] text-[#3f2d22] hover:border-emerald-600"
                    }`}
                  >
                    Yes, I Have It
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuizAnswer(q.itemKey, false)}
                    className={`flex-1 rounded-full border py-1.5 text-xs font-semibold transition-colors ${
                      val === false
                        ? "border-amber-700 bg-amber-600 text-[#ffffff]"
                        : "border-[#d6c5af] bg-[#ffffff] text-[#3f2d22] hover:border-amber-600"
                    }`}
                  >
                    No / Missing
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Quiz Summary & Action */}
        <div className="mt-5 rounded-2xl border border-[#e4d8c8] bg-[#faf6f0] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#1f140e]">
                Quiz Result: {quizHaveList.length} / {quizQuestions.length} Ready
                <span className="ml-2 text-xs font-normal text-[#594436]">
                  ({answeredCount} of 10 answered)
                </span>
              </p>
              <p className="mt-0.5 text-[11px] text-[#594436]">
                Informational guide only — always confirm exact required documents on the official application portal.
              </p>
            </div>

            {canSaveTrackInQuiz ? (
              <button
                type="button"
                disabled={syncingQuiz || answeredCount === 0}
                onClick={() => void handleSyncQuizToChecklist()}
                className="inline-flex h-10 items-center justify-center rounded-full bg-[#231710] px-5 text-xs font-semibold text-[#fbf7f2] hover:bg-[#3c291d] disabled:opacity-50"
              >
                {syncingQuiz
                  ? "Saving to Checklist..."
                  : "Save Quiz Answers to My Checklist"}
              </button>
            ) : (
              <Link
                href={
                  quizTrack === "track_b_org"
                    ? "/grants/pricing?plan=premium"
                    : "/grants/pricing?plan=basic"
                }
                className="inline-flex h-10 items-center justify-center rounded-full bg-[#b3743c] px-5 text-xs font-semibold text-[#ffffff] hover:bg-[#9c612e]"
              >
                {quizTrack === "track_b_org"
                  ? "Save Org Checklist on Premium ($49) →"
                  : "Save Checklist & Export PDF on Basic ($19)+ →"}
              </Link>
            )}
          </div>

          {answeredCount > 0 ? (
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded-xl border border-emerald-200 bg-[#ffffff] p-3.5">
                <p className="text-xs font-semibold text-emerald-800">
                  Documents You Have ({quizHaveList.length})
                </p>
                {quizHaveList.length > 0 ? (
                  <ul className="mt-2 space-y-1 text-xs text-[#3f2d22]">
                    {quizHaveList.map((q) => (
                      <li key={q.itemKey} className="flex items-start gap-1.5">
                        <CheckCircleIcon
                          size={13}
                          className="mt-0.5 shrink-0 text-emerald-600"
                        />
                        <span>{q.docTitle}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1.5 text-xs text-[#594436]">
                    None marked as ready yet.
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-amber-200 bg-[#ffffff] p-3.5">
                <p className="text-xs font-semibold text-amber-900">
                  Documents You Are Missing ({quizMissingList.length})
                </p>
                {quizMissingList.length > 0 ? (
                  <div className="mt-2 space-y-2">
                    <ul className="space-y-1 text-xs text-[#3f2d22]">
                      {quizMissingList.map((q) => (
                        <li key={q.itemKey} className="flex items-start gap-1.5">
                          <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                          <span>{q.docTitle}</span>
                        </li>
                      ))}
                    </ul>
                    <a
                      href="#readiness-contact"
                      className="inline-block text-[11px] font-semibold text-[#8a572a] hover:underline"
                    >
                      Need help gathering missing docs for a specific grant? Ask below →
                    </a>
                  </div>
                ) : (
                  <p className="mt-1.5 text-xs text-[#594436]">
                    No missing documents selected in your answers so far.
                  </p>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* SECTION 2: Custom & Tracked Document Checklist (Paid Tiers) */}
      {accessLevel === "none" ? (
        <>
          <CompactReadinessContactCard
            defaultName={initialUser?.fullName ?? ""}
            defaultEmail={initialUser?.email ?? ""}
          />

          <section className="rounded-2xl border border-[#b3743c]/40 bg-[#2b1d14] p-6 text-[#fbf7f2]">
            <h2 className="text-lg font-semibold">
              Save Custom Document Fields &amp; Export Readiness PDFs on Paid Plans
            </h2>
            <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[#decbb7] sm:text-sm">
              Upgrade to Basic ($19/mo), Professional ($29/mo), or Premium ($49/mo) to save unlimited custom required documents, add your own custom fields, track 30-day expiration dates, and export printable Readiness Checklist PDFs.
            </p>
            <Link
              href="/grants/pricing"
              className="mt-4 inline-flex rounded-full bg-[#b3743c] px-5 py-2 text-xs font-semibold text-[#ffffff] hover:bg-[#9c612e]"
            >
              Compare Plans &amp; Unlock Checklist →
            </Link>
          </section>
        </>
      ) : (
        <>
          <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0e7da] pb-4">
              <div>
                <h2 className="text-lg font-semibold text-[#1f140e]">
                  Saved &amp; Custom Required Documents
                </h2>
                <p className="mt-0.5 text-xs text-[#594436]">
                  Tick ready documents, edit names/notes, add custom fields for specific grants, or remove items anytime.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm((prev) => !prev)}
                  className="inline-flex h-9 items-center rounded-full bg-[#231710] px-4 text-xs font-semibold text-[#fbf7f2] hover:bg-[#3c291d]"
                >
                  {showAddForm ? "Close Form" : "+ Add Custom Document"}
                </button>
              </div>
            </div>

            {/* Filter Tabs */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex flex-wrap gap-1 rounded-full border border-[#e4d8c8] bg-[#faf6f0] p-1">
                {(
                  [
                    { key: "all", label: `All (${items.length})` },
                    { key: "ready", label: `Ready (${readyItemsCount})` },
                    { key: "missing", label: `Missing (${missingItemsCount})` },
                    {
                      key: "attention",
                      label: `Needs Refresh (${attentionItemsCount})`,
                    },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusFilter(tab.key)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                      statusFilter === tab.key
                        ? "bg-[#231710] text-[#fbf7f2]"
                        : "text-[#594436] hover:text-[#1f140e]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Add Custom Document Form */}
            {showAddForm ? (
              <form
                onSubmit={handleCreateCustomDoc}
                className="mt-4 space-y-3 rounded-xl border border-[#d6c5af] bg-[#faf6f0] p-4"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-[#5c371d]">
                  New Custom Required Document
                </p>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold uppercase text-[#594436]">
                      Document Name *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={140}
                      value={newLabel}
                      onChange={(e) => setNewLabel(e.target.value)}
                      placeholder="e.g. Signed IRS Form 4506-C or Landlord W-9"
                      className="mt-1 h-9 w-full rounded-lg border border-[#cbb8a0] bg-[#ffffff] px-2.5 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-[#594436]">
                      Category Tag
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={newCategoryTag}
                      onChange={(e) => setNewCategoryTag(e.target.value)}
                      placeholder="Income, Housing, Custom..."
                      className="mt-1 h-9 w-full rounded-lg border border-[#cbb8a0] bg-[#ffffff] px-2.5 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-[#594436]">
                      Required For Grant
                    </label>
                    <input
                      type="text"
                      maxLength={140}
                      value={newRequiredFor}
                      onChange={(e) => setNewRequiredFor(e.target.value)}
                      placeholder="Optional grant / RFP name"
                      className="mt-1 h-9 w-full rounded-lg border border-[#cbb8a0] bg-[#ffffff] px-2.5 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                  {accessLevel === "household_and_track_b" ? (
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-[#594436]">
                        Checklist Track
                      </label>
                      <select
                        value={newTrack}
                        onChange={(e) =>
                          setNewTrack(e.target.value as ReadinessTrack)
                        }
                        className="mt-1 h-9 w-full rounded-lg border border-[#cbb8a0] bg-[#ffffff] px-2.5 text-xs font-semibold"
                      >
                        <option value="household">Household</option>
                        <option value="track_b_org">Organization</option>
                      </select>
                    </div>
                  ) : null}

                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-[#594436]">
                      Initial Status
                    </label>
                    <select
                      value={newStatus}
                      onChange={(e) =>
                        setNewStatus(e.target.value as ReadinessStatus)
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-[#cbb8a0] bg-[#ffffff] px-2.5 text-xs font-semibold"
                    >
                      <option value="missing">Missing</option>
                      <option value="ready">Ready</option>
                      <option value="expiring">Expiring Soon</option>
                      <option value="expired">Needs Refresh</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-[#594436]">
                      Fresh Until Date
                    </label>
                    <input
                      type="date"
                      value={newFreshDate}
                      onChange={(e) => setNewFreshDate(e.target.value)}
                      className="mt-1 h-9 w-full rounded-lg border border-[#cbb8a0] bg-[#ffffff] px-2.5 text-xs"
                    />
                  </div>

                  <div
                    className={
                      accessLevel === "household_and_track_b"
                        ? ""
                        : "sm:col-span-2"
                    }
                  >
                    <label className="block text-[11px] font-semibold uppercase text-[#594436]">
                      Notes
                    </label>
                    <input
                      type="text"
                      maxLength={300}
                      value={newNotes}
                      onChange={(e) => setNewNotes(e.target.value)}
                      placeholder="Agency notes or reminder..."
                      className="mt-1 h-9 w-full rounded-lg border border-[#cbb8a0] bg-[#ffffff] px-2.5 text-xs"
                    />
                  </div>
                </div>

                {/* Custom Key-Value Fields Builder */}
                <div className="rounded-xl border border-[#e4d8c8] bg-[#ffffff] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5c371d]">
                      Custom Fields ({newCustomFields.length}/10)
                    </span>
                    {newCustomFields.length < 10 ? (
                      <button
                        type="button"
                        onClick={() =>
                          setNewCustomFields((prev) => [
                            ...prev,
                            { label: "", value: "" },
                          ])
                        }
                        className="rounded-full border border-[#d6c5af] bg-[#faf6f0] px-2.5 py-1 text-[11px] font-semibold text-[#5c371d]"
                      >
                        + Add Field
                      </button>
                    ) : null}
                  </div>
                  {newCustomFields.length > 0 ? (
                    <div className="mt-2 space-y-2">
                      {newCustomFields.map((cf, idx) => (
                        <div
                          key={idx}
                          className="flex flex-wrap items-center gap-2"
                        >
                          <input
                            type="text"
                            maxLength={60}
                            value={cf.label}
                            onChange={(e) =>
                              setNewCustomFields((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, label: e.target.value } : row
                                )
                              )
                            }
                            placeholder="Field name (e.g. Accepted Format)"
                            className="h-8 min-w-[140px] flex-1 rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-2.5 text-xs"
                          />
                          <input
                            type="text"
                            maxLength={160}
                            value={cf.value}
                            onChange={(e) =>
                              setNewCustomFields((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, value: e.target.value } : row
                                )
                              )
                            }
                            placeholder="Value (e.g. Signed PDF)"
                            className="h-8 min-w-[160px] flex-1 rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-2.5 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setNewCustomFields((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            className="h-8 rounded-lg border border-red-200 px-2 text-xs text-red-700"
                          >
                            Delete
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="h-9 rounded-full border border-[#cbb8a0] bg-[#ffffff] px-4 text-xs font-semibold text-[#594436]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creatingDoc}
                    className="h-9 rounded-full bg-[#b3743c] px-5 text-xs font-semibold text-[#ffffff] hover:bg-[#9c612e] disabled:opacity-60"
                  >
                    {creatingDoc ? "Adding..." : "Save Custom Document"}
                  </button>
                </div>
              </form>
            ) : null}

            {/* Household Items List */}
            <div className="mt-5 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8a572a]">
                Household &amp; Individual Documents ({householdItems.length})
              </h3>
              {householdItems.length > 0 ? (
                householdItems.map(renderDocumentRow)
              ) : (
                <p className="rounded-xl border border-dashed border-[#d6c5af] px-4 py-4 text-xs text-[#594436]">
                  No documents match this filter yet.
                </p>
              )}
            </div>
          </section>

          {/* Compact Document Question Form (above Organization Readiness) */}
          <CompactReadinessContactCard
            defaultName={initialUser?.fullName ?? ""}
            defaultEmail={initialUser?.email ?? ""}
          />

          {/* Organization Checklist & Filename Validator (Premium) */}
          <section className="rounded-2xl border border-[#d6c5af] bg-[#ffffff] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#8a572a]">
                  Premium · Organizations &amp; Businesses
                </p>
                <h2 className="mt-0.5 text-lg font-semibold text-[#1f140e]">
                  Organization Readiness &amp; Attachment Filename Validator
                </h2>
              </div>
              {accessLevel !== "household_and_track_b" ? (
                <Link
                  href="/grants/pricing?plan=premium"
                  className="rounded-full bg-[#b3743c] px-4 py-1.5 text-xs font-semibold text-[#ffffff]"
                >
                  Included on Premium ($49) →
                </Link>
              ) : null}
            </div>

            {accessLevel === "household_and_track_b" ? (
              <div className="mt-4 space-y-5">
                <div className="space-y-3">
                  {orgItems.length > 0 ? (
                    orgItems.map(renderDocumentRow)
                  ) : (
                    <p className="rounded-xl border border-dashed border-[#d6c5af] px-4 py-4 text-xs text-[#594436]">
                      No organization items match this filter yet.
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-[#d6c5af] bg-[#231710] p-5 text-[#fbf7f2]">
                  <h3 className="text-sm font-semibold text-[#e7ba8c]">
                    Federal Attachment Filename Validator
                  </h3>
                  <p className="mt-1 text-xs text-[#decbb7]">
                    Submission portals reject PDFs with spaces, special characters,
                    or filenames ≥ 50 characters. Test your filename locally:
                  </p>
                  <input
                    type="text"
                    value={filenameInput}
                    onChange={(e) => setFilenameInput(e.target.value)}
                    className="mt-3 h-10 w-full rounded-xl border border-[#563d2b] bg-[#2f2016] px-3 font-mono text-xs text-[#fbf7f2]"
                  />
                  {filenameCheck.valid ? (
                    <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                      <CheckCircleIcon size={15} />
                      <span>
                        Valid attachment filename ({filenameInput.trim().length}/49 chars).
                      </span>
                    </div>
                  ) : (
                    <div className="mt-3 space-y-1 text-xs text-amber-200">
                      {filenameCheck.issues.map((iss) => (
                        <p key={iss}>• {iss}</p>
                      ))}
                      <p className="pt-1 text-[#e7ba8c]">
                        Clean suggestion:{" "}
                        <code className="rounded bg-[#2f2016] px-1.5 py-0.5 font-mono">
                          {filenameCheck.suggested}
                        </code>
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <p className="mt-2.5 text-xs text-[#594436]">
                Includes annual SAM.gov 12-character UEI renewal countdown, Login.gov / AOR
                role tracking, custom organization documents, and instant PDF attachment filename validation.
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
