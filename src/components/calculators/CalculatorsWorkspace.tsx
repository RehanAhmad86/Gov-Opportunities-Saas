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
      case "fpl":
        payload = {
          toolId: "fpl",
          ruleYear: 2026,
          stateCode: initialFpl.input.state,
          label: `2026 FPL (${initialFpl.input.state}, Size ${initialFpl.input.householdSize})`,
          headlineVerdict: `${initialFpl.fplPercentage}% FPL`,
          estimatedValueUsd: initialFpl.fplThreshold100Usd,
          inputsSnapshot: {
            state: initialFpl.input.state,
            householdSize: initialFpl.input.householdSize,
            annualIncomeUsd: initialFpl.input.annualIncomeUsd,
          },
          resultSummary: {
            fplPercentage: initialFpl.fplPercentage,
            fplThreshold100Usd: initialFpl.fplThreshold100Usd,
            eligibleProgramCount: initialFpl.programs.filter((p) => p.eligible).length,
          },
        };
        break;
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
      case "senior":
        payload = {
          toolId: "senior",
          ruleYear: 2026,
          stateCode: initialSenior.state,
          label: `Senior Benefits & IRMAA (${initialSenior.state})`,
          headlineVerdict: initialSenior.medicareSavingsStatus,
          estimatedValueUsd: initialSenior.obbbaSeniorDeductionUsd,
          inputsSnapshot: {
            state: initialSenior.state,
            age: initialSenior.input.age,
            householdSize: initialSenior.input.householdSize,
            annualMagiUsd: initialSenior.input.annualMagiUsd,
            filingStatus: initialSenior.input.filingStatus,
          },
          resultSummary: {
            partBPremiumMonthlyUsd: initialSenior.irmaaTier.totalPartBPremiumUsd,
            obbbaDeductionUsd: initialSenior.obbbaSeniorDeductionUsd,
            mspTier: initialSenior.medicareSavingsStatus,
          },
        };
        break;
      case "disability":
        payload = {
          toolId: "disability",
          ruleYear: 2026,
          stateCode: initialDisability.state,
          label: `Disability SGA & ABLE (${initialDisability.state})`,
          headlineVerdict: initialDisability.sgaStatusLabel,
          estimatedValueUsd: initialDisability.sgaLimitUsd,
          inputsSnapshot: {
            state: initialDisability.state,
            track: initialDisability.track,
            vaRatingPct: initialDisability.input.vaRatingPct,
            disabilityOnsetAge: initialDisability.input.disabilityOnsetAge,
            monthlyEarningsUsd: initialDisability.input.monthlyEarningsUsd,
            isBlind: initialDisability.input.isBlind,
          },
          resultSummary: {
            ableEligible: initialDisability.ableEligible,
            underSgaCap: initialDisability.underSgaCap,
            sgaLimitUsd: initialDisability.sgaLimitUsd,
          },
        };
        break;
      case "education":
        payload = {
          toolId: "education",
          ruleYear: 2026,
          stateCode: initialPell.state,
          label: `2026-27 Pell Estimator (${initialPell.state})`,
          headlineVerdict: initialPell.tierLabel,
          estimatedValueUsd: initialPell.estimatedPellUsd,
          inputsSnapshot: {
            state: initialPell.state,
            householdSize: initialPell.householdSize,
            familyAgiUsd: initialPell.familyAgiUsd,
            isSingleParent: initialPell.isSingleParent,
            enrollmentIntensity: initialPell.enrollmentIntensity,
          },
          resultSummary: {
            estimatedPellUsd: initialPell.estimatedPellUsd,
            fplPercent: initialPell.fplPercent,
            tierLabel: initialPell.tierLabel,
          },
        };
        break;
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
          stateCode: initialDisaster.state,
          label: `Disaster & UI Snapshot (${initialDisaster.state})`,
          headlineVerdict: `${initialDisaster.openFemaIaDeclarations.length} IA declarations · Max $${initialBls.maxWeeklyBenefitUsd ?? 0}/wk UI`,
          estimatedValueUsd: initialBls.maxWeeklyBenefitUsd ?? null,
          inputsSnapshot: {
            state: initialDisaster.state,
            county: initialDisaster.countyQuery,
          },
          resultSummary: {
            activeIaCount: initialDisaster.openFemaIaDeclarations.length,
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
        router.push("/login?next=/calculators");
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
