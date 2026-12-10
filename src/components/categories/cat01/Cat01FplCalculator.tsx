"use client";

import { useMemo, useState } from "react";
import { CalculatorIcon, CheckCircleIcon, AlertCircleIcon } from "@/components/ui/Icons";
import {
  US_STATES_AND_DC,
  resolveFplRegionFromState,
} from "@/config/geography/us-states";
import { formatUsd } from "@/lib/formatting/display";
import type { FplCalculationResponse } from "@/types/cat01-discovery";

interface Cat01FplCalculatorProps {
  initialData: FplCalculationResponse;
}

export default function Cat01FplCalculator({
  initialData,
}: Cat01FplCalculatorProps) {
  const [selectedState, setSelectedState] = useState<string>("US");
  const [householdSize, setHouseholdSize] = useState<number>(initialData.householdSize);
  const [incomePeriod, setIncomePeriod] = useState<"annual" | "monthly">("annual");
  const [incomeInput, setIncomeInput] = useState<string>("32000");

  const computed = useMemo(() => {
    const region = resolveFplRegionFromState(selectedState);
    const rows = initialData.referenceTable[region] ?? initialData.referenceTable.us;
    const row7 = rows.find((r) => r.householdSize === 7)?.incomeUsd ?? 0;
    const row8 = rows.find((r) => r.householdSize === 8)?.incomeUsd ?? 0;
    const perAdditionalPersonUsd = Math.max(0, row8 - row7);

    const fpl100AnnualUsd =
      householdSize <= 8
        ? (rows.find((r) => r.householdSize === householdSize)?.incomeUsd ?? 0)
        : row8 + (householdSize - 8) * perAdditionalPersonUsd;

    const parsedNumeric = Number(incomeInput.replace(/[^0-9.]/g, ""));
    const annualIncomeUsd =
      incomeInput.trim() !== "" && Number.isFinite(parsedNumeric) && parsedNumeric >= 0
        ? incomePeriod === "monthly"
          ? Math.round(parsedNumeric * 12)
          : Math.round(parsedNumeric)
        : null;

    const percentOfFpl =
      annualIncomeUsd !== null && fpl100AnnualUsd > 0
        ? Math.round((annualIncomeUsd / fpl100AnnualUsd) * 100)
        : null;

    const benchmarks = initialData.benchmarks.map((b) => {
      const maxAnnualUsd = Math.round((fpl100AnnualUsd * b.thresholdPct) / 100);
      const maxMonthlyUsd = Math.ceil(maxAnnualUsd / 12);
      return {
        ...b,
        maxAnnualUsd,
        maxMonthlyUsd,
        eligibleAtReportedIncome:
          annualIncomeUsd !== null ? annualIncomeUsd <= maxAnnualUsd : null,
      };
    });

    const regionLabel =
      region === "ak"
        ? "Alaska (2026 HHS Guidelines)"
        : region === "hi"
          ? "Hawaii (2026 HHS Guidelines)"
          : "48 Contiguous States & DC (2026 HHS Guidelines)";

    return {
      region,
      regionLabel,
      perAdditionalPersonUsd,
      fpl100AnnualUsd,
      fpl100MonthlyUsd: Math.round(fpl100AnnualUsd / 12),
      annualIncomeUsd,
      percentOfFpl,
      benchmarks,
    };
  }, [initialData, selectedState, householdSize, incomePeriod, incomeInput]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Interactive Inputs */}
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-center gap-2">
            <CalculatorIcon size={18} className="text-[#5c371d]" />
            <h2 className="text-lg font-semibold text-[#1f140e]">
              2026 Federal Poverty Level Estimator
            </h2>
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-[#594436]">
            Powered directly by the 24 ASPE 2026 Poverty Guidelines records in
            MongoDB Atlas, including Alaska, Hawaii, and +1 person increments
            for 9+ households.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="fpl-state"
                className="block text-xs font-semibold uppercase tracking-wider text-[#764827]"
              >
                State (ASPE Region)
              </label>
              <select
                id="fpl-state"
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value)}
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] px-3 text-sm text-[#1f140e] focus:border-[#5c371d] focus:bg-[#ffffff] focus:outline-none"
              >
                <option value="US">48 Contiguous States &amp; DC</option>
                <option value="AK">Alaska (Separate Higher Guideline)</option>
                <option value="HI">Hawaii (Separate Higher Guideline)</option>
                {US_STATES_AND_DC.filter((s) => s.code !== "AK" && s.code !== "HI").map(
                  (st) => (
                    <option key={st.code} value={st.code}>
                      {st.name} ({st.code})
                    </option>
                  )
                )}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="fpl-hh-size"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#764827]"
                >
                  Household Size
                </label>
                <span className="rounded-md bg-[#f3ece2] px-2.5 py-0.5 font-mono text-xs font-bold text-[#5c371d]">
                  {householdSize} {householdSize === 1 ? "person" : "people"}
                </span>
              </div>
              <input
                id="fpl-hh-size"
                type="range"
                min={1}
                max={12}
                value={householdSize}
                onChange={(e) => setHouseholdSize(Number(e.target.value))}
                className="mt-2 w-full accent-[#5c371d]"
              />
              <div className="mt-1 flex justify-between font-mono text-[11px] text-[#594436]">
                <span>1</span>
                <span>4</span>
                <span>8 (base max)</span>
                <span>12 (+{formatUsd(computed.perAdditionalPersonUsd)}/person)</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="fpl-income"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#764827]"
                >
                  Gross Household Income
                </label>
                <div className="inline-flex rounded-full border border-[#d4c1aa] bg-[#faf6f0] p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setIncomePeriod("annual")}
                    className={`rounded-full px-2.5 py-1 transition-colors ${
                      incomePeriod === "annual"
                        ? "bg-[#5c371d] text-[#ffffff]"
                        : "text-[#3f2d22]"
                    }`}
                  >
                    Annual
                  </button>
                  <button
                    type="button"
                    onClick={() => setIncomePeriod("monthly")}
                    className={`rounded-full px-2.5 py-1 transition-colors ${
                      incomePeriod === "monthly"
                        ? "bg-[#5c371d] text-[#ffffff]"
                        : "text-[#3f2d22]"
                    }`}
                  >
                    Monthly
                  </button>
                </div>
              </div>
              <div className="relative mt-1.5">
                <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 font-mono text-sm font-semibold text-[#594436]">
                  $
                </span>
                <input
                  id="fpl-income"
                  type="number"
                  min={0}
                  step={100}
                  value={incomeInput}
                  onChange={(e) => setIncomeInput(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-[#d4c1aa] bg-[#faf6f0] pr-3 pl-8 font-mono text-sm text-[#1f140e] focus:border-[#5c371d] focus:bg-[#ffffff] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-[#d4c1aa] bg-[#f3ece2] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
              {computed.regionLabel}
            </p>
            <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-xs text-[#594436]">100% FPL (Annual / Monthly)</p>
                <p className="font-mono text-xl font-bold text-[#1f140e]">
                  {formatUsd(computed.fpl100AnnualUsd)}{" "}
                  <span className="text-sm font-medium text-[#594436]">
                    ({formatUsd(computed.fpl100MonthlyUsd)}/mo)
                  </span>
                </p>
              </div>
              {computed.percentOfFpl !== null && (
                <div className="rounded-lg bg-[#5c371d] px-3 py-1.5 text-right text-[#ffffff]">
                  <p className="text-[10px] uppercase tracking-wider text-[#e7ba8c]">
                    Your Income Level
                  </p>
                  <p className="font-mono text-base font-bold">
                    {computed.percentOfFpl}% FPL
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Program Threshold Benchmarks */}
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6 lg:col-span-7">
          <h3 className="text-base font-semibold text-[#1f140e]">
            Program Income Thresholds for Household of {householdSize}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#594436]">
            Informational rule-based estimate only (non-government, non-advisory):
            benchmarks reflect 2026 HHS Poverty Guidelines. Official eligibility is
            determined solely by administering agencies using state deductions,
            household composition, and categorical rules.
          </p>

          <div className="mt-4 space-y-3">
            {computed.benchmarks.map((b) => {
              const passes = b.eligibleAtReportedIncome;
              return (
                <div
                  key={b.thresholdPct}
                  className={`rounded-xl border p-4 ${
                    passes === true
                      ? "border-emerald-300 bg-emerald-50/50"
                      : passes === false
                        ? "border-[#e4d8c8] bg-[#faf6f0]"
                        : "border-[#e4d8c8] bg-[#ffffff]"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-[#5c371d] px-2 py-0.5 font-mono text-[11px] font-bold text-[#ffffff]">
                          {b.thresholdPct}% FPL
                        </span>
                        <h4 className="text-sm font-semibold text-[#1f140e]">
                          {b.program}
                        </h4>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#594436]">
                        {b.note}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="font-mono text-sm font-bold text-[#1f140e]">
                        {formatUsd(b.maxAnnualUsd)}/yr
                      </p>
                      <p className="font-mono text-xs text-[#594436]">
                        {formatUsd(b.maxMonthlyUsd)}/mo
                      </p>
                      {passes !== null && (
                        <span
                          className={`mt-1.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            passes
                              ? "bg-emerald-100 text-emerald-900"
                              : "bg-amber-100 text-amber-950"
                          }`}
                        >
                          {passes ? (
                            <>
                              <CheckCircleIcon size={12} />
                              <span>Within Limit</span>
                            </>
                          ) : (
                            <>
                              <AlertCircleIcon size={12} />
                              <span>Above Gross Cap</span>
                            </>
                          )}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Reference Table: US-48 vs AK vs HI */}
      <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6">
        <h3 className="text-base font-semibold text-[#1f140e]">
          2026 ASPE Federal Poverty Guidelines Reference (100% FPL Annual)
        </h3>
        <p className="mt-1 text-xs text-[#594436]">
          Live rows synced from ASPE Poverty Guidelines API (`aspe_fpl`). For households
          larger than 8, add {formatUsd(initialData.referenceTable.us[7]?.incomeUsd - initialData.referenceTable.us[6]?.incomeUsd || 5680)} (US-48/DC),{" "}
          {formatUsd(initialData.referenceTable.ak[7]?.incomeUsd - initialData.referenceTable.ak[6]?.incomeUsd || 7100)} (Alaska), or{" "}
          {formatUsd(initialData.referenceTable.hi[7]?.incomeUsd - initialData.referenceTable.hi[6]?.incomeUsd || 6530)} (Hawaii) per additional person.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#e4d8c8] bg-[#f3ece2] text-xs font-semibold uppercase tracking-wider text-[#5c371d]">
                <th className="px-3.5 py-2.5">Household Size</th>
                <th className="px-3.5 py-2.5">48 States &amp; DC</th>
                <th className="px-3.5 py-2.5">Alaska</th>
                <th className="px-3.5 py-2.5">Hawaii</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0e7da]">
              {initialData.referenceTable.us.map((row) => {
                const ak = initialData.referenceTable.ak.find(
                  (r) => r.householdSize === row.householdSize
                );
                const hi = initialData.referenceTable.hi.find(
                  (r) => r.householdSize === row.householdSize
                );
                const isSelected = row.householdSize === householdSize;
                return (
                  <tr
                    key={row.householdSize}
                    className={isSelected ? "bg-[#faf6f0] font-semibold" : ""}
                  >
                    <td className="px-3.5 py-2.5 font-mono text-[#1f140e]">
                      {row.householdSize} {row.householdSize === 1 ? "Person" : "People"}
                    </td>
                    <td className="px-3.5 py-2.5 font-mono text-[#1f140e]">
                      {formatUsd(row.incomeUsd)}
                    </td>
                    <td className="px-3.5 py-2.5 font-mono text-[#3f2d22]">
                      {ak ? formatUsd(ak.incomeUsd) : "—"}
                    </td>
                    <td className="px-3.5 py-2.5 font-mono text-[#3f2d22]">
                      {hi ? formatUsd(hi.incomeUsd) : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
