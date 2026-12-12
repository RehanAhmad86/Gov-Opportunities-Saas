"use client";

import Link from "next/link";
import { useState } from "react";
import { useAccessGate } from "@/components/auth/AccessGateContext";
import {
  ArrowRightIcon,
  CheckCircleIcon,
  ExternalLinkIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import { US_STATES_AND_DC } from "@/config/geography/us-states";
import type { CalculatorRunStatusDTO } from "@/lib/auth/calculator-gate";
import { formatUsd, isSafeHttpUrl } from "@/lib/formatting/display";
import type { Cat15QuickCheckResult } from "@/services/cat15/senior-query.service";
import type { Cat16ScreenerResult } from "@/services/cat16/disability-veterans-query.service";

export function SeniorBenefitsPanel({
  initialResult,
  onResultChange,
  onRunStatusChange,
}: {
  initialResult: Cat15QuickCheckResult;
  onResultChange?: (result: Cat15QuickCheckResult) => void;
  onRunStatusChange?: (status: CalculatorRunStatusDTO) => void;
}) {
  const { openUnlockModal } = useAccessGate();
  const [taxYear, setTaxYear] = useState<"2026" | "2027">(
    String(initialResult.taxYear) as "2026" | "2027"
  );
  const [state, setState] = useState(initialResult.stateCode);
  const [age, setAge] = useState(String(initialResult.age));
  const [householdSize, setHouseholdSize] = useState(
    String(initialResult.householdSize)
  );
  const [magi, setMagi] = useState(String(initialResult.annualMagiUsd));
  const [filingStatus, setFilingStatus] = useState(initialResult.filingStatus);
  const [housingStatus, setHousingStatus] = useState(initialResult.housingStatus);
  const [result, setResult] = useState<Cat15QuickCheckResult>(initialResult);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const qs = new URLSearchParams({
        taxYear,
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
        calculatorRuns?: CalculatorRunStatusDTO;
      } & Partial<Cat15QuickCheckResult>;
      if (json.calculatorRuns) {
        onRunStatusChange?.(json.calculatorRuns);
      }
      if (!res.ok || !json.ok || !json.stateCode) {
        const msg = json.error ?? "Could not calculate senior rules.";
        if (res.status === 403 || json.code === "CALCULATOR_LIMIT_REACHED") {
          openUnlockModal({
            headline: "Calculator run limit reached",
            subline: msg,
          });
        }
        setErrorMsg(msg);
        return;
      }
      const nextResult = json as Cat15QuickCheckResult;
      setResult(nextResult);
      onResultChange?.(nextResult);
    } catch {
      setErrorMsg("Network error checking senior rules.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-[#d6c5af] bg-[#ffffff] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
            SSA 2026/2027 COLA &amp; SSI · CMS Medicare Part B &amp; IRMAA · IRS Schedule 1-A
          </p>
          <h2 className="mt-1 text-lg font-semibold text-[#1f140e] sm:text-xl">
            Senior COLA, Medicare Part B / IRMAA &amp; $6,000 OBBBA Tax Estimator
          </h2>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e4d8c8] bg-[#faf6f0] px-3 py-1 text-xs font-semibold text-[#5c371d]">
          <ShieldCheckIcon size={13} />
          {result.taxYear} COLA: +{result.colaPct}%
        </span>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-6"
      >
        <div>
          <label
            htmlFor="calc-sr-year"
            className="block text-xs font-semibold text-[#3f2d22]"
          >
            Benefit / Tax Year
          </label>
          <select
            id="calc-sr-year"
            value={taxYear}
            onChange={(e) => setTaxYear(e.target.value as "2026" | "2027")}
            className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
          >
            <option value="2026">2026 (2.8% COLA)</option>
            <option value="2027">2027 (3.6% COLA)</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="calc-sr-state"
            className="block text-xs font-semibold text-[#3f2d22]"
          >
            State / DC
          </label>
          <select
            id="calc-sr-state"
            value={state}
            onChange={(e) => setState(e.target.value)}
            className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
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
            htmlFor="calc-sr-age"
            className="block text-xs font-semibold text-[#3f2d22]"
          >
            Age (18–110)
          </label>
          <input
            id="calc-sr-age"
            type="number"
            min={18}
            max={110}
            value={age}
            onChange={(e) => setAge(e.target.value)}
            className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
          />
        </div>

        <div>
          <label
            htmlFor="calc-sr-filing"
            className="block text-xs font-semibold text-[#3f2d22]"
          >
            Filing Status
          </label>
          <select
            id="calc-sr-filing"
            value={filingStatus}
            onChange={(e) => setFilingStatus(e.target.value as typeof filingStatus)}
            className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
          >
            <option value="single">Single</option>
            <option value="hoh">Head of Household</option>
            <option value="mfj">Married Filing Jointly</option>
            <option value="mfs">Married Filing Separately</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="calc-sr-magi"
            className="block text-xs font-semibold text-[#3f2d22]"
          >
            Annual MAGI ($)
          </label>
          <input
            id="calc-sr-magi"
            type="number"
            min={0}
            step={500}
            value={magi}
            onChange={(e) => setMagi(e.target.value)}
            className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
          />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={loading}
            className="h-10 w-full rounded-xl bg-[#b3743c] px-4 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#9c612e] disabled:opacity-60 sm:text-sm"
          >
            {loading ? "Calculating…" : "Check Senior Rules"}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4 sm:col-span-3 lg:col-span-6">
          <label className="inline-flex items-center gap-2 text-xs text-[#3f2d22]">
            <span>Household Size:</span>
            <input
              type="number"
              min={1}
              max={10}
              value={householdSize}
              onChange={(e) => setHouseholdSize(e.target.value)}
              className="h-8 w-16 rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-2 text-xs"
            />
          </label>
          <label className="inline-flex items-center gap-2 text-xs text-[#3f2d22]">
            <span>Housing:</span>
            <select
              value={housingStatus}
              onChange={(e) => setHousingStatus(e.target.value as typeof housingStatus)}
              className="h-8 rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-2 text-xs"
            >
              <option value="homeowner">Homeowner</option>
              <option value="renter">Renter</option>
            </select>
          </label>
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

      {/* Output Grid */}
      <div className="mt-5 grid grid-cols-1 gap-3 lg:grid-cols-3">
        <div className="rounded-xl border border-[#4c3525] bg-[#231710] p-4 text-[#fbf7f2]">
          <p className="text-[11px] uppercase tracking-wider text-[#decbb7]">
            OBBBA Schedule 1-A Deduction
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#e7ba8c]">
            {formatUsd(result.estimatedSeniorDeductionUsd)}
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-[#decbb7]">
            {result.seniorDeductionNote}
          </p>
        </div>

        <div className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
              {result.taxYear} Medicare Part B
            </p>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                result.irmaaSurchargeApplied
                  ? "bg-amber-200 text-amber-950"
                  : "bg-emerald-100 text-emerald-900"
              }`}
            >
              {result.irmaaSurchargeApplied ? "IRMAA Surcharge" : "Standard"}
            </span>
          </div>
          <p className="mt-1 font-mono text-2xl font-bold text-[#1f140e]">
            ${result.medicarePartBMonthlyUsd.toFixed(2)}/mo
          </p>
          <p className="mt-1 text-xs font-semibold text-[#5c371d]">
            {result.irmaaTierLabel}
          </p>
          <p className="mt-1 text-[11px] text-[#594436]">
            Part B Deductible: ${result.medicarePartBDeductibleUsd} · Part A Inpatient:{" "}
            {formatUsd(result.medicarePartAHospitalDeductibleUsd)} (Uses{" "}
            {result.irmaaLookbackReturnYear} tax return MAGI)
          </p>
        </div>

        <div className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
            SSI Max &amp; Senior Safety-Net Checks
          </p>
          <p className="mt-1 font-mono text-sm font-bold text-[#1f140e]">
            2026 SSI: ${result.ssi2026Rates.single} / ${result.ssi2026Rates.couple} · 2027: $
            {result.ssi2027Rates.single} / ${result.ssi2027Rates.couple}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
            <span
              className={`rounded-md px-2 py-0.5 font-semibold ${
                result.mspQi135Eligible
                  ? "bg-emerald-100 text-emerald-900"
                  : "bg-[#e4d8c8] text-[#594436]"
              }`}
            >
              MSP Part B Help (≤135%): {result.mspQi135Eligible ? "Within Cap" : "Over"}
            </span>
            <span
              className={`rounded-md px-2 py-0.5 font-semibold ${
                result.scsepIncomeEligible
                  ? "bg-emerald-100 text-emerald-900"
                  : "bg-[#e4d8c8] text-[#594436]"
              }`}
            >
              SCSEP (55+, ≤125%): {result.scsepIncomeEligible ? "Within Cap" : "Over Cap"}
            </span>
            <span
              className={`rounded-md px-2 py-0.5 font-semibold ${
                result.sfmnpIncomeEligible
                  ? "bg-emerald-100 text-emerald-900"
                  : "bg-[#e4d8c8] text-[#594436]"
              }`}
            >
              Nutrition (60+, ≤185%): {result.sfmnpIncomeEligible ? "Within Cap" : "Over Cap"}
            </span>
          </div>
          {result.stateAgingPortal &&
            isSafeHttpUrl(result.stateAgingPortal.agingPortalUrl) && (
              <a
                href={result.stateAgingPortal.agingPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-[#5c371d] hover:underline"
              >
                <span>{result.stateAgingPortal.stateName} Aging &amp; Tax Relief Portal</span>
                <ExternalLinkIcon size={11} />
              </a>
            )}
        </div>
      </div>
    </div>
  );
}

export function DisabilityVeteransPanel({
  initialResult,
  onResultChange,
  onRunStatusChange,
}: {
  initialResult: Cat16ScreenerResult;
  onResultChange?: (result: Cat16ScreenerResult) => void;
  onRunStatusChange?: (status: CalculatorRunStatusDTO) => void;
}) {
  const { openUnlockModal } = useAccessGate();
  const [track, setTrack] = useState(initialResult.track);
  const [state, setState] = useState(initialResult.stateCode);
  const [vaRatingPct, setVaRatingPct] = useState(String(initialResult.vaRatingPct));
  const [onsetAge, setOnsetAge] = useState(
    String(initialResult.disabilityOnsetAge)
  );
  const [monthlyEarnings, setMonthlyEarnings] = useState(
    String(initialResult.monthlyEarningsUsd)
  );
  const [isBlind, setIsBlind] = useState(initialResult.isBlind);
  const [schoolQuery, setSchoolQuery] = useState("university");
  const [result, setResult] = useState<Cat16ScreenerResult>(initialResult);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const qs = new URLSearchParams({
        track,
        state,
        vaRatingPct,
        disabilityOnsetAge: onsetAge,
        monthlyEarningsUsd: monthlyEarnings,
        isBlind: isBlind ? "true" : "false",
        schoolQuery,
      });
      const res = await fetch(`/api/cat-16/gids-screener?${qs.toString()}`);
      const json = (await res.json()) as {
        ok: boolean;
        code?: string;
        error?: string;
        calculatorRuns?: CalculatorRunStatusDTO;
      } & Partial<Cat16ScreenerResult>;
      if (json.calculatorRuns) {
        onRunStatusChange?.(json.calculatorRuns);
      }
      if (!res.ok || !json.ok || !json.stateCode) {
        const msg = json.error ?? "Could not run disability & veteran screener.";
        if (res.status === 403 || json.code === "CALCULATOR_LIMIT_REACHED") {
          openUnlockModal({
            headline: "Calculator run limit reached",
            subline: msg,
          });
        }
        setErrorMsg(msg);
        return;
      }
      const nextResult = json as Cat16ScreenerResult;
      setResult(nextResult);
      onResultChange?.(nextResult);
    } catch {
      setErrorMsg("Network error running screener.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-[#d6c5af] bg-[#ffffff] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
            SSA 2026/2027 SGA &amp; TWP · ABLE (&lt;46 Onset) · VA Rating &amp; Live GIDS
          </p>
          <h2 className="mt-1 text-lg font-semibold text-[#1f140e] sm:text-xl">
            Disability SGA / ABLE &amp; Veteran Benefits Screener
          </h2>
        </div>
        <Link
          href="/grants/categories/disability-and-veterans-support"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#5c371d] hover:underline"
        >
          <span>Explore Disability &amp; Veterans Programs</span>
          <ArrowRightIcon size={12} />
        </Link>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-6"
      >
        <div>
          <label
            htmlFor="calc-dv-track"
            className="block text-xs font-semibold text-[#3f2d22]"
          >
            Track
          </label>
          <select
            id="calc-dv-track"
            value={track}
            onChange={(e) => setTrack(e.target.value as typeof track)}
            className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
          >
            <option value="veteran">Veteran / Service Member</option>
            <option value="civilian_disability">Civilian Disability</option>
            <option value="caregiver_survivor">Caregiver / Survivor</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="calc-dv-state"
            className="block text-xs font-semibold text-[#3f2d22]"
          >
            State / DC
          </label>
          <select
            id="calc-dv-state"
            value={state}
            onChange={(e) => setState(e.target.value)}
            className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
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
            htmlFor="calc-dv-va"
            className="block text-xs font-semibold text-[#3f2d22]"
          >
            VA Rating (%)
          </label>
          <select
            id="calc-dv-va"
            value={vaRatingPct}
            onChange={(e) => setVaRatingPct(e.target.value)}
            className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
          >
            <option value="0">0% / Civilian</option>
            <option value="10">10% – 40%</option>
            <option value="50">50% – 60%</option>
            <option value="70">70% – 90%</option>
            <option value="100">100% P&amp;T</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="calc-dv-onset"
            className="block text-xs font-semibold text-[#3f2d22]"
          >
            Onset Age (ABLE &lt;46)
          </label>
          <input
            id="calc-dv-onset"
            type="number"
            min={0}
            max={100}
            value={onsetAge}
            onChange={(e) => setOnsetAge(e.target.value)}
            className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
          />
        </div>

        <div>
          <label
            htmlFor="calc-dv-earn"
            className="block text-xs font-semibold text-[#3f2d22]"
          >
            Monthly Earnings ($)
          </label>
          <input
            id="calc-dv-earn"
            type="number"
            min={0}
            step={50}
            value={monthlyEarnings}
            onChange={(e) => setMonthlyEarnings(e.target.value)}
            className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
          />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={loading}
            className="h-10 w-full rounded-xl bg-[#b3743c] px-4 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#9c612e] disabled:opacity-60 sm:text-sm"
          >
            {loading ? "Screening…" : "Run Screener & GIDS"}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4 sm:col-span-3 lg:col-span-6">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#3f2d22]">
            <input
              type="checkbox"
              checked={isBlind}
              onChange={(e) => setIsBlind(e.target.checked)}
            />
            <span>Statutory Blind SGA Limits ($2,830 in 2026 / $2,950 in 2027)</span>
          </label>

          <label className="inline-flex items-center gap-2 text-xs text-[#3f2d22]">
            <span>GI Bill GIDS School Search:</span>
            <input
              type="text"
              value={schoolQuery}
              onChange={(e) => setSchoolQuery(e.target.value)}
              placeholder="e.g., Austin, state tech"
              className="h-8 rounded-lg border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-xs"
            />
          </label>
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

      {/* Output Grid */}
      <div className="mt-5 grid grid-cols-1 gap-3 lg:grid-cols-3">
        <div className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
            §529A ABLE Account (&lt;46 Rule)
          </p>
          <p className="mt-1 text-base font-bold text-[#1f140e]">
            {result.ableEligibleUnder46 ? "Meets Age <46 Rule" : "Outside Age <46 Rule"}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[#594436]">
            {result.ableNote}
          </p>
        </div>

        <div className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
            SSA SGA Check ({result.isBlind ? "Statutory Blind" : "Non-Blind"})
          </p>
          <p className="mt-1 font-mono text-sm font-bold text-[#1f140e]">
            2026 Limit: {formatUsd(result.applicable2026SgaLimitUsd)}/mo{" "}
            {result.belowApplicable2026Sga ? "(Below)" : "(Above)"}
          </p>
          <p className="mt-0.5 font-mono text-sm font-bold text-[#1f140e]">
            2027 Limit: {formatUsd(result.applicable2027SgaLimitUsd)}/mo{" "}
            {result.belowApplicable2027Sga ? "(Below)" : "(Above)"}
          </p>
          <p className="mt-1 text-xs text-[#594436]">
            TWP Trigger: {formatUsd(1210)} (2026) / {formatUsd(1270)} (2027) ·{" "}
            {result.triggers2027Twp ? "Counts as TWP month" : "Below TWP"}
          </p>
        </div>

        <div className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
            Published VA Rating Thresholds ({result.vaRatingPct}%)
          </p>
          <ul className="mt-1.5 space-y-1">
            {result.vaUnlockBadges.map((b) => (
              <li
                key={b}
                className="flex items-center gap-1.5 text-xs font-medium text-[#1f140e]"
              >
                <CheckCircleIcon size={12} className="shrink-0 text-emerald-700" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {result.gidsSchools.length > 0 && (
        <div className="mt-4 rounded-xl border border-[#e4d8c8] bg-[#fdfaf5] p-4">
          <p className="text-xs font-semibold text-[#1f140e]">
            Live VA GIDS Institutions ({result.gidsSchools.length} matched)
          </p>
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {result.gidsSchools.map((s) => (
              <div
                key={s.facilityCode}
                className="rounded-lg border border-[#e4d8c8] bg-[#ffffff] p-3 text-xs"
              >
                <p className="font-semibold text-[#1f140e]">{s.name}</p>
                <p className="mt-0.5 text-[#594436]">
                  {s.city}, {s.state} {s.bah ? `· BAH ${formatUsd(s.bah)}/mo` : ""}
                </p>
                {isSafeHttpUrl(s.giBillUrl) && (
                  <a
                    href={s.giBillUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1 font-semibold text-[#5c371d] hover:underline"
                  >
                    <span>VA GI Bill Comparison</span>
                    <ExternalLinkIcon size={10} />
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
