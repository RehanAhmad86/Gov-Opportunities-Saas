"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { useAccessGate } from "@/components/auth/AccessGateContext";
import {
  EducationPellScorecardPanel,
  EnergyEvLookupPanel,
  DisasterRecallUiPanel,
  type EnergyEvLookupResult,
} from "@/components/calculators/EducationEnergyDisasterPanels";
import {
  EitcCalculatorPanel,
  FplCalculatorPanel,
} from "@/components/calculators/FplAndEitcPanels";
import {
  DisabilityVeteransPanel,
  SeniorBenefitsPanel,
} from "@/components/calculators/SeniorAndDisabilityPanels";
import {
  AlertCircleIcon,
  CalculatorIcon,
  CarPlugIcon,
  GraduationCapIcon,
  LifeBuoyIcon,
  MedalStarIcon,
  SeniorClockIcon,
  WalletIcon,
} from "@/components/ui/Icons";
import type { CalculatorRunStatusDTO } from "@/lib/auth/calculator-gate";
import type {
  EitcCalculationResult,
  PellCalculationResult,
} from "@/services/calculators/calculators.service";
import type { BlsStateUiSnapshot } from "@/services/cat12/employment-query.service";
import type { Cat15QuickCheckResult } from "@/services/cat15/senior-query.service";
import type { Cat16ScreenerResult } from "@/services/cat16/disability-veterans-query.service";
import type { Cat17DisasterRecallLookupResult } from "@/services/cat17/community-query.service";
import type { FplCalculationResponse } from "@/types/cat01-discovery";

export type CalculatorToolId =
  | "fpl"
  | "eitc"
  | "senior"
  | "disability"
  | "education"
  | "energy"
  | "disaster";

interface CalculatorsWorkspaceProps {
  initialTool: CalculatorToolId;
  initialFpl: FplCalculationResponse;
  initialEitc: EitcCalculationResult;
  initialSenior: Cat15QuickCheckResult;
  initialDisability: Cat16ScreenerResult;
  initialPell: PellCalculationResult;
  initialDisaster: Cat17DisasterRecallLookupResult;
  initialBls: BlsStateUiSnapshot;
  initialCalcRunStatus: CalculatorRunStatusDTO;
}

const TOOL_TABS: Array<{
  id: CalculatorToolId;
  label: string;
  sublabel: string;
  icon: typeof CalculatorIcon;
}> = [
  {
    id: "fpl",
    label: "2026 FPL & Safety Net",
    sublabel: "SNAP · Medicaid · WIC · Lifeline",
    icon: CalculatorIcon,
  },
  {
    id: "eitc",
    label: "2026 IRS EITC Credit",
    sublabel: "Rev. Proc. 2025-32 ($8,231 max)",
    icon: WalletIcon,
  },
  {
    id: "senior",
    label: "Senior, IRMAA & $6k Tax",
    sublabel: "COLA · Part B · OBBBA Sch. 1-A",
    icon: SeniorClockIcon,
  },
  {
    id: "disability",
    label: "Disability & GI Bill",
    sublabel: "ABLE <46 · SGA · VA GIDS",
    icon: MedalStarIcon,
  },
  {
    id: "education",
    label: "2026–27 Pell & Colleges",
    sublabel: "$7,395 Max · Net Price API",
    icon: GraduationCapIcon,
  },
  {
    id: "energy",
    label: "ZIP Utility & EV Rebates",
    sublabel: "NREL Rates · Chargers · 25C/30D",
    icon: CarPlugIcon,
  },
  {
    id: "disaster",
    label: "Disaster, Recalls & UI",
    sublabel: "OpenFEMA · CPSC · BLS · NAUPA",
    icon: LifeBuoyIcon,
  },
];

export default function CalculatorsWorkspace({
  initialTool,
  initialFpl,
  initialEitc,
  initialSenior,
  initialDisability,
  initialPell,
  initialDisaster,
  initialBls,
  initialCalcRunStatus,
}: CalculatorsWorkspaceProps) {
  const router = useRouter();
  const { openUnlockModal } = useAccessGate();
  const [activeTool, setActiveTool] = useState<CalculatorToolId>(initialTool);
  const [calcRunStatus, setCalcRunStatus] =
    useState<CalculatorRunStatusDTO>(initialCalcRunStatus);
  const [liveFpl, setLiveFpl] = useState<FplCalculationResponse>(initialFpl);
  const [liveFplState, setLiveFplState] = useState<string>("CA");
  const [liveEitc, setLiveEitc] = useState<EitcCalculationResult>(initialEitc);
  const [liveSenior, setLiveSenior] = useState<Cat15QuickCheckResult>(initialSenior);
  const [liveDisability, setLiveDisability] =
    useState<Cat16ScreenerResult>(initialDisability);
  const [livePell, setLivePell] = useState<PellCalculationResult>(initialPell);
  const [liveEnergy, setLiveEnergy] = useState<EnergyEvLookupResult | null>(null);
  const [liveDisaster, setLiveDisaster] =
    useState<Cat17DisasterRecallLookupResult>(initialDisaster);
  const [liveBls, setLiveBls] = useState<BlsStateUiSnapshot>(initialBls);
  const [liveDisasterCounty, setLiveDisasterCounty] = useState<string>("");
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const saveCurrentBenchmarkSnapshot = async () => {
    setSaveState("saving");
    setSaveMessage(null);
    let payload: Record<string, unknown>;

    switch (activeTool) {
      case "fpl": {
        const regionState =
          liveFplState ||
          (liveFpl.region === "ak"
            ? "AK"
            : liveFpl.region === "hi"
              ? "HI"
              : "");
        const pct = liveFpl.percentOfFpl ?? 100;
        payload = {
          toolId: "fpl",
          ruleYear: liveFpl.year,
          stateCode: regionState,
          label: `${liveFpl.year} FPL (${regionState || liveFpl.regionLabel}, Size ${liveFpl.householdSize})`,
          headlineVerdict:
            liveFpl.percentOfFpl !== null
              ? `${liveFpl.percentOfFpl}% FPL`
              : `$${liveFpl.fpl100AnnualUsd.toLocaleString("en-US")} (100% FPL)`,
          estimatedValueUsd: liveFpl.fpl100AnnualUsd,
          inputsSnapshot: {
            state: regionState,
            householdSize: liveFpl.householdSize,
            annualIncomeUsd: liveFpl.reportedAnnualIncomeUsd ?? 0,
          },
          resultSummary: {
            fplPercentage: pct,
            fplThreshold100Usd: liveFpl.fpl100AnnualUsd,
            eligibleProgramCount: liveFpl.benchmarks.filter(
              (p) => p.eligibleAtReportedIncome === true
            ).length,
          },
        };
        break;
      }
      case "eitc":
        payload = {
          toolId: "eitc",
          ruleYear: 2026,
          stateCode: "",
          label: `2026 IRS EITC (${liveEitc.qualifyingChildren} children)`,
          headlineVerdict: liveEitc.phaseStatus,
          estimatedValueUsd: liveEitc.estimatedEitcUsd,
          inputsSnapshot: {
            filingStatus: liveEitc.filingStatus,
            qualifyingChildren: liveEitc.qualifyingChildren,
            earnedIncomeUsd: liveEitc.earnedIncomeUsd,
            agiUsd: liveEitc.agiUsd,
            investmentIncomeUsd: liveEitc.investmentIncomeUsd,
          },
          resultSummary: {
            estimatedEitcUsd: liveEitc.estimatedEitcUsd,
            phaseStatus: liveEitc.phaseStatus,
          },
        };
        break;
      case "senior": {
        const mspTier = liveSenior.mspQmb100Eligible
          ? "Within QMB Threshold (<=100% FPL)"
          : liveSenior.mspSlmb120Eligible
            ? "Within SLMB Threshold (<=120% FPL)"
            : liveSenior.mspQi135Eligible
              ? "Within QI Threshold (<=135% FPL)"
              : "Above MSP Income Guideline";
        payload = {
          toolId: "senior",
          ruleYear: liveSenior.taxYear,
          stateCode: liveSenior.stateCode,
          label: `Senior Benefits & IRMAA (${liveSenior.stateCode})`,
          headlineVerdict: mspTier,
          estimatedValueUsd: liveSenior.estimatedSeniorDeductionUsd,
          inputsSnapshot: {
            state: liveSenior.stateCode,
            age: liveSenior.age,
            householdSize: liveSenior.householdSize,
            annualMagiUsd: liveSenior.annualMagiUsd,
            filingStatus: liveSenior.filingStatus,
          },
          resultSummary: {
            partBPremiumMonthlyUsd: liveSenior.medicarePartBMonthlyUsd,
            obbbaDeductionUsd: liveSenior.estimatedSeniorDeductionUsd,
            mspTier,
          },
        };
        break;
      }
      case "disability":
        payload = {
          toolId: "disability",
          ruleYear: 2026,
          stateCode: liveDisability.stateCode,
          label: `Disability SGA & ABLE (${liveDisability.stateCode})`,
          headlineVerdict: liveDisability.belowApplicable2026Sga
            ? "Under 2026 SGA Cap"
            : "Above 2026 SGA Cap",
          estimatedValueUsd: liveDisability.applicable2026SgaLimitUsd,
          inputsSnapshot: {
            state: liveDisability.stateCode,
            track: liveDisability.track,
            vaRatingPct: liveDisability.vaRatingPct,
            disabilityOnsetAge: liveDisability.disabilityOnsetAge,
            monthlyEarningsUsd: liveDisability.monthlyEarningsUsd,
            isBlind: liveDisability.isBlind,
          },
          resultSummary: {
            ableEligible: liveDisability.ableEligibleUnder46,
            underSgaCap: liveDisability.belowApplicable2026Sga,
            sgaLimitUsd: liveDisability.applicable2026SgaLimitUsd,
          },
        };
        break;
      case "education": {
        const fplPercent = Math.round(
          (livePell.familyAgiUsd / Math.max(1, livePell.fpl100AnnualUsd)) * 100
        );
        payload = {
          toolId: "education",
          ruleYear: 2026,
          stateCode: livePell.stateCode,
          label: `2026-27 Pell Estimator (${livePell.stateCode})`,
          headlineVerdict: livePell.likelyTier,
          estimatedValueUsd: livePell.adjustedMaxAwardUsd,
          inputsSnapshot: {
            state: livePell.stateCode,
            householdSize: livePell.householdSize,
            familyAgiUsd: livePell.familyAgiUsd,
            isSingleParent: livePell.isSingleParent,
            enrollmentIntensity: livePell.enrollmentIntensity,
          },
          resultSummary: {
            estimatedPellUsd: livePell.adjustedMaxAwardUsd,
            fplPercent,
            tierLabel: livePell.likelyTier,
          },
        };
        break;
      }
      case "energy": {
        const rateCents =
          liveEnergy?.utility.residentialRatePerKwh !== null &&
          liveEnergy?.utility.residentialRatePerKwh !== undefined
            ? Math.round(liveEnergy.utility.residentialRatePerKwh * 1000) / 10
            : null;
        payload = {
          toolId: "energy",
          ruleYear: 2026,
          stateCode: liveEnergy?.location.state ?? "",
          label: (liveEnergy
            ? `ZIP ${liveEnergy.location.zip} (${liveEnergy.location.city}, ${liveEnergy.location.state})`
            : "ZIP Utility & EV Lookup"
          ).slice(0, 100),
          headlineVerdict: (liveEnergy
            ? `${liveEnergy.utility.utilityName ?? "Utility Info"} · ${liveEnergy.nearestStations.length} EV stations`
            : "NREL Rate Benchmark Saved"
          ).slice(0, 200),
          estimatedValueUsd: null,
          inputsSnapshot: {
            zip: liveEnergy?.location.zip ?? "",
            state: liveEnergy?.location.state ?? "",
          },
          resultSummary: {
            utilityName: (liveEnergy?.utility.utilityName ?? "NREL Lookup").slice(
              0,
              160
            ),
            residentialRateCents: rateCents,
            evStationCount: liveEnergy?.nearestStations.length ?? 0,
          },
        };
        break;
      }
      case "disaster":
        payload = {
          toolId: "disaster",
          ruleYear: 2026,
          stateCode: liveDisaster.stateCode,
          label: `Disaster & UI Snapshot (${liveDisaster.stateCode})`,
          headlineVerdict: `${liveDisaster.femaDeclarations.length} declarations · Max $${liveBls.stateRule.maxWeeklyUsd}/wk UI`,
          estimatedValueUsd: liveBls.stateRule.maxWeeklyUsd,
          inputsSnapshot: {
            state: liveDisaster.stateCode,
            county: liveDisasterCounty,
          },
          resultSummary: {
            activeIaCount: liveDisaster.femaDeclarations.length,
            cpscRecallsCount: liveDisaster.cpscRecalls.length,
          },
        };
        break;
    }

    try {
      const res = await fetch("/api/workspace/calculations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        router.push("/login?next=/grants/calculators");
        return;
      }
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setSaveState("error");
        setSaveMessage(json.error || "Unable to save check.");
        return;
      }
      window.dispatchEvent(new Event("fga-auth-changed"));
      setSaveState("saved");
      setSaveMessage("Saved to your Calculators & Stacking Workspace.");
    } catch {
      setSaveState("error");
      setSaveMessage("Network error saving calculation.");
    }
  };

  const selectTool = useCallback((tool: CalculatorToolId) => {
    setActiveTool(tool);
    setSaveState("idle");
    setSaveMessage(null);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (tool === "fpl") url.searchParams.delete("tool");
      else url.searchParams.set("tool", tool);
      window.history.replaceState(null, "", `${url.pathname}${url.search}`);
    }
  }, []);

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 px-4 py-7 sm:px-6 lg:px-8">
      {/* Estimates Only + Tier Run Quota Notice */}
      {/* <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 sm:flex-row sm:items-center sm:text-sm">
        <div className="flex items-start gap-2.5">
          <AlertCircleIcon size={16} className="mt-0.5 shrink-0 text-amber-800" />
          <span>
            <strong>Non-Government, Informational Reference Only:</strong> Estimates apply published
            2026–2027 statutory schedules (HHS ASPE, IRS Rev. Proc. 2025-32, SSA, CMS, Dept. of
            Education <code className="font-mono">GEN-26-01</code>, FEMA, NREL) to your inputs.
            Results are not tax, legal, financial, or benefits advice and do not recommend what to
            claim or combine. Always confirm eligibility directly on the official{" "}
            <code className="font-mono">.gov</code> portal.
          </span>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${
              calcRunStatus.exhausted
                ? "border-red-300 bg-red-100 text-red-900"
                : "border-[#d6c5af] bg-[#ffffff] text-[#3f2d22]"
            }`}
          >
            {calcRunStatus.isUnlimited
              ? "Premium · Unlimited Runs"
              : calcRunStatus.tier === "guest"
                ? `Guest Trial · ${calcRunStatus.remaining}/${calcRunStatus.limit} run left`
                : calcRunStatus.tier === "free"
                  ? `Free Plan · ${calcRunStatus.remaining}/${calcRunStatus.limit} runs left`
                  : `${calcRunStatus.tier === "basic" ? "Basic" : "Professional"} · ${calcRunStatus.remaining}/${calcRunStatus.limit} runs left this month`}
          </span>
          {calcRunStatus.exhausted && (
            <button
              type="button"
              onClick={() =>
                openUnlockModal({
                  headline: "Unlock more calculator runs",
                  subline:
                    calcRunStatus.tier === "guest"
                      ? "Sign up free for 3 runs, or choose Basic (25/mo), Professional (150/mo), or Premium (Unlimited)."
                      : "Upgrade your plan for 25–unlimited monthly calculator runs.",
                })
              }
              className="rounded-full bg-[#231710] px-3.5 py-1 text-xs font-semibold text-[#fbf7f2] hover:bg-[#3c291d]"
            >
              {calcRunStatus.tier === "guest" ? "Sign Up Free" : "Upgrade Plan"}
            </button>
          )}
        </div>
      </div> */}

      {/* Tool Selector Strip (Scrollable on Mobile, Clean Multi-Col Grid on Desktop) */}
      <div
        role="tablist"
        aria-label="Choose an eligibility calculator"
        className="no-scrollbar flex gap-2 overflow-x-auto pb-1 lg:grid lg:grid-cols-7 lg:overflow-visible lg:pb-0"
      >
        {TOOL_TABS.map((tab) => {
          const IconComp = tab.icon;
          const active = activeTool === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => selectTool(tab.id)}
              className={`flex min-w-[180px] shrink-0 flex-col items-start rounded-2xl border p-3.5 text-left transition-all duration-150 lg:min-w-0 ${
                active
                  ? "border-[#231710] bg-[#231710] text-[#fbf7f2] shadow-sm"
                  : "border-[#e4d8c8] bg-[#ffffff] text-[#1f140e] hover:border-[#b3743c] hover:bg-[#faf6f0]"
              }`}
            >
              <span
                className={`grid h-7 w-7 place-items-center rounded-lg ${
                  active ? "bg-[#b3743c] text-[#ffffff]" : "bg-[#f3ece2] text-[#5c371d]"
                }`}
              >
                <IconComp size={15} />
              </span>
              <span className="mt-2 text-xs font-semibold leading-snug">
                {tab.label}
              </span>
              <span
                className={`mt-0.5 text-[10.5px] leading-snug ${
                  active ? "text-[#decbb7]" : "text-[#594436]"
                }`}
              >
                {tab.sublabel}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Calculator Workspace */}
      <div>
        {activeTool === "fpl" && (
          <FplCalculatorPanel
            initialResult={liveFpl}
            initialState={liveFplState}
            onRunStatusChange={setCalcRunStatus}
            onResultChange={(next, stateCode) => {
              setLiveFpl(next);
              setLiveFplState(stateCode);
              setSaveState("idle");
              setSaveMessage(null);
            }}
          />
        )}
        {activeTool === "eitc" && (
          <EitcCalculatorPanel
            initialResult={liveEitc}
            onRunStatusChange={setCalcRunStatus}
            onResultChange={(next) => {
              setLiveEitc(next);
              setSaveState("idle");
              setSaveMessage(null);
            }}
          />
        )}
        {activeTool === "senior" && (
          <SeniorBenefitsPanel
            initialResult={liveSenior}
            onRunStatusChange={setCalcRunStatus}
            onResultChange={(next) => {
              setLiveSenior(next);
              setSaveState("idle");
              setSaveMessage(null);
            }}
          />
        )}
        {activeTool === "disability" && (
          <DisabilityVeteransPanel
            initialResult={liveDisability}
            onRunStatusChange={setCalcRunStatus}
            onResultChange={(next) => {
              setLiveDisability(next);
              setSaveState("idle");
              setSaveMessage(null);
            }}
          />
        )}
        {activeTool === "education" && (
          <EducationPellScorecardPanel
            initialPell={livePell}
            onRunStatusChange={setCalcRunStatus}
            onPellChange={(next) => {
              setLivePell(next);
              setSaveState("idle");
              setSaveMessage(null);
            }}
          />
        )}
        {activeTool === "energy" && (
          <EnergyEvLookupPanel
            initialData={liveEnergy}
            onRunStatusChange={setCalcRunStatus}
            onLookupChange={(next) => {
              setLiveEnergy(next);
              setSaveState("idle");
              setSaveMessage(null);
            }}
          />
        )}
        {activeTool === "disaster" && (
          <DisasterRecallUiPanel
            initialDisaster={liveDisaster}
            initialBls={liveBls}
            onRunStatusChange={setCalcRunStatus}
            onResultChange={(nextDisaster, nextBls, county) => {
              setLiveDisaster(nextDisaster);
              setLiveBls(nextBls);
              setLiveDisasterCounty(county);
              setSaveState("idle");
              setSaveMessage(null);
            }}
          />
        )}
      </div>

      {/* Save Check & Benefit Stacking Action Bar */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#d6c5af] bg-[#ffffff] p-4 sm:flex-row sm:items-center">
        <div className="text-xs text-[#594436]">
          <strong className="text-[#1f140e]">Track Rules &amp; Threshold Snapshots:</strong>{" "}
          Save a snapshot to track threshold rules and review published statutory
          interaction notes in your workspace.
          {saveMessage ? (
            <span
              className={`ml-2 font-semibold ${
                saveState === "error" ? "text-red-700" : "text-emerald-700"
              }`}
            >
              {saveMessage}
            </span>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={saveState === "saving"}
            onClick={() => void saveCurrentBenchmarkSnapshot()}
            className="rounded-full bg-[#b3743c] px-4 py-2 text-xs font-semibold text-[#ffffff] hover:bg-[#9c612e] disabled:opacity-60"
          >
            {saveState === "saving" ? "Saving..." : "Save Check to Workspace"}
          </button>
          <Link
            href="/dashboard/calculators"
            className="rounded-full border border-[#cbb8a0] px-4 py-2 text-xs font-semibold text-[#3f2d22] hover:bg-[#faf6f0]"
          >
            Saved Checks &amp; Rules →
          </Link>
        </div>
      </div>
    </section>
  );
}
