"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRightIcon,
  CheckCircleIcon,
  ExternalLinkIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import { CATEGORY_REGISTRY } from "@/config/categories/category-registry";
import { US_STATES_AND_DC } from "@/config/geography/us-states";
import { isSafeHttpUrl } from "@/lib/formatting/display";
import type { ApplicantProfile, ConciergeRequestStatus } from "@/models/MissingGrantRequest";
import {
  APPLICANT_PROFILE_LIST,
  type MissingGrantRequestDTO,
} from "@/types/workspace";

interface RequestsWorkspaceProps {
  initialRequests: MissingGrantRequestDTO[];
  initialQuotaUsed: number;
  quotaLimit: number;
  defaultState: string;
}

const PROFILE_LABELS: Record<ApplicantProfile, string> = {
  individual_family: "Individual / Household",
  senior: "Senior (60+)",
  veteran_disability: "Veteran / Disability",
  student: "Student / Aid Applicant",
  small_business: "Small Business / Founder",
  nonprofit_501c3: "501(c)(3) Nonprofit",
  agriculture: "Farm / Rural / Agriculture",
};

const STATUS_BADGES: Record<
  ConciergeRequestStatus,
  { label: string; cls: string }
> = {
  submitted: {
    label: "Submitted (In Queue)",
    cls: "bg-[#f7efe3] text-[#8a572a]",
  },
  in_review: {
    label: "Researcher Reviewing",
    cls: "bg-blue-100 text-blue-800",
  },
  options_sent: {
    label: "Matched Options Ready",
    cls: "bg-emerald-100 text-emerald-800",
  },
  added_to_catalog: {
    label: "Matched & Added to Catalog",
    cls: "bg-emerald-100 text-emerald-900",
  },
  closed_no_match: {
    label: "Closed — No Official Match Found",
    cls: "bg-stone-200 text-stone-700",
  },
};

export default function RequestsWorkspace({
  initialRequests,
  initialQuotaUsed,
  quotaLimit,
  defaultState,
}: RequestsWorkspaceProps) {
  const [requests, setRequests] =
    useState<MissingGrantRequestDTO[]>(initialRequests);
  const [quotaUsed, setQuotaUsed] = useState(initialQuotaUsed);

  const [title, setTitle] = useState("");
  const [applicantProfile, setApplicantProfile] =
    useState<ApplicantProfile>("individual_family");
  const [state, setState] = useState(defaultState || "NY");
  const [countyOrCity, setCountyOrCity] = useState("");
  const [zip, setZip] = useState("");
  const [categoryHints, setCategoryHints] = useState<string[]>(["01"]);
  const [needSummary, setNeedSummary] = useState("");
  const [targetAmountUsd, setTargetAmountUsd] = useState("");
  const [deadlineNeededBy, setDeadlineNeededBy] = useState("");
  const [grantsOnlyRequired, setGrantsOnlyRequired] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [importingKey, setImportingKey] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const isLocked = quotaLimit === 0;
  const quotaReached = quotaLimit > 0 && quotaUsed >= quotaLimit;

  function toggleCategory(code: string) {
    setCategoryHints((prev) => {
      if (prev.includes(code)) return prev.filter((c) => c !== code);
      if (prev.length >= 5) return prev;
      return [...prev, code];
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isLocked || quotaReached) return;
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/requests/missing-grant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          applicantProfile,
          state,
          countyOrCity,
          zip,
          categoryHints,
          needSummary,
          targetAmountUsd: targetAmountUsd ? Number(targetAmountUsd) : null,
          deadlineNeededBy: deadlineNeededBy || null,
          grantsOnlyRequired,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        request?: MissingGrantRequestDTO;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.request) {
        setErrorMsg(data.error || "Unable to submit research request.");
        setSubmitting(false);
        return;
      }

      setRequests((prev) => [data.request!, ...prev]);
      setQuotaUsed((q) => q + 1);
      setTitle("");
      setCountyOrCity("");
      setZip("");
      setNeedSummary("");
      setTargetAmountUsd("");
      setDeadlineNeededBy("");
      setSuccessMsg(
        "Request submitted! Our researchers prioritize matching official .gov and local nonprofit options cleanly."
      );
      window.dispatchEvent(new Event("fga-auth-changed"));
    } catch {
      setErrorMsg("Network error submitting request.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleImportOption(requestId: string, optionId: string) {
    const key = `${requestId}:${optionId}`;
    setImportingKey(key);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch(
        `/api/requests/missing-grant/${encodeURIComponent(requestId)}/import`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ optionId, priority: "high" }),
        }
      );
      const data = (await res.json()) as {
        ok?: boolean;
        pipelineItem?: { id: string; title: string };
        error?: string;
      };
      if (!res.ok || !data.ok || !data.pipelineItem) {
        setErrorMsg(data.error || "Unable to import option to pipeline.");
        setImportingKey(null);
        return;
      }

      setRequests((prev) =>
        prev.map((req) =>
          req.id !== requestId
            ? req
            : {
                ...req,
                curatedOptions: req.curatedOptions.map((o) =>
                  o.id === optionId
                    ? { ...o, importedPipelineItemId: data.pipelineItem!.id }
                    : o
                ),
              }
        )
      );
      setSuccessMsg(
        `Added "${data.pipelineItem.title}" to your My Pipeline checklist tracker.`
      );
      window.dispatchEvent(new Event("fga-auth-changed"));
    } catch {
      setErrorMsg("Network error importing option.");
    } finally {
      setImportingKey(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Quota Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5">
        <div>
          <p className="text-xs font-medium text-[#594436]">
            Monthly Custom Missing-Grant Research Quota
          </p>
          <p className="mt-1 text-2xl font-bold text-[#1f140e]">
            {isLocked ? "Included in Basic+" : `${quotaUsed} / ${quotaLimit}`}
          </p>
        </div>

        {isLocked || quotaReached ? (
          <Link
            href="/grants/pricing"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#b3743c] px-5 py-2.5 text-xs font-semibold text-[#ffffff] hover:bg-[#9c612e]"
          >
            <span>
              {isLocked ? "Enable Research Requests (Basic+)" : "Upgrade Quota"}
            </span>
            <ArrowRightIcon size={13} />
          </Link>
        ) : (
          <div className="flex items-center gap-2 text-xs text-[#594436]">
            <ShieldCheckIcon size={15} className="text-[#8a572a]" />
            <span>
              Official links only — matched options import directly into My Pipeline.
            </span>
          </div>
        )}
      </div>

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
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900"
        >
          <CheckCircleIcon size={15} className="shrink-0" />
          <span>{successMsg}</span>
        </div>
      ) : null}

      {/* Intake Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6"
      >
        <div>
          <h2 className="text-base font-semibold text-[#1f140e]">
            Request Custom Aid or Missing Grant Sourcing
          </h2>
          <p className="mt-1 text-xs text-[#594436]">
            Can&apos;t find a county-level emergency fund, niche nonprofit grant,
            or state program in our catalog? Describe your non-PII criteria below.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#3f2d22]">
              Request Title
            </label>
            <input
              type="text"
              required
              minLength={5}
              maxLength={160}
              disabled={isLocked || quotaReached}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Emergency boiler repair aid in Allegheny County, PA"
              className="mt-1 h-10 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3 text-sm disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3f2d22]">
              Applicant Profile
            </label>
            <select
              disabled={isLocked || quotaReached}
              value={applicantProfile}
              onChange={(e) =>
                setApplicantProfile(e.target.value as ApplicantProfile)
              }
              className="mt-1 h-10 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3 text-sm disabled:opacity-60"
            >
              {APPLICANT_PROFILE_LIST.map((p) => (
                <option key={p} value={p}>
                  {PROFILE_LABELS[p]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3f2d22]">
              State / DC
            </label>
            <select
              disabled={isLocked || quotaReached}
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3 text-sm disabled:opacity-60"
            >
              {US_STATES_AND_DC.map((st) => (
                <option key={st.code} value={st.code}>
                  {st.code} — {st.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3f2d22]">
              County or City (optional)
            </label>
            <input
              type="text"
              maxLength={100}
              disabled={isLocked || quotaReached}
              value={countyOrCity}
              onChange={(e) => setCountyOrCity(e.target.value)}
              placeholder="e.g. Allegheny County / Pittsburgh"
              className="mt-1 h-10 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3 text-sm disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3f2d22]">
              ZIP Code (optional)
            </label>
            <input
              type="text"
              maxLength={10}
              disabled={isLocked || quotaReached}
              value={zip}
              onChange={(e) => setZip(e.target.value)}
              placeholder="e.g. 15213"
              className="mt-1 h-10 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3 text-sm disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3f2d22]">
              Target Funding Needed ($ optional)
            </label>
            <input
              type="number"
              min={0}
              disabled={isLocked || quotaReached}
              value={targetAmountUsd}
              onChange={(e) => setTargetAmountUsd(e.target.value)}
              placeholder="e.g. 4000"
              className="mt-1 h-10 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3 text-sm disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3f2d22]">
              Needed By Date (optional)
            </label>
            <input
              type="date"
              disabled={isLocked || quotaReached}
              value={deadlineNeededBy}
              onChange={(e) => setDeadlineNeededBy(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3 text-sm disabled:opacity-60"
            />
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-[#3f2d22]">
            Relevant Categories (up to 5)
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {CATEGORY_REGISTRY.map((cat) => {
              const active = categoryHints.includes(cat.code);
              return (
                <button
                  key={cat.code}
                  type="button"
                  disabled={isLocked || quotaReached}
                  onClick={() => toggleCategory(cat.code)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                    active
                      ? "bg-[#231710] text-[#fbf7f2]"
                      : "border border-[#d6c5af] bg-[#faf6f0] text-[#594436]"
                  }`}
                >
                  {cat.title}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#3f2d22]">
            Describe Your Exact Eligibility Situation &amp; Goal (Zero SSNs / Tax IDs)
          </label>
          <textarea
            required
            minLength={25}
            maxLength={1500}
            rows={3}
            disabled={isLocked || quotaReached}
            value={needSummary}
            onChange={(e) => setNeedSummary(e.target.value)}
            placeholder="Share rough household size or entity type, non-sensitive use of funds, and any agencies already checked..."
            className="mt-1 w-full rounded-xl border border-[#cbb8a0] bg-[#faf6f0] px-3 py-2 text-sm disabled:opacity-60"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-xs text-[#3f2d22]">
            <input
              type="checkbox"
              disabled={isLocked || quotaReached}
              checked={grantsOnlyRequired}
              onChange={(e) => setGrantsOnlyRequired(e.target.checked)}
            />
            <span>Non-repayable grants / direct relief only (no loans)</span>
          </label>

          <button
            type="submit"
            disabled={isLocked || quotaReached || submitting}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#b3743c] px-5 py-2 text-xs font-semibold text-[#ffffff] hover:bg-[#9c612e] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span>{submitting ? "Submitting..." : "Submit Research Request"}</span>
            <ArrowRightIcon size={13} />
          </button>
        </div>
      </form>

      {/* Member Request History */}
      <div className="space-y-4">
        <h2 className="text-base font-semibold text-[#1f140e]">
          Your Submitted Research Requests ({requests.length})
        </h2>

        {requests.length === 0 ? (
          <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6 text-xs text-[#594436]">
            No custom requests submitted yet.
          </div>
        ) : (
          requests.map((req) => {
            const badge = STATUS_BADGES[req.status];
            return (
              <div
                key={req.id}
                className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                      <span className={`rounded-full px-2.5 py-0.5 ${badge.cls}`}>
                        {badge.label}
                      </span>
                      <span className="rounded-full bg-[#faf6f0] px-2.5 py-0.5 text-[#594436]">
                        {req.state}
                        {req.countyOrCity ? ` • ${req.countyOrCity}` : ""}
                      </span>
                      <span className="text-[#594436]">
                        {PROFILE_LABELS[req.applicantProfile]}
                      </span>
                    </div>
                    <h3 className="mt-2 text-base font-semibold text-[#1f140e]">
                      {req.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#594436]">
                      {req.needSummary}
                    </p>
                  </div>

                  <span className="text-[11px] text-[#594436]">
                    {new Date(req.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </div>

                {req.staffResponseNote ? (
                  <div className="mt-3 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-3 text-xs text-[#1f140e]">
                    <strong>Researcher Note:</strong> {req.staffResponseNote}
                  </div>
                ) : null}

                {req.curatedOptions.length > 0 ? (
                  <div className="mt-4 space-y-2.5 border-t border-[#f0e7da] pt-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#8a572a]">
                      Curated Official Program Matches ({req.curatedOptions.length})
                    </p>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      {req.curatedOptions.map((opt) => {
                        const safeUrl = isSafeHttpUrl(opt.officialUrl)
                          ? opt.officialUrl
                          : null;
                        const isImported = Boolean(opt.importedPipelineItemId);
                        const isBusy = importingKey === `${req.id}:${opt.id}`;

                        return (
                          <div
                            key={opt.id}
                            className="flex flex-col justify-between rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-4"
                          >
                            <div>
                              <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold">
                                {opt.isLoanNotGrant ? (
                                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-900">
                                    Repayable Loan
                                  </span>
                                ) : (
                                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-800">
                                    Grant / Direct Aid
                                  </span>
                                )}
                                {opt.estimatedBenefitText ? (
                                  <span className="text-[#8a572a]">
                                    {opt.estimatedBenefitText}
                                  </span>
                                ) : null}
                              </div>
                              <h4 className="mt-1.5 text-sm font-semibold text-[#1f140e]">
                                {opt.title}
                              </h4>
                              <p className="text-[11px] text-[#594436]">
                                {opt.administeringAgency}
                              </p>
                              {opt.eligibilityHighlight ? (
                                <p className="mt-1.5 text-xs text-[#3f2d22]">
                                  {opt.eligibilityHighlight}
                                </p>
                              ) : null}
                            </div>

                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              {safeUrl ? (
                                <a
                                  href={safeUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex h-8 items-center gap-1 rounded-full border border-[#d6c5af] bg-[#ffffff] px-3 text-[11px] font-semibold text-[#3f2d22] hover:border-[#b3743c]"
                                >
                                  <span>Official Portal</span>
                                  <ExternalLinkIcon size={11} />
                                </a>
                              ) : null}

                              {isImported ? (
                                <Link
                                  href="/dashboard/pipeline"
                                  className="inline-flex h-8 items-center gap-1 rounded-full bg-emerald-700 px-3 text-[11px] font-semibold text-[#ffffff]"
                                >
                                  <CheckCircleIcon size={11} />
                                  <span>In My Pipeline →</span>
                                </Link>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void handleImportOption(req.id, opt.id)
                                  }
                                  className="inline-flex h-8 items-center gap-1 rounded-full bg-[#231710] px-3 text-[11px] font-semibold text-[#fbf7f2] hover:bg-[#3c291d] disabled:opacity-50"
                                >
                                  <span>
                                    {isBusy
                                      ? "Importing..."
                                      : "+ Import to My Pipeline"}
                                  </span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
