"use client";

import Link from "next/link";
import { useState } from "react";
import { useAccessGate } from "@/components/auth/AccessGateContext";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import { US_STATES_AND_DC } from "@/config/geography/us-states";
import type { CalculatorRunStatusDTO } from "@/lib/auth/calculator-gate";
import { formatUsd } from "@/lib/formatting/display";
import type {
  EitcCalculationResult,
  EitcFilingStatus,
} from "@/services/calculators/calculators.service";
import type { FplCalculationResponse } from "@/types/cat01-discovery";

export function FplCalculatorPanel({
  initialResult,
  initialState = "CA",
  onResultChange,
  onRunStatusChange,
}: {
  initialResult: FplCalculationResponse;
  initialState?: string;
  onResultChange?: (result: FplCalculationResponse, stateCode: string) => void;
  onRunStatusChange?: (status: CalculatorRunStatusDTO) => void;
}) {
  const { openUnlockModal } = useAccessGate();
  const [state, setState] = useState(initialState);
  const [householdSize, setHouseholdSize] = useState(
    String(initialResult.householdSize)
  );
  const [incomeUsd, setIncomeUsd] = useState(
    String(initialResult.reportedAnnualIncomeUsd ?? 38000)
  );
  const [result, setResult] = useState<FplCalculationResponse>(initialResult);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const qs = new URLSearchParams({
        state,
        householdSize,
        incomeUsd: incomeUsd.trim() || "0",
      });
      const res = await fetch(`/api/cat-01/fpl?${qs.toString()}`);
      const json = (await res.json()) as {
        ok: boolean;
        code?: string;
        error?: string;
        calculatorRuns?: CalculatorRunStatusDTO;
      } & Partial<FplCalculationResponse>;
      if (json.calculatorRuns) {
        onRunStatusChange?.(json.calculatorRuns);
      }
      if (!res.ok || !json.ok || !json.benchmarks) {
        const msg = json.error ?? "Could not calculate 2026 FPL.";
        if (res.status === 403 || json.code === "CALCULATOR_LIMIT_REACHED") {
          openUnlockModal({
            headline: "Calculator run limit reached",
            subline: msg,
          });
        }
        throw new Error(msg);
      }
      const nextResult = json as FplCalculationResponse;
      setResult(nextResult);
      onResultChange?.(nextResult, state);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "FPL calculation error.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[#d6c5af] bg-[#ffffff] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
              HHS ASPE 2026 Federal Poverty Guidelines · Live Atlas Table
            </p>
            <h2 className="mt-1 text-lg font-semibold text-[#1f140e] sm:text-xl">
              2026 Household Poverty Level &amp; Safety-Net Screener
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e4d8c8] bg-[#faf6f0] px-3 py-1 text-xs font-semibold text-[#5c371d]">
            <ShieldCheckIcon size={13} />
            48 States + DC · AK · HI Adjusted
          </span>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div>
            <label
              htmlFor="calc-fpl-state"
              className="block text-xs font-semibold text-[#3f2d22]"
            >
              State / DC (auto-selects US/AK/HI)
            </label>
            <select
              id="calc-fpl-state"
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-3 text-sm text-[#1f140e]"
            >
              {US_STATES_AND_DC.map((st) => (
                <option key={st.code} value={st.code}>
                  {st.code} — {st.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="calc-fpl-size"
              className="block text-xs font-semibold text-[#3f2d22]"
            >
              Household Size (1–20)
            </label>
            <input
              id="calc-fpl-size"
              type="number"
              min={1}
              max={20}
              value={householdSize}
              onChange={(e) => setHouseholdSize(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-3 text-sm text-[#1f140e]"
            />
          </div>

          <div>
            <label
              htmlFor="calc-fpl-inc"
              className="block text-xs font-semibold text-[#3f2d22]"
            >
              Gross Annual Household Income ($)
            </label>
            <input
              id="calc-fpl-inc"
              type="number"
              min={0}
              step={100}
              value={incomeUsd}
              onChange={(e) => setIncomeUsd(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-3 text-sm text-[#1f140e]"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={loading}
              className="h-10 w-full rounded-xl bg-[#b3743c] px-4 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#9c612e] disabled:opacity-60 sm:text-sm"
            >
              {loading ? "Calculating…" : "Check 2026 FPL"}
            </button>
          </div>
        </form>

        {errorMsg && (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-900"
          >
            {errorMsg}
          </div>
        )}

        {/* Headline Verdict Strip */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[#e4d8c8] bg-[#231710] p-4 text-[#fbf7f2]">
            <p className="text-[11px] uppercase tracking-wider text-[#decbb7]">
              Your Income vs 2026 FPL
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#e7ba8c]">
              {result.percentOfFpl !== null ? `${result.percentOfFpl}% FPL` : "—"}
            </p>
            <p className="mt-0.5 text-xs text-[#decbb7]">{result.regionLabel}</p>
          </div>

          <div className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
              100% FPL Baseline (Size {result.householdSize})
            </p>
            <p className="mt-1 font-mono text-xl font-bold text-[#1f140e]">
              {formatUsd(result.fpl100AnnualUsd)}/yr
            </p>
            <p className="mt-0.5 text-xs text-[#594436]">
              {formatUsd(result.fpl100MonthlyUsd)}/mo (+
              {formatUsd(result.perAdditionalPersonUsd)} per extra person)
            </p>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
                Statutory Thresholds Matched
              </p>
              <p className="mt-1 font-mono text-xl font-bold text-emerald-800">
                {
                  result.benchmarks.filter((b) => b.eligibleAtReportedIncome === true)
                    .length
                }{" "}
                of {result.benchmarks.length} thresholds
              </p>
            </div>
            <Link
              href={`/grants/categories/financial-assistance?state=${state}`}
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#5c371d] hover:underline"
            >
              <span>Explore {state} Financial Programs</span>
              <ArrowRightIcon size={12} />
            </Link>
          </div>
        </div>

        {/* 7 Statutory Benchmark Threshold Rows */}
        <div className="mt-5 grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {result.benchmarks.map((b) => (
            <div
              key={b.program}
              className={`rounded-xl border p-3.5 ${
                b.eligibleAtReportedIncome
                  ? "border-emerald-300 bg-emerald-50/70"
                  : "border-[#e4d8c8] bg-[#faf6f0]"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#1f140e]">
                  {b.program}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    b.eligibleAtReportedIncome
                      ? "bg-emerald-700 text-[#ffffff]"
                      : "bg-[#e4d8c8] text-[#3f2d22]"
                  }`}
                >
                  {b.eligibleAtReportedIncome ? (
                    <>
                      <CheckCircleIcon size={11} />
                      <span>Within Cap</span>
                    </>
                  ) : (
                    <span>Over Threshold</span>
                  )}
                </span>
              </div>
              <p className="mt-1 font-mono text-xs font-semibold text-[#5c371d]">
                Cap: {formatUsd(b.maxAnnualUsd)}/yr ({formatUsd(b.maxMonthlyUsd)}/mo)
              </p>
              <p className="mt-1 text-xs text-[#594436]">{b.note}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function EitcCalculatorPanel({
  initialResult,
  onResultChange,
  onRunStatusChange,
}: {
  initialResult: EitcCalculationResult;
  onResultChange?: (result: EitcCalculationResult) => void;
  onRunStatusChange?: (status: CalculatorRunStatusDTO) => void;
}) {
  const { openUnlockModal } = useAccessGate();
  const [filingStatus, setFilingStatus] = useState<EitcFilingStatus>(
    initialResult.filingStatus
  );
  const [qualifyingChildren, setQualifyingChildren] = useState(
    String(initialResult.qualifyingChildren)
  );
  const [earnedIncomeUsd, setEarnedIncomeUsd] = useState(
    String(initialResult.earnedIncomeUsd)
  );
  const [agiUsd, setAgiUsd] = useState(String(initialResult.agiUsd));
  const [investmentIncomeUsd, setInvestmentIncomeUsd] = useState(
    String(initialResult.investmentIncomeUsd)
  );
  const [result, setResult] = useState<EitcCalculationResult>(initialResult);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const qs = new URLSearchParams({
        filingStatus,
        qualifyingChildren,
        earnedIncomeUsd: earnedIncomeUsd.trim() || "0",
        agiUsd: agiUsd.trim() || earnedIncomeUsd.trim() || "0",
        investmentIncomeUsd: investmentIncomeUsd.trim() || "0",
      });
      const res = await fetch(`/api/calculators/eitc?${qs.toString()}`);
      const json = (await res.json()) as {
        ok: boolean;
        code?: string;
        error?: string;
        calculatorRuns?: CalculatorRunStatusDTO;
      } & Partial<EitcCalculationResult>;
      if (json.calculatorRuns) {
        onRunStatusChange?.(json.calculatorRuns);
      }
      if (!res.ok || !json.ok || !json.allRows2026) {
        const msg = json.error ?? "Could not calculate 2026 EITC.";
        if (res.status === 403 || json.code === "CALCULATOR_LIMIT_REACHED") {
          openUnlockModal({
            headline: "Calculator run limit reached",
            subline: msg,
          });
        }
        setErrorMsg(msg);
        return;
      }
      const nextResult = json as EitcCalculationResult;
      setResult(nextResult);
      onResultChange?.(nextResult);
    } catch {
      setErrorMsg("Network error estimating EITC.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[#d6c5af] bg-[#ffffff] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
              IRS Revenue Procedure 2025-32 · Tax Year 2026
            </p>
            <h2 className="mt-1 text-lg font-semibold text-[#1f140e] sm:text-xl">
              2026 Earned Income Tax Credit (EITC) Estimator
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e4d8c8] bg-[#faf6f0] px-3 py-1 text-xs font-semibold text-[#5c371d]">
            Investment Income Cap: $12,200
          </span>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6"
        >
          <div>
            <label
              htmlFor="calc-eitc-status"
              className="block text-xs font-semibold text-[#3f2d22]"
            >
              Filing Status
            </label>
            <select
              id="calc-eitc-status"
              value={filingStatus}
              onChange={(e) => setFilingStatus(e.target.value as EitcFilingStatus)}
              className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
            >
              <option value="single">Single</option>
              <option value="hoh">Head of Household</option>
              <option value="mfj">Married Filing Jointly</option>
              <option value="qss">Qualifying Surviving Spouse</option>
              <option value="mfs">Married Filing Separately</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="calc-eitc-kids"
              className="block text-xs font-semibold text-[#3f2d22]"
            >
              Qualifying Children
            </label>
            <select
              id="calc-eitc-kids"
              value={qualifyingChildren}
              onChange={(e) => setQualifyingChildren(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
            >
              <option value="0">0 Children ($664 max)</option>
              <option value="1">1 Child ($4,427 max)</option>
              <option value="2">2 Children ($7,316 max)</option>
              <option value="3">3+ Children ($8,231 max)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="calc-eitc-earned"
              className="block text-xs font-semibold text-[#3f2d22]"
            >
              Earned Income ($)
            </label>
            <input
              id="calc-eitc-earned"
              type="number"
              min={0}
              step={100}
              value={earnedIncomeUsd}
              onChange={(e) => setEarnedIncomeUsd(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
            />
          </div>

          <div>
            <label
              htmlFor="calc-eitc-agi"
              className="block text-xs font-semibold text-[#3f2d22]"
            >
              Total AGI ($)
            </label>
            <input
              id="calc-eitc-agi"
              type="number"
              min={0}
              step={100}
              value={agiUsd}
              onChange={(e) => setAgiUsd(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
            />
          </div>

          <div>
            <label
              htmlFor="calc-eitc-inv"
              className="block text-xs font-semibold text-[#3f2d22]"
            >
              Investment Income ($)
            </label>
            <input
              id="calc-eitc-inv"
              type="number"
              min={0}
              step={100}
              value={investmentIncomeUsd}
              onChange={(e) => setInvestmentIncomeUsd(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={loading}
              className="h-10 w-full rounded-xl bg-[#b3743c] px-4 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#9c612e] disabled:opacity-60 sm:text-sm"
            >
              {loading ? "Calculating…" : "Estimate EITC"}
            </button>
          </div>
        </form>

        {errorMsg && (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-900"
          >
            {errorMsg}
          </div>
        )}

        {/* Verdict */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[#4c3525] bg-[#231710] p-4 text-[#fbf7f2]">
            <p className="text-[11px] uppercase tracking-wider text-[#decbb7]">
              Estimated 2026 Federal EITC
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-emerald-300">
              {formatUsd(result.estimatedEitcUsd)}
            </p>
            <p className="mt-1 text-xs font-semibold text-[#e7ba8c]">
              {result.phaseStatus}
            </p>
          </div>

          <div className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-4 sm:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
                IRS Thresholds Applied
              </p>
              <Link
                href="/grants/categories/financial-assistance?q=EITC"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#5c371d] hover:underline"
              >
                <span>State EITC Matches &amp; Free VITA Tax Prep</span>
                <ArrowRightIcon size={12} />
              </Link>
            </div>
            <p className="mt-1.5 text-sm text-[#1f140e]">{result.explanation}</p>
            <p className="mt-2 font-mono text-xs text-[#594436]">
              Max Tier Credit: {formatUsd(result.maxCreditUsd)} · Plateau @{" "}
              {formatUsd(result.earnedIncomeThresholdUsd)} · Phaseout{" "}
              {formatUsd(result.phaseoutStartUsd)} –{" "}
              {formatUsd(result.completedPhaseoutUsd)}
            </p>
          </div>
        </div>

        {/* Official IRS Rev Proc 2025-32 Table */}
        <div className="mt-5 overflow-x-auto rounded-xl border border-[#e4d8c8]">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead className="bg-[#f3ece2] text-[#3f2d22]">
              <tr>
                <th className="px-3.5 py-2.5 font-semibold">Qualifying Children</th>
                <th className="px-3.5 py-2.5 font-semibold">2026 Max Credit</th>
                <th className="px-3.5 py-2.5 font-semibold">Plateau Earned Income</th>
                <th className="px-3.5 py-2.5 font-semibold">Single/HoH Cutoff</th>
                <th className="px-3.5 py-2.5 font-semibold">MFJ Joint Cutoff</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e4d8c8] bg-[#ffffff] text-[#1f140e]">
              {result.allRows2026.map((r) => (
                <tr
                  key={r.children}
                  className={
                    r.children === result.qualifyingChildren ? "bg-amber-50/70 font-semibold" : ""
                  }
                >
                  <td className="px-3.5 py-2">{r.label}</td>
                  <td className="px-3.5 py-2 font-mono">{formatUsd(r.maxCredit)}</td>
                  <td className="px-3.5 py-2 font-mono">
                    {formatUsd(r.earnedIncomePlateau)}
                  </td>
                  <td className="px-3.5 py-2 font-mono">
                    {formatUsd(r.otherCompletedPhaseout)}
                  </td>
                  <td className="px-3.5 py-2 font-mono">
                    {formatUsd(r.mfjCompletedPhaseout)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-3 flex items-center gap-1.5 text-[11px] text-[#594436]">
          <AlertCircleIcon size={13} className="shrink-0 text-[#764827]" />
          <span>
            Informational rule-based estimate only (not tax, legal, or financial advice, and not a
            recommendation to claim). Age 25–64 rules apply with 0 qualifying children; confirm final
            figures on IRS Schedule EIC / Form 1040 or at official IRS VITA sites.
          </span>
        </p>
      </div>
    </div>
  );
}
