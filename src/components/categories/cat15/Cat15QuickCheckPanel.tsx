"use client";

import { useState } from "react";
import { useAccessGate } from "@/components/auth/AccessGateContext";
import { CheckCircleIcon, ExternalLinkIcon, ShieldCheckIcon } from "@/components/ui/Icons";
import { US_STATES_AND_DC } from "@/config/geography/us-states";
import { isSafeHttpUrl } from "@/lib/formatting/display";
import type { Cat15QuickCheckResult } from "@/services/cat15/senior-query.service";

export default function Cat15QuickCheckPanel({
  initialResult,
}: {
  initialResult: Cat15QuickCheckResult;
}) {
  const [state, setState] = useState(initialResult.stateCode);
  const [age, setAge] = useState(String(initialResult.age));
  const [householdSize, setHouseholdSize] = useState(String(initialResult.householdSize));
  const [magi, setMagi] = useState(String(initialResult.annualMagiUsd));
  const [filingStatus, setFilingStatus] = useState<"single" | "hoh" | "mfj" | "mfs">(
    initialResult.filingStatus
  );
  const [housingStatus, setHousingStatus] = useState<"homeowner" | "renter">(
    initialResult.housingStatus
  );
  const { openUnlockModal } = useAccessGate();
  const [result, setResult] = useState<Cat15QuickCheckResult>(initialResult);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function runCheck(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const qs = new URLSearchParams({
        state,
        age,
        householdSize,
        annualMagiUsd: magi,
        filingStatus,
        housingStatus,
      });
      const res = await fetch(`/api/cat-15/quick-check?${qs.toString()}`);
      const json = (await res.json()) as {
        ok: boolean;
        code?: string;
        error?: string;
      } & Partial<Cat15QuickCheckResult>;
      if (!res.ok || !json.ok || !json.stateCode) {
        const msg = json.error ?? "Unable to compute senior eligibility check.";
        if (res.status === 403 || json.code === "CALCULATOR_LIMIT_REACHED") {
          openUnlockModal({
            headline: "Calculator run limit reached",
            subline: msg,
          });
        }
        setErrorMsg(msg);
        return;
      }
      setResult(json as Cat15QuickCheckResult);
    } catch {
      setErrorMsg("Network error running senior quick-check.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-2xl border border-[#d6c5af] bg-[#ffffff] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
            Age, FPL & OBBBA $6,000 Deduction Fast-Check (2026–2027)
          </p>
          <h2 className="mt-1 text-lg font-semibold text-[#1f140e]">
            Check SCSEP (125% FPL), SFMNP (185% FPL), $6,000 Senior Deduction & State Relief
          </h2>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e4d8c8] bg-[#faf6f0] px-3 py-1 text-xs font-semibold text-[#5c371d]">
          <ShieldCheckIcon size={13} />
          2027 SSA/SSI COLA: +3.6%
        </span>
      </div>

      <form
        onSubmit={runCheck}
        className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
      >
        <div>
          <label htmlFor="qc-age" className="block text-[11px] font-semibold text-[#594436]">
            Age
          </label>
          <input
            id="qc-age"
            type="number"
            min={18}
            max={115}
            value={age}
            onChange={(e) => setAge(e.target.value)}
            className="mt-1 h-9 w-full rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
          />
        </div>

        <div>
          <label htmlFor="qc-state" className="block text-[11px] font-semibold text-[#594436]">
            State / DC
          </label>
          <select
            id="qc-state"
            value={state}
            onChange={(e) => setState(e.target.value)}
            className="mt-1 h-9 w-full rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-2 text-sm text-[#1f140e]"
          >
            {US_STATES_AND_DC.map((st) => (
              <option key={st.code} value={st.code}>
                {st.code} — {st.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="qc-hh" className="block text-[11px] font-semibold text-[#594436]">
            Household Size
          </label>
          <select
            id="qc-hh"
            value={householdSize}
            onChange={(e) => setHouseholdSize(e.target.value)}
            className="mt-1 h-9 w-full rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-2 text-sm text-[#1f140e]"
          >
            {[1, 2, 3, 4].map((n) => (
              <option key={n} value={String(n)}>
                {n} {n === 1 ? "person" : "people"}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="qc-magi" className="block text-[11px] font-semibold text-[#594436]">
            Annual Income / MAGI
          </label>
          <input
            id="qc-magi"
            type="number"
            min={0}
            step={500}
            value={magi}
            onChange={(e) => setMagi(e.target.value)}
            className="mt-1 h-9 w-full rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
          />
        </div>

        <div>
          <label htmlFor="qc-filing" className="block text-[11px] font-semibold text-[#594436]">
            IRS Filing Status
          </label>
          <select
            id="qc-filing"
            value={filingStatus}
            onChange={(e) => setFilingStatus(e.target.value as typeof filingStatus)}
            className="mt-1 h-9 w-full rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-2 text-sm text-[#1f140e]"
          >
            <option value="single">Single</option>
            <option value="hoh">Head of Household</option>
            <option value="mfj">Married Filing Jointly</option>
            <option value="mfs">Married Filing Separately</option>
          </select>
        </div>

        <div className="flex items-end gap-2">
          <div className="flex-1">
            <label htmlFor="qc-housing" className="block text-[11px] font-semibold text-[#594436]">
              Housing
            </label>
            <select
              id="qc-housing"
              value={housingStatus}
              onChange={(e) => setHousingStatus(e.target.value as typeof housingStatus)}
              className="mt-1 h-9 w-full rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-2 text-sm text-[#1f140e]"
            >
              <option value="homeowner">Homeowner</option>
              <option value="renter">Renter</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="h-9 shrink-0 rounded-lg bg-[#5c371d] px-3.5 text-xs font-semibold text-[#ffffff] hover:bg-[#4c2d17] disabled:opacity-50"
          >
            {loading ? "Checking…" : "Check"}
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

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
            OBBBA Enhanced Senior Deduction (Sch. 1-A)
          </p>
          <p className="mt-1 font-mono text-xl font-bold text-[#1f140e]">
            ${result.estimatedSeniorDeductionUsd.toLocaleString("en-US")}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[#594436]">
            {result.seniorDeductionNote}
          </p>
        </div>

        <div className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
            2026 {result.stateCode} FPL Benchmarks (HH {result.householdSize})
          </p>
          <ul className="mt-1.5 space-y-1 text-xs text-[#3f2d22]">
            <li className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1">
                <CheckCircleIcon
                  size={13}
                  className={result.scsepIncomeEligible ? "text-emerald-700" : "text-[#9a7d65]"}
                />
                SCSEP Paid Work (55+, 125%)
              </span>
              <span className="font-mono font-semibold">
                ≤${result.scsep125FplCapUsd.toLocaleString("en-US")}
              </span>
            </li>
            <li className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1">
                <CheckCircleIcon
                  size={13}
                  className={result.csfpIncomeEligible ? "text-emerald-700" : "text-[#9a7d65]"}
                />
                CSFP Food Box (60+, 130%)
              </span>
              <span className="font-mono font-semibold">
                ≤${result.csfp130FplCapUsd.toLocaleString("en-US")}
              </span>
            </li>
            <li className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1">
                <CheckCircleIcon
                  size={13}
                  className={result.sfmnpIncomeEligible ? "text-emerald-700" : "text-[#9a7d65]"}
                />
                SFMNP Produce (60+, 185%)
              </span>
              <span className="font-mono font-semibold">
                ≤${result.sfmnp185FplCapUsd.toLocaleString("en-US")}
              </span>
            </li>
          </ul>
        </div>

        <div className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
            {result.stateCode} Property Tax & Pension Aid Routing
          </p>
          {result.stateAgingPortal ? (
            <div className="mt-1 space-y-1 text-xs text-[#3f2d22]">
              <p className="font-semibold text-[#1f140e]">
                {result.stateAgingPortal.agencyName} ({result.stateAgingPortal.minAgePropertyRelief}+ Tax Relief)
              </p>
              <p className="line-clamp-2 text-[#594436]">
                {result.housingStatus === "renter" && !result.stateAgingPortal.appliesToRenters
                  ? `${result.stateCode} property relief targets primary homeowners; check federal TCE & ACL services below.`
                  : result.stateAgingPortal.propertyReliefSummary}
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                {isSafeHttpUrl(result.stateAgingPortal.propertyTaxUrl) && (
                  <a
                    href={result.stateAgingPortal.propertyTaxUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#5c371d] hover:underline"
                  >
                    Tax Relief <ExternalLinkIcon size={11} />
                  </a>
                )}
                {isSafeHttpUrl(result.aclPensionProject.url) && (
                  <a
                    href={result.aclPensionProject.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#5c371d] hover:underline"
                  >
                    {result.aclPensionProject.regionLabel} <ExternalLinkIcon size={11} />
                  </a>
                )}
              </div>
            </div>
          ) : (
            <p className="mt-1 text-xs text-[#594436]">
              Call Eldercare Locator at 1-800-677-1116 for local AAA & assessor routing.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
