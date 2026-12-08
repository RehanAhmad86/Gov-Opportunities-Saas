export interface StackingRecommendation {
  id: string;
  title: string;
  summary: string;
  categories: string[];
  href: string;
}

export interface CliffWarningItem {
  id: string;
  severity: "warning" | "info";
  title: string;
  detail: string;
}

export const SAFE_STACK_BUNDLES: StackingRecommendation[] = [
  {
    id: "household-core-stack",
    title: "SNAP + LIHEAP + Lifeline + IRS EITC Safe Stack",
    summary:
      "IRS EITC & Child Tax Credit refunds are generally excluded from federal means-tested resource limits for 12 months. Receiving SNAP or Medicaid also commonly unlocks categorical Lifeline and LIHEAP eligibility.",
    categories: ["01", "03", "05"],
    href: "/grants/finder?goal=cash_food&grantsOnly=true",
  },
  {
    id: "education-workforce-stack",
    title: "Federal Pell ($7,395) + State Promise + WIOA Training Stack",
    summary:
      "Stack tuition-free WIOA Individual Training Accounts (ITAs) with Pell grants and state scholarships—keep scholarship amounts matched cleanly to qualified tuition/fees so refundable surpluses aren't unexpectedly taxed.",
    categories: ["07", "08", "12"],
    href: "/grants/finder?goal=education_jobs&grantsOnly=true",
  },
  {
    id: "disability-veteran-stack",
    title: "SSI/SSDI + §529A ABLE (<46 Onset) + QMB Medicare Savings",
    summary:
      "Savings inside an ABLE account (first $100,000) are excluded from SSI's $2,000 resource limit, and QMB/SLMB Medicare Savings Programs eliminate or reduce the monthly Medicare Part B premium.",
    categories: ["03", "15", "16"],
    href: "/grants/use-cases/veterans-and-disability",
  },
];
