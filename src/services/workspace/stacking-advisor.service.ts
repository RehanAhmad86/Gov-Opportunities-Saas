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
      severity: "info",
      title: `${loanCountInPipeline} repayable loan program(s) tracked in your pipeline`,
      detail:
        "Informational notice: programs marked as Loans require repayment with interest and follow lender terms rather than non-repayable grant rules.",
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
            title: `Saved input sits near 135%–138% FPL statutory thresholds (${fplPct}% FPL)`,
            detail:
              "Rule-based threshold reference: federal benchmarks for ACA Medicaid expansion (138% FPL) and FCC Lifeline (135% FPL) lie in this range. Confirm countable income rules directly with the administering state agency.",
          });
        }
      }

      if (calc.toolId === "senior") {
        const magi = Number(calc.inputsSnapshot.annualMagiUsd ?? 0);
        if (magi > 70000 && magi < 115000) {
          warnings.push({
            id: `senior-magi-${calc.id}`,
            severity: "info",
            title: "Saved input near OBBBA Senior Deduction & Medicare IRMAA thresholds",
            detail:
              "Rule-based statutory reference: Schedule 1-A ($6,000 bonus) begins phasing out above $75,000 single ($150,000 MFJ), and 2026 Medicare Part B IRMAA brackets begin above $109,000 single ($218,000 MFJ). Confirm tax and Medicare determinations with the IRS or SSA.",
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
            title: `Entered earnings exceed 2026 SGA statutory benchmark ($${sgaLimit}/mo)`,
            detail:
              "Rule-based threshold reference: entered monthly earnings sit above the 2026 non-blind/blind SGA limit. Official SSA work-incentive determinations (such as Trial Work Period or IRWE) are made solely by the Social Security Administration.",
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
