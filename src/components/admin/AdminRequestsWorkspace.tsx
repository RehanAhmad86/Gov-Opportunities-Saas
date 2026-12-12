"use client";

import { useState } from "react";
import { CATEGORY_REGISTRY } from "@/config/categories/category-registry";
import type { ConciergeRequestStatus } from "@/models/MissingGrantRequest";
import type { FeedbackStatus } from "@/models/PublicFeedback";
import type {
  AdminRequestQueueItemDTO,
  PublicFeedbackDTO,
} from "@/types/workspace";

interface OptionDraft {
  id?: string;
  title: string;
  administeringAgency: string;
  officialUrl: string;
  primaryCategory: string;
  isLoanNotGrant: boolean;
  estimatedBenefitText: string;
  estimatedAmountUsd: string;
  eligibilityHighlight: string;
  promoteToCatalog: boolean;
}

interface AdminRequestsWorkspaceProps {
  initialRequests: AdminRequestQueueItemDTO[];
  initialFeedback: PublicFeedbackDTO[];
}

const EMPTY_OPTION = (): OptionDraft => ({
  title: "",
  administeringAgency: "",
  officialUrl: "https://",
  primaryCategory: "01",
  isLoanNotGrant: false,
  estimatedBenefitText: "",
  estimatedAmountUsd: "",
  eligibilityHighlight: "",
  promoteToCatalog: false,
});

export default function AdminRequestsWorkspace({
  initialRequests,
  initialFeedback,
}: AdminRequestsWorkspaceProps) {
  const [tab, setTab] = useState<"requests" | "feedback">("requests");
  const [requests, setRequests] =
    useState<AdminRequestQueueItemDTO[]>(initialRequests);
  const [feedback, setFeedback] = useState<PublicFeedbackDTO[]>(initialFeedback);

  const [activeId, setActiveId] = useState<string | null>(
    initialRequests[0]?.id ?? null
  );
  const [statusChoice, setStatusChoice] =
    useState<ConciergeRequestStatus>("options_sent");
  const [staffNote, setStaffNote] = useState("");
  const [optionDrafts, setOptionDrafts] = useState<OptionDraft[]>([
    EMPTY_OPTION(),
  ]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  function selectRequest(req: AdminRequestQueueItemDTO) {
    setActiveId(req.id);
    setStatusChoice(
      req.status === "submitted" ? "options_sent" : req.status
    );
    setStaffNote(req.staffResponseNote || "");
    if (req.curatedOptions.length > 0) {
      setOptionDrafts(
        req.curatedOptions.map((o) => ({
          id: o.id,
          title: o.title,
          administeringAgency: o.administeringAgency,
          officialUrl: o.officialUrl,
          primaryCategory: o.primaryCategory,
          isLoanNotGrant: o.isLoanNotGrant,
          estimatedBenefitText: o.estimatedBenefitText,
          estimatedAmountUsd:
            o.estimatedAmountUsd !== null ? String(o.estimatedAmountUsd) : "",
          eligibilityHighlight: o.eligibilityHighlight,
          promoteToCatalog: Boolean(o.promotedOpportunityId),
        }))
      );
    } else {
      setOptionDrafts([EMPTY_OPTION()]);
    }
    setNotice(null);
  }

  async function handleFulfill(e: React.FormEvent) {
    e.preventDefault();
    if (!activeId) return;
    setBusy(true);
    setNotice(null);

    try {
      const cleanedOptions = optionDrafts
        .filter((o) => o.title.trim() && o.administeringAgency.trim())
        .map((o) => ({
          id: o.id,
          title: o.title.trim(),
          administeringAgency: o.administeringAgency.trim(),
          officialUrl: o.officialUrl.trim(),
          primaryCategory: o.primaryCategory,
          isLoanNotGrant: o.isLoanNotGrant,
          estimatedBenefitText: o.estimatedBenefitText.trim(),
          estimatedAmountUsd: o.estimatedAmountUsd
            ? Number(o.estimatedAmountUsd)
            : null,
          eligibilityHighlight: o.eligibilityHighlight.trim(),
          promoteToCatalog: o.promoteToCatalog,
        }));

      const res = await fetch(
        `/api/admin/requests/${encodeURIComponent(activeId)}/fulfill`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: statusChoice,
            staffResponseNote: staffNote,
            curatedOptions: cleanedOptions,
          }),
        }
      );

      const data = (await res.json()) as {
        ok?: boolean;
        request?: AdminRequestQueueItemDTO;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.request) {
        setNotice(data.error || "Unable to fulfill request.");
        setBusy(false);
        return;
      }

      setRequests((prev) =>
        prev.map((r) =>
          r.id === activeId
            ? {
                ...r,
                ...data.request!,
              }
            : r
        )
      );
      setNotice("Saved triage response and notified requester if resolved.");
    } catch {
      setNotice("Network error updating request.");
    } finally {
      setBusy(false);
    }
  }

  async function updateFeedback(id: string, status: FeedbackStatus) {
    try {
      const res = await fetch("/api/admin/feedback", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        feedback?: PublicFeedbackDTO;
      };
      if (res.ok && data.ok && data.feedback) {
        setFeedback((prev) =>
          prev.map((f) => (f.id === id ? data.feedback! : f))
        );
      }
    } catch {
      // ignore transient error
    }
  }

  const activeReq = requests.find((r) => r.id === activeId) ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("requests")}
          className={`rounded-full px-4 py-2 text-xs font-semibold ${
            tab === "requests"
              ? "bg-[#231710] text-[#fbf7f2]"
              : "border border-[#d6c5af] bg-[#ffffff] text-[#594436]"
          }`}
        >
          Missing-Grant Triage ({requests.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("feedback")}
          className={`rounded-full px-4 py-2 text-xs font-semibold ${
            tab === "feedback"
              ? "bg-[#231710] text-[#fbf7f2]"
              : "border border-[#d6c5af] bg-[#ffffff] text-[#594436]"
          }`}
        >
          Public Link Reports &amp; Feedback ({feedback.length})
        </button>
      </div>

      {notice ? (
        <div className="rounded-xl border border-[#d6c5af] bg-[#ffffff] px-4 py-3 text-xs font-medium text-[#1f140e]">
          {notice}
        </div>
      ) : null}

      {tab === "requests" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Queue List */}
          <div className="space-y-3 lg:col-span-5">
            {requests.map((r) => {
              const selected = r.id === activeId;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => selectRequest(r)}
                  className={`w-full rounded-2xl border p-4 text-left transition-colors ${
                    selected
                      ? "border-[#b3743c] bg-[#faf6f0]"
                      : "border-[#e4d8c8] bg-[#ffffff] hover:border-[#b3743c]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                    <span className="uppercase text-[#8a572a]">
                      {r.userPlanTierAtSubmit} • {r.state}
                    </span>
                    <span className="rounded-full bg-[#f3ede2] px-2 py-0.5 text-[#1f140e]">
                      {r.status}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-[#1f140e]">
                    {r.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#594436]">
                    {r.requesterName} ({r.requesterEmail})
                  </p>
                </button>
              );
            })}
            {requests.length === 0 ? (
              <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6 text-xs text-[#594436]">
                Queue is empty.
              </div>
            ) : null}
          </div>

          {/* Fulfillment Panel */}
          <div className="lg:col-span-7">
            {activeReq ? (
              <form
                onSubmit={handleFulfill}
                className="space-y-4 rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6"
              >
                <div>
                  <h2 className="text-base font-semibold text-[#1f140e]">
                    {activeReq.title}
                  </h2>
                  <p className="mt-1 text-xs text-[#594436]">
                    {activeReq.needSummary}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#3f2d22]">
                      Update Status
                    </label>
                    <select
                      value={statusChoice}
                      onChange={(e) =>
                        setStatusChoice(e.target.value as ConciergeRequestStatus)
                      }
                      className="mt-1 h-9 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3 text-xs"
                    >
                      <option value="in_review">in_review</option>
                      <option value="options_sent">options_sent</option>
                      <option value="added_to_catalog">added_to_catalog</option>
                      <option value="closed_no_match">closed_no_match</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#3f2d22]">
                      Researcher Note
                    </label>
                    <input
                      type="text"
                      value={staffNote}
                      onChange={(e) => setStaffNote(e.target.value)}
                      placeholder="Summary of eligibility matches & next steps"
                      className="mt-1 h-9 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3 text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-3 border-t border-[#f0e7da] pt-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-[#1f140e]">
                      Curated Official Programs (Up to 5)
                    </p>
                    {optionDrafts.length < 5 ? (
                      <button
                        type="button"
                        onClick={() =>
                          setOptionDrafts((prev) => [...prev, EMPTY_OPTION()])
                        }
                        className="text-xs font-semibold text-[#8a572a] hover:underline"
                      >
                        + Add Option Row
                      </button>
                    ) : null}
                  </div>

                  {optionDrafts.map((opt, idx) => (
                    <div
                      key={idx}
                      className="space-y-2 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-3 text-xs"
                    >
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <input
                          type="text"
                          placeholder="Program Title"
                          value={opt.title}
                          onChange={(e) =>
                            setOptionDrafts((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, title: e.target.value } : row
                              )
                            )
                          }
                          className="h-9 rounded-lg border border-[#cbb8a0] bg-[#ffffff] px-2.5"
                        />
                        <input
                          type="text"
                          placeholder="Administering Agency"
                          value={opt.administeringAgency}
                          onChange={(e) =>
                            setOptionDrafts((prev) =>
                              prev.map((row, i) =>
                                i === idx
                                  ? { ...row, administeringAgency: e.target.value }
                                  : row
                              )
                            )
                          }
                          className="h-9 rounded-lg border border-[#cbb8a0] bg-[#ffffff] px-2.5"
                        />
                        <input
                          type="url"
                          placeholder="https://official.gov/program"
                          value={opt.officialUrl}
                          onChange={(e) =>
                            setOptionDrafts((prev) =>
                              prev.map((row, i) =>
                                i === idx
                                  ? { ...row, officialUrl: e.target.value }
                                  : row
                              )
                            )
                          }
                          className="h-9 rounded-lg border border-[#cbb8a0] bg-[#ffffff] px-2.5"
                        />
                        <select
                          value={opt.primaryCategory}
                          onChange={(e) =>
                            setOptionDrafts((prev) =>
                              prev.map((row, i) =>
                                i === idx
                                  ? { ...row, primaryCategory: e.target.value }
                                  : row
                              )
                            )
                          }
                          className="h-9 rounded-lg border border-[#cbb8a0] bg-[#ffffff] px-2.5"
                        >
                          {CATEGORY_REGISTRY.map((c) => (
                            <option key={c.code} value={c.code}>
                              {c.title}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          placeholder="Benefit Text (e.g. Up to $5,000)"
                          value={opt.estimatedBenefitText}
                          onChange={(e) =>
                            setOptionDrafts((prev) =>
                              prev.map((row, i) =>
                                i === idx
                                  ? {
                                      ...row,
                                      estimatedBenefitText: e.target.value,
                                    }
                                  : row
                              )
                            )
                          }
                          className="h-9 rounded-lg border border-[#cbb8a0] bg-[#ffffff] px-2.5"
                        />
                        <input
                          type="number"
                          min={0}
                          placeholder="Max Amount USD (optional)"
                          value={opt.estimatedAmountUsd}
                          onChange={(e) =>
                            setOptionDrafts((prev) =>
                              prev.map((row, i) =>
                                i === idx
                                  ? { ...row, estimatedAmountUsd: e.target.value }
                                  : row
                              )
                            )
                          }
                          className="h-9 rounded-lg border border-[#cbb8a0] bg-[#ffffff] px-2.5"
                        />
                      </div>

                      <input
                        type="text"
                        placeholder="Key eligibility rule highlight"
                        value={opt.eligibilityHighlight}
                        onChange={(e) =>
                          setOptionDrafts((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? {
                                    ...row,
                                    eligibilityHighlight: e.target.value,
                                  }
                                : row
                            )
                          )
                        }
                        className="h-9 w-full rounded-lg border border-[#cbb8a0] bg-[#ffffff] px-2.5"
                      />

                      <div className="flex flex-wrap items-center gap-4 pt-1">
                        <label className="flex items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={opt.isLoanNotGrant}
                            onChange={(e) =>
                              setOptionDrafts((prev) =>
                                prev.map((row, i) =>
                                  i === idx
                                    ? {
                                        ...row,
                                        isLoanNotGrant: e.target.checked,
                                      }
                                    : row
                                )
                              )
                            }
                          />
                          <span>Repayable Loan</span>
                        </label>
                        <label className="flex items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={opt.promoteToCatalog}
                            onChange={(e) =>
                              setOptionDrafts((prev) =>
                                prev.map((row, i) =>
                                  i === idx
                                    ? {
                                        ...row,
                                        promoteToCatalog: e.target.checked,
                                      }
                                    : row
                                )
                              )
                            }
                          />
                          <span>Also promote into main Opportunity catalog</span>
                        </label>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-full bg-[#b3743c] px-5 py-2.5 text-xs font-semibold text-[#ffffff] hover:bg-[#9c612e] disabled:opacity-50"
                >
                  {busy ? "Saving..." : "Send Curated Options & Update Status"}
                </button>
              </form>
            ) : (
              <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6 text-xs text-[#594436]">
                Select a request from the queue on the left to review or fulfill.
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {feedback.map((f) => (
            <div
              key={f.id}
              className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 text-xs"
            >
              <div className="max-w-3xl space-y-1">
                <p className="font-semibold text-[#1f140e]">
                  {f.topic} {f.stateCode ? `(${f.stateCode})` : ""}
                </p>
                <p className="text-[#594436]">
                  From {f.name} &lt;{f.email}&gt;
                </p>
                <p className="pt-1 text-[#1f140e]">{f.message}</p>
              </div>
              <select
                aria-label="Feedback status"
                value={f.status}
                onChange={(e) =>
                  void updateFeedback(f.id, e.target.value as FeedbackStatus)
                }
                className="h-9 rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-2.5 text-xs font-semibold"
              >
                <option value="new">new</option>
                <option value="reviewed">reviewed</option>
                <option value="resolved">resolved</option>
                <option value="spam">spam</option>
              </select>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
