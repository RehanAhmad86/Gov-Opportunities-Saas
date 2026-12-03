import {
  SAFE_STACK_BUNDLES,
  type CliffWarningItem,
} from "@/config/compliance/stacking-rules";
import { getUserEntitlementSummary } from "@/lib/auth/entitlements";
import type { AuthUserDTO } from "@/types/auth";
import type {
  PipelineItemDTO,
  SavedCalculationDTO,
  StackingAdvisoryReportDTO,
} from "@/types/workspace";

export function evaluateUserStackingReport(
  user: AuthUserDTO,
  savedCalculations: SavedCalculationDTO[],
  pipelineItems: PipelineItemDTO[]
): StackingAdvisoryReportDTO {
  const { entitlements } = getUserEntitlementSummary(user);
  const level = entitlements.stackingGuideLevel;

  const activeItems = pipelineItems.filter((p) => p.stage !== "archived");
  const loanCountInPipeline = activeItems.filter((p) => p.isLoanNotGrant).length;
  const activeGrantCountInPipeline = activeItems.length - loanCountInPipeline;

  if (level === "none") {
    return {
      accessLevel: "locked",
      recommendations: [],
      warnings: [],
      loanCountInPipeline,
      activeGrantCountInPipeline,
    };
  }

  const warnings: CliffWarningItem[] = [];

  if (loanCountInPipeline > 0) {
    warnings.push({
      id: "loan-vs-grant-mix",
      severity: "warning",
      title: `${loanCountInPipeline} repayable loan program(s) in your active pipeline`,
      detail:
        "Ensure you exhaust non-repayable grants, rebates, and tax credits first before committing to SBA or student loan debt.",
    });
  }

  if (level === "full" || level === "full_cross_category") {
    for (const calc of savedCalculations) {
      if (calc.toolId === "fpl") {
        const fplPct = Number(calc.resultSummary.fplPercentage ?? 0);
        if (fplPct > 125 && fplPct <= 145) {
          warnings.push({
            id: `fpl-cliff-${calc.id}`,
            severity: "warning",
            title: `Close to 138% FPL Medicaid / 135% Lifeline boundary (${fplPct}% FPL)`,
            detail:
              "Small gross income increases near 135%–138% FPL can affect ACA Medicaid expansion and Lifeline eligibility. Ask about pre-tax retirement or child-care deductions.",
          });
        }
      }

      if (calc.toolId === "senior") {
        const magi = Number(calc.inputsSnapshot.annualMagiUsd ?? 0);
        if (magi > 70000 && magi < 115000) {
          warnings.push({
            id: `senior-magi-${calc.id}`,
            severity: "info",
            title: "OBBBA $6,000 Senior Deduction & Medicare IRMAA Watch",
            detail:
              "The $6,000 Schedule 1-A senior bonus phases out above $75,000 single ($150,000 MFJ), and Medicare Part B IRMAA surcharges step up sharply at $109,000 (single) / $218,000 (MFJ) in 2026.",
          });
        }
      }

      if (calc.toolId === "disability") {
        const underSga = Boolean(calc.resultSummary.underSgaCap);
        const sgaLimit = Number(calc.resultSummary.sgaLimitUsd ?? 1690);
        if (!underSga) {
          warnings.push({
            id: `sga-cliff-${calc.id}`,
            severity: "warning",
            title: `Monthly earnings exceed 2026 SGA cap ($${sgaLimit}/mo)`,
            detail:
              "Verify SSA Trial Work Period (TWP) months remaining and Impairment-Related Work Expenses (IRWE) before losing cash SSDI.",
          });
        }
      }
    }
  }

  const recommendations =
    level === "notes" ? SAFE_STACK_BUNDLES.slice(0, 1) : SAFE_STACK_BUNDLES;

  return {
    accessLevel: level,
    recommendations,
    warnings,
    loanCountInPipeline,
    activeGrantCountInPipeline,
  };
}
