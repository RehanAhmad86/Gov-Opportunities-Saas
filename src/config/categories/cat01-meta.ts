import type {
  AssistanceType,
  AudienceType,
  EntityType,
  GovLevel,
  OpportunityStatus,
} from "@/types/ingestion";

export const CAT01_SUBSECTION_LABELS: Record<string, string> = {
  cash_assistance: "Cash Assistance (TANF & State Aid)",
  food_assistance: "Food Assistance (SNAP, WIC, TEFAP)",
  emergency_financial_aid: "Emergency & Disaster Relief (FEMA / EFSP)",
  tax_credits: "Refundable Tax Credits (EITC & CTC)",
  utility_emergency_relief: "Utility & Heating Crisis Aid (LIHEAP)",
  low_income_family_support: "Low-Income Family Support (SSBG)",
};

export const CAT01_STATUS_META: Record<
  OpportunityStatus,
  { label: string; badgeClass: string }
> = {
  open: {
    label: "Open",
    badgeClass: "bg-emerald-50 text-emerald-900 border border-emerald-300",
  },
  ongoing: {
    label: "Ongoing",
    badgeClass: "bg-teal-50 text-teal-900 border border-teal-300",
  },
  upcoming: {
    label: "Upcoming",
    badgeClass: "bg-sky-50 text-sky-900 border border-sky-300",
  },
  waitlist_closed: {
    label: "Waitlist Closed",
    badgeClass: "bg-amber-50 text-amber-950 border border-amber-300",
  },
  closed: {
    label: "Closed",
    badgeClass: "bg-[#f3ece2] text-[#594436] border border-[#d4c1aa]",
  },
};

export const CAT01_ENTITY_LABELS: Record<EntityType, string> = {
  programme: "Standing Programme",
  opportunity: "Active Relief Window",
  service_provider: "Local Office",
};

export const CAT01_LEVEL_LABELS: Record<GovLevel, string> = {
  federal: "Federal",
  state: "State",
  county: "County",
  city: "City",
};

export const CAT01_ASSISTANCE_LABELS: Partial<Record<AssistanceType, string>> = {
  cash: "Cash / Direct Aid",
  grant: "Disaster / Crisis Grant",
  tax_credit: "Refundable Tax Credit",
  free_service: "Free In-Kind / Services",
  voucher: "Voucher",
  rebate: "Rebate",
  loan: "Loan",
  training: "Training",
  legal_aid: "Legal Aid",
};

export const CAT01_AUDIENCE_OPTIONS: Array<{ id: AudienceType; label: string }> = [
  { id: "individual", label: "Individuals" },
  { id: "family", label: "Families & Children" },
  { id: "senior", label: "Seniors (60+)" },
  { id: "disability", label: "Disability" },
  { id: "veteran", label: "Veterans" },
  { id: "homeowner", label: "Homeowners & Renters" },
];

export function formatLabel(
  map: Record<string, string | undefined>,
  key: string
): string {
  return (
    map[key] ??
    key
      .replace(/[_-]+/g, " ")
      .replace(/\b\w/g, (ch) => ch.toUpperCase())
  );
}
