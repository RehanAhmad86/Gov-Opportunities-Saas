"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CalendarIcon,
  CheckCircleIcon,
} from "@/components/ui/Icons";
import type {
  RenewalTrackerDTO,
  SavedCalculationDTO,
  StackingAdvisoryReportDTO,
} from "@/types/workspace";

interface SavedCalculatorsWorkspaceProps {
  initialCalculations: SavedCalculationDTO[];
  initialStackingReport: StackingAdvisoryReportDTO;
  initialRenewals: RenewalTrackerDTO[];
  calcLimit: number;
  renewalLimit: number;
}

export default function SavedCalculatorsWorkspace({
  initialCalculations,
  initialStackingReport,
  initialRenewals,
  calcLimit,
  renewalLimit,
}: SavedCalculatorsWorkspaceProps) {
  const [calculations, setCalculations] =
    useState<SavedCalculationDTO[]>(initialCalculations);
  const [renewals, setRenewals] =
    useState<RenewalTrackerDTO[]>(initialRenewals);
  const [programTitle, setProgramTitle] = useState("");
  const [nextRenewalDate, setNextRenewalDate] = useState("");
  const [cycleMonths, setCycleMonths] = useState(6);
  const [isSamUei, setIsSamUei] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function deleteCalculation(id: string) {
    const res = await fetch(`/api/workspace/calculations/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setCalculations((prev) => prev.filter((c) => c.id !== id));
      window.dispatchEvent(new Event("fga-auth-changed"));
    }
  }

  async function createRenewal(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/workspace/renewals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          programTitle,
          nextRenewalDate,
          renewalCycleMonths: cycleMonths,
          isSamUei,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        item?: RenewalTrackerDTO;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.item) {
        setErrorMsg(data.error || "Unable to add renewal tracker.");
        setBusy(false);
        return;
      }
      setRenewals((prev) => [...prev, data.item!]);
      setProgramTitle("");
      setNextRenewalDate("");
      setIsSamUei(false);
      window.dispatchEvent(new Event("fga-auth-changed"));
    } catch {
      setErrorMsg("Network error saving renewal tracker.");
    } finally {
      setBusy(false);
    }
  }

  async function removeRenewal(id: string) {
    const res = await fetch(`/api/workspace/renewals/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setRenewals((prev) => prev.filter((r) => r.id !== id));
      window.dispatchEvent(new Event("fga-auth-changed"));
    }
  }

  return (
    <div className="space-y-8">
      {/* 1. Statutory Program Interaction & Threshold Reference */}
      <section className="rounded-2xl border border-[#d6c5af] bg-[#ffffff] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#8a572a]">
              Informational Rule &amp; Threshold Reference
            </p>
            <h2 className="mt-1 text-xl font-semibold text-[#1f140e]">
              Published Statutory Interactions &amp; Phase-Out Thresholds
            </h2>
          </div>
          <span className="rounded-full bg-[#faf6f0] px-3 py-1 text-xs font-semibold text-[#5c371d]">
            Active Pipeline: {initialStackingReport.activeGrantCountInPipeline} Grants ·{" "}
            {initialStackingReport.loanCountInPipeline} Loans
          </span>
        </div>

        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950">
          <AlertCircleIcon size={15} className="mt-0.5 shrink-0 text-amber-800" />
          <span>
            <strong>Non-Government, Non-Advisory Reference Only:</strong> GrabGrant
            does not tell users what to claim or which benefits to combine. Notes below
            summarize published federal statutory thresholds strictly for informational
            reference—not tax, legal, financial, or benefits advice. Always verify
            eligibility directly with administering agencies or an IRS VITA / accredited
            benefits counselor.
          </span>
        </div>

        {initialStackingReport.accessLevel === "locked" ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#2b1d14] p-4 text-xs text-[#fbf7f2]">
            <span>
              <strong>Basic ($19)</strong> includes statutory rule summaries and{" "}
              <strong>Professional ($29)</strong> adds automated FPL, MAGI, and SGA
              threshold watches on your saved checks.
            </span>
            <Link
              href="/grants/pricing"
              className="rounded-full bg-[#b3743c] px-4 py-1.5 font-semibold text-[#ffffff]"
            >
              Compare Plans →
            </Link>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {initialStackingReport.warnings.length > 0 ? (
              <div className="space-y-2">
                {initialStackingReport.warnings.map((w) => (
                  <div
                    key={w.id}
                    className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs ${
                      w.severity === "warning"
                        ? "border-amber-300 bg-amber-50 text-amber-950"
                        : "border-[#d6c5af] bg-[#faf6f0] text-[#3f2d22]"
                    }`}
                  >
                    <AlertCircleIcon size={16} className="mt-0.5 shrink-0" />
                    <div>
                      <p className="font-semibold">{w.title}</p>
                      <p className="mt-0.5 leading-relaxed">{w.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {initialStackingReport.recommendations.map((rec) => (
                <div
                  key={rec.id}
                  className="flex flex-col justify-between rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-4"
                >
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#764827]">
                      <CheckCircleIcon size={14} />
                      <span>Published Rule Reference</span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-semibold text-[#1f140e]">
                      {rec.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#594436]">
                      {rec.summary}
                    </p>
                  </div>
                  <Link
                    href={rec.href}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#8a572a] hover:underline"
                  >
                    <span>Explore Programs</span>
                    <ArrowRightIcon size={12} />
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 2. Saved Calculator Snapshot History */}
      <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-[#1f140e]">
              Saved Calculator Snapshots ({calculations.length} /{" "}
              {calcLimit === -1 ? "∞" : calcLimit})
            </h2>
            <p className="text-xs text-[#594436]">
              Non-sensitive pre-screening thresholds stored so annual rule changes
              highlight immediately.
            </p>
          </div>
          <Link
            href="/grants/calculators"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#231710] px-4 py-2 text-xs font-semibold text-[#fbf7f2]"
          >
            <span>Open Calculators Hub</span>
            <ArrowRightIcon size={13} />
          </Link>
        </div>

        {calculations.length === 0 ? (
          <div className="mt-4 rounded-xl bg-[#faf6f0] p-5 text-xs text-[#594436]">
            No saved calculator checks yet. Open{" "}
            <Link href="/grants/calculators" className="font-semibold text-[#8a572a] underline">
              /grants/calculators
            </Link>{" "}
            and click <strong>Save Check to Workspace</strong> on any tab.
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {calculations.map((calc) => (
              <div
                key={calc.id}
                className="flex flex-col justify-between rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-4"
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#8a572a]">
                    <span className="uppercase">{calc.toolId}</span>
                    <span>
                      {calc.ruleYear} · {calc.stateCode || "US"}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-sm font-semibold text-[#1f140e]">
                    {calc.label}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-[#3f2d22]">
                    {calc.headlineVerdict}
                  </p>
                  {calc.estimatedValueUsd !== null ? (
                    <p className="mt-1 font-mono text-xs font-bold text-[#8a572a]">
                      Est. ${calc.estimatedValueUsd.toLocaleString("en-US")}
                    </p>
                  ) : null}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#e4d8c8] pt-3 text-xs">
                  <Link
                    href={`/grants/calculators?tool=${calc.toolId}`}
                    className="font-semibold text-[#5c371d] hover:underline"
                  >
                    Re-run Tool
                  </Link>
                  <button
                    type="button"
                    onClick={() => void deleteCalculation(calc.id)}
                    className="text-red-700 hover:underline"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. Renewal & Recertification Churn Guard */}
      <section className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarIcon size={17} className="text-[#8a572a]" />
            <h2 className="text-lg font-semibold text-[#1f140e]">
              Benefit Renewal &amp; SAM UEI Churn Guard ({renewals.length} /{" "}
              {renewalLimit === -1 ? "∞" : renewalLimit})
            </h2>
          </div>
        </div>

        {errorMsg ? (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
          >
            {errorMsg}
          </div>
        ) : null}

        {renewalLimit === 0 ? (
          <div className="mt-4 rounded-xl bg-[#faf6f0] p-4 text-xs text-[#594436]">
            Active 6/12-month recertification &amp; SAM.gov UEI renewal tracking
            unlocks on <strong>Professional ($29)</strong> &amp;{" "}
            <strong>Premium ($49)</strong>.{" "}
            <Link href="/grants/pricing" className="font-semibold text-[#8a572a] underline">
              View Plans →
            </Link>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <form
              onSubmit={createRenewal}
              className="grid grid-cols-1 gap-3 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-4 sm:grid-cols-2 lg:grid-cols-5"
            >
              <input
                type="text"
                required
                value={programTitle}
                onChange={(e) => setProgramTitle(e.target.value)}
                placeholder="e.g. SNAP 6-Mo Recert / SAM UEI"
                className="h-10 rounded-xl border border-[#cbb8a0] bg-[#ffffff] px-3 text-xs lg:col-span-2"
              />
              <input
                type="date"
                required
                value={nextRenewalDate}
                onChange={(e) => setNextRenewalDate(e.target.value)}
                className="h-10 rounded-xl border border-[#cbb8a0] bg-[#ffffff] px-3 text-xs"
              />
              <select
                value={cycleMonths}
                onChange={(e) => setCycleMonths(Number(e.target.value))}
                className="h-10 rounded-xl border border-[#cbb8a0] bg-[#ffffff] px-3 text-xs"
              >
                <option value={6}>Every 6 Months</option>
                <option value={12}>Every 12 Months</option>
              </select>
              <button
                type="submit"
                disabled={busy}
                className="h-10 rounded-full bg-[#b3743c] px-4 text-xs font-semibold text-[#ffffff] hover:bg-[#9c612e]"
              >
                {busy ? "Adding..." : "+ Track Renewal"}
              </button>
              <label className="inline-flex items-center gap-2 text-xs text-[#3f2d22] sm:col-span-2">
                <input
                  type="checkbox"
                  checked={isSamUei}
                  onChange={(e) => setIsSamUei(e.target.checked)}
                />
                <span>Annual SAM.gov UEI Registration</span>
              </label>
            </form>

            {renewals.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {renewals.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-3.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#1f140e]">
                        {r.programTitle}
                      </p>
                      <p className="mt-0.5 text-[#594436]">
                        Due{" "}
                        {new Date(r.nextRenewalDate).toLocaleDateString("en-US")} ·{" "}
                        {r.renewalCycleMonths}m cycle
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void removeRenewal(r.id)}
                      className="text-red-700 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        )}
      </section>
    </div>
  );
}
