import { calculateCat01Fpl } from "@/services/cat01/support-data.service";

export type EitcFilingStatus = "single" | "hoh" | "qss" | "mfj" | "mfs";

export interface EitcCalculationResult {
  taxYear: 2026;
  filingStatus: EitcFilingStatus;
  qualifyingChildren: number;
  earnedIncomeUsd: number;
  agiUsd: number;
  investmentIncomeUsd: number;
  investmentCapUsd: number;
  maxCreditUsd: number;
  earnedIncomeThresholdUsd: number;
  phaseoutStartUsd: number;
  completedPhaseoutUsd: number;
  estimatedEitcUsd: number;
  phaseStatus:
    | "Est. Within Max Plateau"
    | "Est. Within Phase-In"
    | "Est. Within Phase-Out"
    | "Est. Outside Threshold · Income Above Cutoff"
    | "Est. Outside Threshold · Investment Income > $12,200"
    | "Est. Outside Threshold · MFS Excluded"
    | "Est. Outside Threshold · Zero Earned Income";
  explanation: string;
  allRows2026: Array<{
    children: number;
    label: string;
    maxCredit: number;
    earnedIncomePlateau: number;
    otherPhaseoutStart: number;
    otherCompletedPhaseout: number;
    mfjPhaseoutStart: number;
    mfjCompletedPhaseout: number;
  }>;
}

const EITC_2026_TABLE = [
  {
    children: 0,
    label: "No Qualifying Children (ages 25–64)",
    maxCredit: 664,
    earnedIncomePlateau: 8680,
    otherPhaseoutStart: 10860,
    otherCompletedPhaseout: 19540,
    mfjPhaseoutStart: 18140,
    mfjCompletedPhaseout: 26820,
  },
  {
    children: 1,
    label: "1 Qualifying Child",
    maxCredit: 4427,
    earnedIncomePlateau: 13020,
    otherPhaseoutStart: 23890,
    otherCompletedPhaseout: 51593,
    mfjPhaseoutStart: 31160,
    mfjCompletedPhaseout: 58863,
  },
  {
    children: 2,
    label: "2 Qualifying Children",
    maxCredit: 7316,
    earnedIncomePlateau: 18290,
    otherPhaseoutStart: 23890,
    otherCompletedPhaseout: 58629,
    mfjPhaseoutStart: 31160,
    mfjCompletedPhaseout: 65899,
  },
  {
    children: 3,
    label: "3+ Qualifying Children",
    maxCredit: 8231,
    earnedIncomePlateau: 18290,
    otherPhaseoutStart: 23890,
    otherCompletedPhaseout: 62974,
    mfjPhaseoutStart: 31160,
    mfjCompletedPhaseout: 70244,
  },
];

export function evaluate2026Eitc(params: {
  filingStatus: EitcFilingStatus;
  qualifyingChildren: number;
  earnedIncomeUsd: number;
  agiUsd?: number;
  investmentIncomeUsd: number;
}): EitcCalculationResult {
  const children = Math.min(3, Math.max(0, Math.floor(params.qualifyingChildren)));
  const earned = Math.max(0, Math.round(params.earnedIncomeUsd));
  const agi = Math.max(earned, Math.round(params.agiUsd ?? earned));
  const investment = Math.max(0, Math.round(params.investmentIncomeUsd));
  const row = EITC_2026_TABLE[children];
  const isMfj = params.filingStatus === "mfj";
  const phaseoutStart = isMfj ? row.mfjPhaseoutStart : row.otherPhaseoutStart;
  const completedPhaseout = isMfj
    ? row.mfjCompletedPhaseout
    : row.otherCompletedPhaseout;
  const investmentCapUsd = 12200;

  if (params.filingStatus === "mfs") {
    return {
      taxYear: 2026,
      filingStatus: params.filingStatus,
      qualifyingChildren: children,
      earnedIncomeUsd: earned,
      agiUsd: agi,
      investmentIncomeUsd: investment,
      investmentCapUsd,
      maxCreditUsd: row.maxCredit,
      earnedIncomeThresholdUsd: row.earnedIncomePlateau,
      phaseoutStartUsd: phaseoutStart,
      completedPhaseoutUsd: completedPhaseout,
      estimatedEitcUsd: 0,
      phaseStatus: "Est. Outside Threshold · MFS Excluded",
      explanation:
        "Informational rule reference: under published IRS rules, Married Filing Separately (MFS) returns generally do not qualify for EITC unless special IRS separated-spouse rules apply. Confirm status with IRS Form 1040 Schedule EIC.",
      allRows2026: EITC_2026_TABLE,
    };
  }

  if (investment > investmentCapUsd) {
    return {
      taxYear: 2026,
      filingStatus: params.filingStatus,
      qualifyingChildren: children,
      earnedIncomeUsd: earned,
      agiUsd: agi,
      investmentIncomeUsd: investment,
      investmentCapUsd,
      maxCreditUsd: row.maxCredit,
      earnedIncomeThresholdUsd: row.earnedIncomePlateau,
      phaseoutStartUsd: phaseoutStart,
      completedPhaseoutUsd: completedPhaseout,
      estimatedEitcUsd: 0,
      phaseStatus: "Est. Outside Threshold · Investment Income > $12,200",
      explanation: `Informational rule reference: for tax year 2026, IRS Rev. Proc. 2025-32 sets a $${investmentCapUsd.toLocaleString("en-US")} aggregate investment income ceiling for EITC.`,
      allRows2026: EITC_2026_TABLE,
    };
  }

  if (earned <= 0) {
    return {
      taxYear: 2026,
      filingStatus: params.filingStatus,
      qualifyingChildren: children,
      earnedIncomeUsd: earned,
      agiUsd: agi,
      investmentIncomeUsd: investment,
      investmentCapUsd,
      maxCreditUsd: row.maxCredit,
      earnedIncomeThresholdUsd: row.earnedIncomePlateau,
      phaseoutStartUsd: phaseoutStart,
      completedPhaseoutUsd: completedPhaseout,
      estimatedEitcUsd: 0,
      phaseStatus: "Est. Outside Threshold · Zero Earned Income",
      explanation: "Informational rule reference: IRS EITC requires positive earned income (wages, salary, tips, or net self-employment income).",
      allRows2026: EITC_2026_TABLE,
    };
  }

  const incomeForPhaseout = Math.max(earned, agi);
  if (incomeForPhaseout >= completedPhaseout) {
    return {
      taxYear: 2026,
      filingStatus: params.filingStatus,
      qualifyingChildren: children,
      earnedIncomeUsd: earned,
      agiUsd: agi,
      investmentIncomeUsd: investment,
      investmentCapUsd,
      maxCreditUsd: row.maxCredit,
      earnedIncomeThresholdUsd: row.earnedIncomePlateau,
      phaseoutStartUsd: phaseoutStart,
      completedPhaseoutUsd: completedPhaseout,
      estimatedEitcUsd: 0,
      phaseStatus: "Est. Outside Threshold · Income Above Cutoff",
      explanation: `Informational rule reference: entered earned income/AGI ($${incomeForPhaseout.toLocaleString("en-US")}) equals or exceeds the 2026 completed phaseout threshold of $${completedPhaseout.toLocaleString("en-US")}.`,
      allRows2026: EITC_2026_TABLE,
    };
  }

  const phaseInCredit = Math.min(
    row.maxCredit,
    Math.round(earned * (row.maxCredit / row.earnedIncomePlateau))
  );
  const phaseOutCredit =
    incomeForPhaseout <= phaseoutStart
      ? row.maxCredit
      : Math.max(
          0,
          Math.round(
            row.maxCredit *
              ((completedPhaseout - incomeForPhaseout) /
                (completedPhaseout - phaseoutStart))
          )
        );
  const estimatedEitcUsd = Math.min(phaseInCredit, phaseOutCredit);

  let phaseStatus: EitcCalculationResult["phaseStatus"] = "Est. Within Max Plateau";
  let explanation = `Rule-based reference: inputs fall inside the 2026 maximum EITC plateau ($${row.maxCredit.toLocaleString("en-US")}). Free filing assistance is available through official IRS VITA sites; verify final figures on IRS Form 1040 Schedule EIC.`;

  if (incomeForPhaseout > phaseoutStart) {
    phaseStatus = "Est. Within Phase-Out";
    explanation = `Rule-based reference: inputs fall inside the 2026 phase-out schedule ($${phaseoutStart.toLocaleString("en-US")} – $${completedPhaseout.toLocaleString("en-US")}). Some states publish separate state EITC schedules; confirm official rules with the IRS or state tax agency.`;
  } else if (earned < row.earnedIncomePlateau) {
    phaseStatus = "Est. Within Phase-In";
    explanation = `Rule-based reference: inputs fall below the $${row.earnedIncomePlateau.toLocaleString("en-US")} plateau threshold on the 2026 IRS phase-in schedule. Confirm final eligibility on IRS Schedule EIC.`;
  }

  return {
    taxYear: 2026,
    filingStatus: params.filingStatus,
    qualifyingChildren: children,
    earnedIncomeUsd: earned,
    agiUsd: agi,
    investmentIncomeUsd: investment,
    investmentCapUsd,
    maxCreditUsd: row.maxCredit,
    earnedIncomeThresholdUsd: row.earnedIncomePlateau,
    phaseoutStartUsd: phaseoutStart,
    completedPhaseoutUsd: completedPhaseout,
    estimatedEitcUsd,
    phaseStatus,
    explanation,
    allRows2026: EITC_2026_TABLE,
  };
}

export interface PellCalculationResult {
  awardYear: "2026-2027";
  stateCode: string;
  householdSize: number;
  familyAgiUsd: number;
  isSingleParent: boolean;
  enrollmentIntensity: "full_time" | "three_quarter" | "half_time" | "less_than_half";
  intensityFactor: number;
  fpl100AnnualUsd: number;
  maxPellFplThresholdPct: number;
  maxPellFplThresholdUsd: number;
  statutoryMaxAwardUsd: number;
  statutoryMinAwardUsd: number;
  adjustedMaxAwardUsd: number;
  adjustedMinAwardUsd: number;
  likelyTier: "Maximum Pell Likely (FPL Index)" | "Partial / SAI-Calculated Pell" | "Minimum Pell ($740 Base) or Need-Based";
  note: string;
}

const INTENSITY_FACTORS = {
  full_time: 1,
  three_quarter: 0.75,
  half_time: 0.5,
  less_than_half: 0.25,
} as const;

export async function evaluate2026Pell(params: {
  state: string;
  householdSize: number;
  familyAgiUsd: number;
  isSingleParent: boolean;
  enrollmentIntensity: "full_time" | "three_quarter" | "half_time" | "less_than_half";
}): Promise<PellCalculationResult> {
  const fpl = await calculateCat01Fpl({
    state: params.state,
    householdSize: params.householdSize,
    annualIncomeUsd: params.familyAgiUsd,
  });

  const statutoryMaxAwardUsd = 7395;
  const statutoryMinAwardUsd = 740;
  const intensityFactor = INTENSITY_FACTORS[params.enrollmentIntensity];
  const adjustedMaxAwardUsd = Math.round(statutoryMaxAwardUsd * intensityFactor);
  const adjustedMinAwardUsd = Math.round(statutoryMinAwardUsd * intensityFactor);
  const maxPellFplThresholdPct = params.isSingleParent ? 225 : 175;
  const maxPellFplThresholdUsd = Math.round(
    (fpl.fpl100AnnualUsd * maxPellFplThresholdPct) / 100
  );

  let likelyTier: PellCalculationResult["likelyTier"];
  let note: string;

  if (params.familyAgiUsd <= maxPellFplThresholdUsd) {
    likelyTier = "Maximum Pell Likely (FPL Index)";
    note = `Family AGI ($${params.familyAgiUsd.toLocaleString("en-US")}) is within the ${maxPellFplThresholdPct}% 2026 FPL benchmark ($${maxPellFplThresholdUsd.toLocaleString("en-US")}) under FAFSA Simplification poverty-indexed Maximum Pell rules (GEN-26-01).`;
  } else if (params.familyAgiUsd <= fpl.fpl100AnnualUsd * 3.5) {
    likelyTier = "Partial / SAI-Calculated Pell";
    note = `Above the automatic Maximum Pell poverty line, so your award depends on your Student Aid Index (SAI = Max $7,395 minus SAI, floored at $740 Min Pell if SAI qualifies).`;
  } else {
    likelyTier = "Minimum Pell ($740 Base) or Need-Based";
    note = `At higher household income, verify Minimum Pell thresholds (up to 275%–325% FPL for dependent/single-parent households) and institutional/state scholarships on FAFSA (studentaid.gov).`;
  }

  return {
    awardYear: "2026-2027",
    stateCode: (params.state || "CA").toUpperCase().slice(0, 2),
    householdSize: fpl.householdSize,
    familyAgiUsd: params.familyAgiUsd,
    isSingleParent: params.isSingleParent,
    enrollmentIntensity: params.enrollmentIntensity,
    intensityFactor,
    fpl100AnnualUsd: fpl.fpl100AnnualUsd,
    maxPellFplThresholdPct,
    maxPellFplThresholdUsd,
    statutoryMaxAwardUsd,
    statutoryMinAwardUsd,
    adjustedMaxAwardUsd,
    adjustedMinAwardUsd,
    likelyTier,
    note,
  };
}
