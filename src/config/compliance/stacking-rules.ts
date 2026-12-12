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
    title: "SNAP, LIHEAP, Lifeline & IRS EITC Statutory Rule Reference",
    summary:
      "Under published federal statute, IRS EITC and Child Tax Credit refunds are excluded from federal means-tested resource limits for 12 months. State agencies determine separate categorical eligibility rules for Lifeline and LIHEAP.",
    categories: ["01", "03", "05"],
    href: "/grants/finder?goal=cash_food&grantsOnly=true",
  },
  {
    id: "education-workforce-stack",
    title: "Federal Pell, State Aid & WIOA Co-Enrollment Rule Reference",
    summary:
      "Federal guidance permits concurrent participation in WIOA Individual Training Accounts (ITAs) and Federal Pell Grants depending on local workforce board rules; IRS rules govern whether non-tuition scholarships are taxable.",
    categories: ["07", "08", "12"],
    href: "/grants/finder?goal=education_jobs&grantsOnly=true",
  },
  {
    id: "disability-veteran-stack",
    title: "SSI/SSDI, §529A ABLE & Medicare Savings Resource Rules",
    summary:
      "Under federal §529A rules, the first $100,000 inside an ABLE account is excluded from the SSI $2,000 resource test, and state QMB/SLMB Medicare Savings Programs address Part B premiums per statutory income caps.",
    categories: ["03", "15", "16"],
    href: "/grants/use-cases/veterans-and-disability",
  },
];
