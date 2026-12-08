"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import {
  EducationPellScorecardPanel,
  EnergyEvLookupPanel,
  DisasterRecallUiPanel,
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
}: CalculatorsWorkspaceProps) {
  const router = useRouter();
  const [activeTool, setActiveTool] = useState<CalculatorToolId>(initialTool);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const saveCurrentBenchmarkSnapshot = async () => {
    setSaveState("saving");
    setSaveMessage(null);
    let payload: Record<string, unknown>;

    switch (activeTool) {
      case "fpl": {
        const regionState =
          initialFpl.region === "ak"
            ? "AK"
            : initialFpl.region === "hi"
              ? "HI"
              : "";
        const pct = initialFpl.percentOfFpl ?? 100;
        payload = {
          toolId: "fpl",
          ruleYear: initialFpl.year,
          stateCode: regionState,
          label: `${initialFpl.year} FPL (${initialFpl.regionLabel}, Size ${initialFpl.householdSize})`,
          headlineVerdict:
            initialFpl.percentOfFpl !== null
              ? `${initialFpl.percentOfFpl}% FPL`
              : `$${initialFpl.fpl100AnnualUsd.toLocaleString("en-US")} (100% FPL)`,
          estimatedValueUsd: initialFpl.fpl100AnnualUsd,
          inputsSnapshot: {
            state: regionState,
            householdSize: initialFpl.householdSize,
            annualIncomeUsd: initialFpl.reportedAnnualIncomeUsd ?? 0,
          },
          resultSummary: {
            fplPercentage: pct,
            fplThreshold100Usd: initialFpl.fpl100AnnualUsd,
            eligibleProgramCount: initialFpl.benchmarks.filter(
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
          label: `2026 IRS EITC (${initialEitc.qualifyingChildren} children)`,
          headlineVerdict: initialEitc.phaseStatus,
          estimatedValueUsd: initialEitc.estimatedEitcUsd,
          inputsSnapshot: {
            filingStatus: initialEitc.filingStatus,
            qualifyingChildren: initialEitc.qualifyingChildren,
            earnedIncomeUsd: initialEitc.earnedIncomeUsd,
            agiUsd: initialEitc.agiUsd,
            investmentIncomeUsd: initialEitc.investmentIncomeUsd,
          },
          resultSummary: {
            estimatedEitcUsd: initialEitc.estimatedEitcUsd,
            phaseStatus: initialEitc.phaseStatus,
          },
        };
        break;
      case "senior": {
        const mspTier = initialSenior.mspQmb100Eligible
          ? "QMB Eligible (<=100% FPL)"
          : initialSenior.mspSlmb120Eligible
            ? "SLMB Eligible (<=120% FPL)"
            : initialSenior.mspQi135Eligible
              ? "QI Eligible (<=135% FPL)"
              : "Above MSP Income Guideline";
        payload = {
          toolId: "senior",
          ruleYear: initialSenior.taxYear,
          stateCode: initialSenior.stateCode,
          label: `Senior Benefits & IRMAA (${initialSenior.stateCode})`,
          headlineVerdict: mspTier,
          estimatedValueUsd: initialSenior.estimatedSeniorDeductionUsd,
          inputsSnapshot: {
            state: initialSenior.stateCode,
            age: initialSenior.age,
            householdSize: initialSenior.householdSize,
            annualMagiUsd: initialSenior.annualMagiUsd,
            filingStatus: initialSenior.filingStatus,
          },
          resultSummary: {
            partBPremiumMonthlyUsd: initialSenior.medicarePartBMonthlyUsd,
            obbbaDeductionUsd: initialSenior.estimatedSeniorDeductionUsd,
            mspTier,
          },
        };
        break;
      }
      case "disability":
        payload = {
          toolId: "disability",
          ruleYear: 2026,
          stateCode: initialDisability.stateCode,
          label: `Disability SGA & ABLE (${initialDisability.stateCode})`,
          headlineVerdict: initialDisability.belowApplicable2026Sga
            ? "Under 2026 SGA Cap"
            : "Above 2026 SGA Cap",
          estimatedValueUsd: initialDisability.applicable2026SgaLimitUsd,
          inputsSnapshot: {
            state: initialDisability.stateCode,
            track: initialDisability.track,
            vaRatingPct: initialDisability.vaRatingPct,
            disabilityOnsetAge: initialDisability.disabilityOnsetAge,
            monthlyEarningsUsd: initialDisability.monthlyEarningsUsd,
            isBlind: initialDisability.isBlind,
          },
          resultSummary: {
            ableEligible: initialDisability.ableEligibleUnder46,
            underSgaCap: initialDisability.belowApplicable2026Sga,
            sgaLimitUsd: initialDisability.applicable2026SgaLimitUsd,
          },
        };
        break;
      case "education": {
        const fplPercent = Math.round(
          (initialPell.familyAgiUsd / Math.max(1, initialPell.fpl100AnnualUsd)) *
            100
        );
        payload = {
          toolId: "education",
          ruleYear: 2026,
          stateCode: initialPell.stateCode,
          label: `2026-27 Pell Estimator (${initialPell.stateCode})`,
          headlineVerdict: initialPell.likelyTier,
          estimatedValueUsd: initialPell.adjustedMaxAwardUsd,
          inputsSnapshot: {
            state: initialPell.stateCode,
            householdSize: initialPell.householdSize,
            familyAgiUsd: initialPell.familyAgiUsd,
            isSingleParent: initialPell.isSingleParent,
            enrollmentIntensity: initialPell.enrollmentIntensity,
          },
          resultSummary: {
            estimatedPellUsd: initialPell.adjustedMaxAwardUsd,
            fplPercent,
            tierLabel: initialPell.likelyTier,
          },
        };
        break;
      }
      case "energy":
        payload = {
          toolId: "energy",
          ruleYear: 2026,
          stateCode: "",
          label: "ZIP Utility & EV Lookup",
          headlineVerdict: "NREL Rate Benchmark Saved",
          estimatedValueUsd: null,
          inputsSnapshot: { zip: "", state: "" },
          resultSummary: {
            utilityName: "NREL Lookup",
            residentialRateCents: null,
            evStationCount: 0,
          },
        };
        break;
      case "disaster":
        payload = {
          toolId: "disaster",
          ruleYear: 2026,
          stateCode: initialDisaster.stateCode,
          label: `Disaster & UI Snapshot (${initialDisaster.stateCode})`,
          headlineVerdict: `${initialDisaster.femaDeclarations.length} declarations · Max $${initialBls.stateRule.maxWeeklyUsd}/wk UI`,
          estimatedValueUsd: initialBls.stateRule.maxWeeklyUsd,
          inputsSnapshot: {
            state: initialDisaster.stateCode,
            county: "",
          },
          resultSummary: {
            activeIaCount: initialDisaster.femaDeclarations.length,
            cpscRecallsCount: initialDisaster.cpscRecalls.length,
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
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (tool === "fpl") url.searchParams.delete("tool");
      else url.searchParams.set("tool", tool);
      window.history.replaceState(null, "", `${url.pathname}${url.search}`);
    }
  }, []);

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 px-4 py-7 sm:px-6 lg:px-8">
      {/* Estimates Only Boundary Notice */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 sm:text-sm">
        <AlertCircleIcon size={16} className="mt-0.5 shrink-0 text-amber-800" />
        <span>
          <strong>Official Estimates Only:</strong> Thresholds reflect verified 2026–2027
          federal guidelines (HHS ASPE, IRS Rev. Proc. 2025-32, SSA, CMS, Dept. of
          Education <code className="font-mono">GEN-26-01</code>, FEMA, NREL). Always confirm
          final eligibility on the official <code className="font-mono">.gov</code> portal.
        </span>
      </div>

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
        {activeTool === "fpl" && <FplCalculatorPanel initialResult={initialFpl} />}
        {activeTool === "eitc" && <EitcCalculatorPanel initialResult={initialEitc} />}
        {activeTool === "senior" && (
          <SeniorBenefitsPanel initialResult={initialSenior} />
        )}
        {activeTool === "disability" && (
          <DisabilityVeteransPanel initialResult={initialDisability} />
        )}
        {activeTool === "education" && (
          <EducationPellScorecardPanel initialPell={initialPell} />
        )}
        {activeTool === "energy" && <EnergyEvLookupPanel />}
        {activeTool === "disaster" && (
          <DisasterRecallUiPanel
            initialDisaster={initialDisaster}
            initialBls={initialBls}
          />
        )}
      </div>

      {/* Save Check & Benefit Stacking Action Bar */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#d6c5af] bg-[#ffffff] p-4 sm:flex-row sm:items-center">
        <div className="text-xs text-[#594436]">
          <strong className="text-[#1f140e]">Track Eligibility &amp; Cliff Effects:</strong>{" "}
          Save a snapshot of this tool to unlock the Benefit Stacking Guide and annual
          threshold checks.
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
            Saved Checks &amp; Stacking →
          </Link>
        </div>
      </div>
    </section>
  );
}
