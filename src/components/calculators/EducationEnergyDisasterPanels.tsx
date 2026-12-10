"use client";

import Link from "next/link";
import { useState } from "react";
import { useAccessGate } from "@/components/auth/AccessGateContext";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  ExternalLinkIcon,
} from "@/components/ui/Icons";
import { US_STATES_AND_DC } from "@/config/geography/us-states";
import type { CalculatorRunStatusDTO } from "@/lib/auth/calculator-gate";
import { formatUsd, isSafeHttpUrl } from "@/lib/formatting/display";
import type { PellCalculationResult } from "@/services/calculators/calculators.service";
import type { BlsStateUiSnapshot } from "@/services/cat12/employment-query.service";
import type { Cat17DisasterRecallLookupResult } from "@/services/cat17/community-query.service";

interface ScorecardSchool {
  id?: number;
  name: string;
  city: string;
  state: string;
  url: string;
  ownershipLabel: string;
  inStateTuitionUsd: number | null;
  avgNetPriceUsd: number | null;
  pellGrantPercent: number | null;
}

export interface EnergyEvLookupResult {
  location: { zip: string; city: string; state: string };
  utility: { utilityName: string | null; residentialRatePerKwh: number | null };
  nearestStations: Array<{
    id?: number;
    name?: string;
    address?: string;
    network?: string;
    dcfcPorts: number;
    level2Ports: number;
    distanceMiles: number | null;
    url: string;
  }>;
}

export function EducationPellScorecardPanel({
  initialPell,
  onPellChange,
  onRunStatusChange,
}: {
  initialPell: PellCalculationResult;
  onPellChange?: (result: PellCalculationResult) => void;
  onRunStatusChange?: (status: CalculatorRunStatusDTO) => void;
}) {
  const { openUnlockModal } = useAccessGate();
  const [state, setState] = useState(initialPell.stateCode);
  const [householdSize, setHouseholdSize] = useState(
    String(initialPell.householdSize)
  );
  const [familyAgiUsd, setFamilyAgiUsd] = useState(
    String(initialPell.familyAgiUsd)
  );
  const [isSingleParent, setIsSingleParent] = useState(
    initialPell.isSingleParent
  );
  const [enrollmentIntensity, setEnrollmentIntensity] = useState(
    initialPell.enrollmentIntensity
  );
  const [schoolName, setSchoolName] = useState("university");
  const [pellResult, setPellResult] =
    useState<PellCalculationResult>(initialPell);
  const [schools, setSchools] = useState<ScorecardSchool[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const pellQs = new URLSearchParams({
        state,
        householdSize,
        familyAgiUsd: familyAgiUsd.trim() || "0",
        isSingleParent: isSingleParent ? "true" : "false",
        enrollmentIntensity,
        includeScorecard: "1",
        q: schoolName.trim(),
      });

      const pellRes = await fetch(`/api/calculators/pell?${pellQs.toString()}`);
      const pellJson = (await pellRes.json()) as {
        ok: boolean;
        code?: string;
        error?: string;
        schools?: ScorecardSchool[];
        calculatorRuns?: CalculatorRunStatusDTO;
      } & Partial<PellCalculationResult>;

      if (pellJson.calculatorRuns) {
        onRunStatusChange?.(pellJson.calculatorRuns);
      }

      if (!pellRes.ok || !pellJson.ok || !pellJson.awardYear) {
        const msg = pellJson.error ?? "Could not estimate Pell eligibility.";
        if (
          pellRes.status === 403 ||
          pellJson.code === "CALCULATOR_LIMIT_REACHED"
        ) {
          openUnlockModal({
            headline: "Calculator run limit reached",
            subline: msg,
          });
        }
        setErrorMsg(msg);
        return;
      }

      const nextPell = pellJson as PellCalculationResult;
      setPellResult(nextPell);
      onPellChange?.(nextPell);
      if (Array.isArray(pellJson.schools)) {
        setSchools(pellJson.schools);
      }
    } catch {
      setErrorMsg("Network error checking Pell eligibility.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-[#d6c5af] bg-[#ffffff] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
            U.S. Dept. of Education GEN-26-01 · Live College Scorecard
          </p>
          <h2 className="mt-1 text-lg font-semibold text-[#1f140e] sm:text-xl">
            2026–2027 Federal Pell Grant ($7,395 Max) &amp; Net Price Lookup
          </h2>
        </div>
        <Link
          href="/grants/categories/education-and-scholarships"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#5c371d] hover:underline"
        >
          <span>Browse Scholarships &amp; Grants</span>
          <ArrowRightIcon size={12} />
        </Link>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6"
      >
        <div>
          <label
            htmlFor="calc-ed-state"
            className="block text-xs font-semibold text-[#3f2d22]"
          >
            State / DC
          </label>
          <select
            id="calc-ed-state"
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
            htmlFor="calc-ed-size"
            className="block text-xs font-semibold text-[#3f2d22]"
          >
            Household Size
          </label>
          <input
            id="calc-ed-size"
            type="number"
            min={1}
            max={12}
            value={householdSize}
            onChange={(e) => setHouseholdSize(e.target.value)}
            className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
          />
        </div>

        <div>
          <label
            htmlFor="calc-ed-agi"
            className="block text-xs font-semibold text-[#3f2d22]"
          >
            Family AGI ($)
          </label>
          <input
            id="calc-ed-agi"
            type="number"
            min={0}
            step={500}
            value={familyAgiUsd}
            onChange={(e) => setFamilyAgiUsd(e.target.value)}
            className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
          />
        </div>

        <div>
          <label
            htmlFor="calc-ed-int"
            className="block text-xs font-semibold text-[#3f2d22]"
          >
            Enrollment Status
          </label>
          <select
            id="calc-ed-int"
            value={enrollmentIntensity}
            onChange={(e) =>
              setEnrollmentIntensity(e.target.value as typeof enrollmentIntensity)
            }
            className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
          >
            <option value="full_time">Full-Time (100%)</option>
            <option value="three_quarter">3/4-Time (75%)</option>
            <option value="half_time">Half-Time (50%)</option>
            <option value="less_than_half">&lt; Half-Time (25%)</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="calc-ed-school"
            className="block text-xs font-semibold text-[#3f2d22]"
          >
            College Name Search
          </label>
          <input
            id="calc-ed-school"
            type="text"
            value={schoolName}
            onChange={(e) => setSchoolName(e.target.value)}
            placeholder="e.g., state, community college"
            className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
          />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={loading}
            className="h-10 w-full rounded-xl bg-[#b3743c] px-4 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#9c612e] disabled:opacity-60 sm:text-sm"
          >
            {loading ? "Checking…" : "Estimate Pell & Colleges"}
          </button>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#3f2d22] sm:col-span-2 lg:col-span-6">
          <input
            type="checkbox"
            checked={isSingleParent}
            onChange={(e) => setIsSingleParent(e.target.checked)}
          />
          <span>
            Single-Parent Household (uses 225% FPL Max-Pell threshold instead of 175% FPL)
          </span>
        </label>
      </form>

      {errorMsg && (
        <div
          role="alert"
          className="mt-3 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-900"
        >
          {errorMsg}
        </div>
      )}

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-[#4c3525] bg-[#231710] p-4 text-[#fbf7f2]">
          <p className="text-[11px] uppercase tracking-wider text-[#decbb7]">
            2026–2027 Statutory Pell Range
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#e7ba8c]">
            {formatUsd(pellResult.adjustedMinAwardUsd)} –{" "}
            {formatUsd(pellResult.adjustedMaxAwardUsd)}
          </p>
          <p className="mt-1 text-xs text-[#decbb7]">
            Adjusted for {Math.round(pellResult.intensityFactor * 100)}% enrollment (Full-time max $7,395)
          </p>
        </div>

        <div className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-4 sm:col-span-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
            {pellResult.likelyTier}
          </p>
          <p className="mt-1.5 text-sm text-[#1f140e]">{pellResult.note}</p>
          <p className="mt-2 font-mono text-xs text-[#594436]">
            {pellResult.maxPellFplThresholdPct}% FPL Benchmark (Size{" "}
            {pellResult.householdSize}):{" "}
            {formatUsd(pellResult.maxPellFplThresholdUsd)}/yr
          </p>
        </div>
      </div>

      {schools.length > 0 && (
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {schools.map((s) => (
            <div
              key={`${s.id ?? s.name}`}
              className="rounded-xl border border-[#e4d8c8] bg-[#fdfaf5] p-3.5 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold text-[#1f140e]">{s.name}</p>
                <span className="shrink-0 rounded bg-[#f3ece2] px-1.5 py-0.5 text-[10px] font-semibold text-[#5c371d]">
                  {s.ownershipLabel}
                </span>
              </div>
              <p className="mt-0.5 text-[#594436]">
                {s.city}, {s.state}
              </p>
              <p className="mt-1.5 font-mono text-[#1f140e]">
                Avg Net Price:{" "}
                {s.avgNetPriceUsd ? formatUsd(s.avgNetPriceUsd) : "N/A"} ·{" "}
                {s.pellGrantPercent !== null ? `${s.pellGrantPercent}% on Pell` : ""}
              </p>
              {isSafeHttpUrl(s.url) && (
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1 font-semibold text-[#5c371d] hover:underline"
                >
                  <span>College Portal</span>
                  <ExternalLinkIcon size={10} />
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function EnergyEvLookupPanel({
  initialData = null,
  onLookupChange,
  onRunStatusChange,
}: {
  initialData?: EnergyEvLookupResult | null;
  onLookupChange?: (result: EnergyEvLookupResult) => void;
  onRunStatusChange?: (status: CalculatorRunStatusDTO) => void;
} = {}) {
  const { openUnlockModal } = useAccessGate();
  const [zip, setZip] = useState(initialData?.location.zip ?? "94103");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [data, setData] = useState<EnergyEvLookupResult | null>(initialData);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `/api/cat-06/station-utility-lookup?zip=${encodeURIComponent(zip.trim())}`
      );
      const json = (await res.json()) as {
        ok: boolean;
        code?: string;
        error?: string;
        calculatorRuns?: CalculatorRunStatusDTO;
        location?: { zip: string; city: string; state: string };
        utility?: { utilityName: string | null; residentialRatePerKwh: number | null };
        nearestStations?: NonNullable<typeof data>["nearestStations"];
      };
      if (json.calculatorRuns) {
        onRunStatusChange?.(json.calculatorRuns);
      }
      if (!res.ok || !json.ok || !json.location || !json.utility) {
        const msg = json.error ?? "Could not resolve ZIP utility & EV stations.";
        if (res.status === 403 || json.code === "CALCULATOR_LIMIT_REACHED") {
          openUnlockModal({
            headline: "Calculator run limit reached",
            subline: msg,
          });
        }
        throw new Error(msg);
      }
      const nextData: EnergyEvLookupResult = {
        location: json.location,
        utility: json.utility,
        nearestStations: json.nearestStations ?? [],
      };
      setData(nextData);
      onLookupChange?.(nextData);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Lookup failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-[#d6c5af] bg-[#ffffff] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
            Live NREL Utility Rates v3 · NREL Alt-Fuel Stations · Active State Rebates
          </p>
          <h2 className="mt-1 text-lg font-semibold text-[#1f140e] sm:text-xl">
            ZIP Electric Utility Rate &amp; Public EV Charger Locator
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/grants/categories/energy-and-utility-assistance"
            className="text-xs font-semibold text-[#5c371d] hover:underline"
          >
            Energy Rebates →
          </Link>
          <Link
            href="/grants/categories/ev-and-transportation-incentives"
            className="text-xs font-semibold text-[#5c371d] hover:underline"
          >
            EV Incentives →
          </Link>
        </div>
      </div>

      {/* Mandatory OBBBA Terminated Credit Warning */}
      <div className="mt-3.5 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950">
        <AlertCircleIcon size={15} className="mt-0.5 shrink-0 text-amber-800" />
        <span>
          <strong>IRS 2026 Statutory Status (OBBBA):</strong> Federal tax credits{" "}
          <strong>Section 25C</strong> (Home Efficiency) and <strong>Section 25D</strong>{" "}
          (Residential Solar/Battery) terminated after <strong>Dec 31, 2025</strong>, and{" "}
          <strong>Section 30D</strong> (New Clean Vehicle Credit) terminated after{" "}
          <strong>Sept 30, 2025</strong>. Look up active{" "}
          <strong>state HEAR/HOMES rebates, WAP, LIHEAP, and utility EV charger credits</strong> below.
        </span>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
      >
        <div className="w-full sm:w-56">
          <label
            htmlFor="calc-ev-zip"
            className="block text-xs font-semibold text-[#3f2d22]"
          >
            5-Digit U.S. ZIP Code
          </label>
          <input
            id="calc-ev-zip"
            type="text"
            maxLength={5}
            value={zip}
            onChange={(e) => setZip(e.target.value)}
            placeholder="e.g., 94103"
            className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-3 text-sm text-[#1f140e]"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="h-10 rounded-xl bg-[#b3743c] px-5 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#9c612e] disabled:opacity-60 sm:text-sm"
        >
          {loading ? "Querying NREL…" : "Check ZIP Utility & Chargers"}
        </button>
      </form>

      {errorMsg && (
        <div
          role="alert"
          className="mt-3 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-900"
        >
          {errorMsg}
        </div>
      )}

      {data && (
        <div className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
                Local Electric Utility ({data.location.city}, {data.location.state})
              </p>
              <p className="mt-1 text-base font-bold text-[#1f140e]">
                {data.utility.utilityName ?? "Utility Info Available"}
              </p>
              <p className="mt-1 font-mono text-sm font-semibold text-[#5c371d]">
                Avg Residential Rate:{" "}
                {data.utility.residentialRatePerKwh !== null
                  ? `$${data.utility.residentialRatePerKwh.toFixed(3)} / kWh`
                  : "Check local utility tariff"}
              </p>
            </div>

            <div className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
                Public EV Chargers Within 25 Miles
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#1f140e]">
                {data.nearestStations.length} stations shown
              </p>
              <Link
                href={`/grants/categories/ev-and-transportation-incentives?state=${data.location.state}`}
                className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#5c371d] hover:underline"
              >
                <span>View {data.location.state} State EV &amp; Utility Programs</span>
                <ArrowRightIcon size={12} />
              </Link>
            </div>
          </div>

          {data.nearestStations.length > 0 && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {data.nearestStations.slice(0, 6).map((st, idx) => (
                <div
                  key={`${st.id ?? idx}`}
                  className="rounded-xl border border-[#e4d8c8] bg-[#fdfaf5] p-3 text-xs"
                >
                  <p className="font-semibold text-[#1f140e]">{st.name}</p>
                  <p className="mt-0.5 text-[#594436]">
                    {st.network} · {st.dcfcPorts} DC Fast · {st.level2Ports} L2{" "}
                    {st.distanceMiles !== null ? `· ${st.distanceMiles} mi` : ""}
                  </p>
                  {isSafeHttpUrl(st.url) && (
                    <a
                      href={st.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex items-center gap-1 font-semibold text-[#5c371d] hover:underline"
                    >
                      <span>AFDC Station Details</span>
                      <ExternalLinkIcon size={10} />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function DisasterRecallUiPanel({
  initialDisaster,
  initialBls,
  onResultChange,
  onRunStatusChange,
}: {
  initialDisaster: Cat17DisasterRecallLookupResult;
  initialBls: BlsStateUiSnapshot;
  onResultChange?: (
    disaster: Cat17DisasterRecallLookupResult,
    bls: BlsStateUiSnapshot,
    county: string
  ) => void;
  onRunStatusChange?: (status: CalculatorRunStatusDTO) => void;
}) {
  const { openUnlockModal } = useAccessGate();
  const [state, setState] = useState(initialDisaster.stateCode);
  const [county, setCounty] = useState("");
  const [recallProduct, setRecallProduct] = useState("smoke");
  const [disaster, setDisaster] =
    useState<Cat17DisasterRecallLookupResult>(initialDisaster);
  const [bls, setBls] = useState<BlsStateUiSnapshot>(initialBls);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const disQs = new URLSearchParams({
        state,
        county: county.trim(),
        recallProduct: recallProduct.trim() || "smoke",
        includeBls: "1",
      });
      const disRes = await fetch(
        `/api/cat-17/disaster-recall-lookup?${disQs.toString()}`
      );
      const disJson = (await disRes.json()) as {
        ok: boolean;
        code?: string;
        error?: string;
        blsSnapshot?: BlsStateUiSnapshot;
        calculatorRuns?: CalculatorRunStatusDTO;
      } & Partial<Cat17DisasterRecallLookupResult>;

      if (disJson.calculatorRuns) {
        onRunStatusChange?.(disJson.calculatorRuns);
      }

      if (!disRes.ok || !disJson.ok || !disJson.stateCode) {
        const msg =
          disJson.error ?? "Could not query disaster, recall, or UI feeds.";
        if (
          disRes.status === 403 ||
          disJson.code === "CALCULATOR_LIMIT_REACHED"
        ) {
          openUnlockModal({
            headline: "Calculator run limit reached",
            subline: msg,
          });
        }
        setErrorMsg(msg);
        return;
      }

      const nextDisaster = disJson as Cat17DisasterRecallLookupResult;
      setDisaster(nextDisaster);
      const nextBls = disJson.blsSnapshot?.stateRule
        ? disJson.blsSnapshot
        : bls;
      if (disJson.blsSnapshot?.stateRule) {
        setBls(disJson.blsSnapshot);
      }
      onResultChange?.(nextDisaster, nextBls, county.trim());
    } catch {
      setErrorMsg("Network error querying disaster, recall, and UI feeds.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-[#d6c5af] bg-[#ffffff] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
            Live OpenFEMA v2 ($44,800/$46,400 IHP) · CPSC Recalls · BLS Unemployment · NAUPA
          </p>
          <h2 className="mt-1 text-lg font-semibold text-[#1f140e] sm:text-xl">
            Disaster Declarations, Recalls, State OEM &amp; UI Snapshot
          </h2>
        </div>
        <Link
          href="/grants/categories/other-government-community"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#5c371d] hover:underline"
        >
          <span>Full Disaster &amp; 211 Directory</span>
          <ArrowRightIcon size={12} />
        </Link>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div>
          <label
            htmlFor="calc-dis-state"
            className="block text-xs font-semibold text-[#3f2d22]"
          >
            State / DC
          </label>
          <select
            id="calc-dis-state"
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
            htmlFor="calc-dis-county"
            className="block text-xs font-semibold text-[#3f2d22]"
          >
            County / Parish (optional FEMA filter)
          </label>
          <input
            id="calc-dis-county"
            type="text"
            value={county}
            onChange={(e) => setCounty(e.target.value)}
            placeholder="e.g., Miami-Dade, Harris"
            className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
          />
        </div>

        <div>
          <label
            htmlFor="calc-dis-recall"
            className="block text-xs font-semibold text-[#3f2d22]"
          >
            CPSC Recall Product Check
          </label>
          <input
            id="calc-dis-recall"
            type="text"
            value={recallProduct}
            onChange={(e) => setRecallProduct(e.target.value)}
            placeholder="e.g., smoke, heater, crib"
            className="mt-1 h-10 w-full rounded-xl border border-[#d6c5af] bg-[#faf6f0] px-2.5 text-sm text-[#1f140e]"
          />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={loading}
            className="h-10 w-full rounded-xl bg-[#b3743c] px-4 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#9c612e] disabled:opacity-60 sm:text-sm"
          >
            {loading ? "Querying Live Feeds…" : "Run Disaster, UI & Recall Check"}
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

      <div className="mt-5 grid grid-cols-1 gap-3 lg:grid-cols-3">
        <div className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
            State Unemployment Snapshot ({bls.stateRule.state})
          </p>
          <p className="mt-1 font-mono text-xl font-bold text-[#1f140e]">
            {bls.stateRatePct.toFixed(1)}% ({bls.statePeriod})
          </p>
          <p className="mt-1 text-xs text-[#594436]">
            National: {bls.nationalRatePct.toFixed(1)}% · Max Weekly UI:{" "}
            {formatUsd(bls.stateRule.maxWeeklyUsd)} ({bls.stateRule.maxWeeks} wks)
          </p>
          {isSafeHttpUrl(bls.stateRule.portalUrl) && (
            <a
              href={bls.stateRule.portalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#5c371d] hover:underline"
            >
              <span>State UI Portal</span>
              <ExternalLinkIcon size={10} />
            </a>
          )}
        </div>

        {disaster.statePortal && (
          <>
            <div className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
                State Emergency Mgmt (OEM)
              </p>
              <p className="mt-1 text-sm font-semibold text-[#1f140e]">
                {disaster.statePortal.oemName}
              </p>
              <p className="mt-1 text-xs text-[#594436]">
                {disaster.statePortal.oemCity}, {disaster.statePortal.state} ·{" "}
                {disaster.statePortal.oemPhone}
              </p>
              {isSafeHttpUrl(disaster.statePortal.oemUrl) && (
                <a
                  href={disaster.statePortal.oemUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#5c371d] hover:underline"
                >
                  <span>State OEM Portal</span>
                  <ExternalLinkIcon size={10} />
                </a>
              )}
            </div>

            <div className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
                Free State Unclaimed Money (NAUPA)
              </p>
              <p className="mt-1 text-sm font-semibold text-[#1f140e]">
                {disaster.statePortal.stateName} Treasury Search
              </p>
              <p className="mt-1 text-xs text-[#594436]">
                {disaster.statePortal.specialInitiativeNote ??
                  "Claim forgotten bank/utility deposits directly at $0 cost."}
              </p>
              {isSafeHttpUrl(disaster.statePortal.unclaimedUrl) && (
                <a
                  href={disaster.statePortal.unclaimedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#5c371d] hover:underline"
                >
                  <span>Search Unclaimed Money</span>
                  <ExternalLinkIcon size={10} />
                </a>
              )}
            </div>
          </>
        )}
      </div>

      {(disaster.femaDeclarations.length > 0 || disaster.cpscRecalls.length > 0) && (
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-[#e4d8c8] bg-[#fdfaf5] p-4">
            <p className="text-xs font-semibold text-[#1f140e]">
              Live OpenFEMA Declarations ({disaster.stateCode})
            </p>
            <ul className="mt-2 space-y-2">
              {disaster.femaDeclarations.map((d) => (
                <li
                  key={`${d.disasterNumber}-${d.declarationCode}`}
                  className="rounded-lg border border-[#e4d8c8] bg-[#ffffff] p-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="font-semibold text-[#1f140e]">
                      {d.declarationCode} · {d.incidentType}
                    </span>
                    <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-900">
                      {d.iaDeclared
                        ? `IA Declared (${formatUsd(d.ihpCapUsd)} IHP Cap)`
                        : "Public Assistance Only"}
                    </span>
                  </div>
                  <p className="mt-1 text-[#594436]">
                    {d.title} ({d.designatedArea}) · {d.declarationDate}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-[#e4d8c8] bg-[#fdfaf5] p-4">
            <p className="text-xs font-semibold text-[#1f140e]">
              Live CPSC SaferProducts Recalls
            </p>
            <ul className="mt-2 space-y-2">
              {disaster.cpscRecalls.map((r) => (
                <li
                  key={`${r.recallNumber}-${r.recallDate}`}
                  className="rounded-lg border border-[#e4d8c8] bg-[#ffffff] p-2.5 text-xs"
                >
                  <p className="font-semibold text-[#1f140e]">
                    Recall #{r.recallNumber || "CPSC"} · {r.recallDate}
                  </p>
                  <p className="mt-1 text-[#594436]">{r.title}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
