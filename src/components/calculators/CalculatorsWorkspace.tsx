"use client";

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
  const [activeTool, setActiveTool] = useState<CalculatorToolId>(initialTool);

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
    </section>
  );
}
