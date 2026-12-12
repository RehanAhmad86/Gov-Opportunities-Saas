export interface UsStateOption {
  code: string;
  name: string;
}

export const US_STATES_AND_DC: UsStateOption[] = [
  { code: "AL", name: "Alabama" },
  { code: "AK", name: "Alaska" },
  { code: "AZ", name: "Arizona" },
  { code: "AR", name: "Arkansas" },
  { code: "CA", name: "California" },
  { code: "CO", name: "Colorado" },
  { code: "CT", name: "Connecticut" },
  { code: "DE", name: "Delaware" },
  { code: "DC", name: "District of Columbia" },
  { code: "FL", name: "Florida" },
  { code: "GA", name: "Georgia" },
  { code: "HI", name: "Hawaii" },
  { code: "ID", name: "Idaho" },
  { code: "IL", name: "Illinois" },
  { code: "IN", name: "Indiana" },
  { code: "IA", name: "Iowa" },
  { code: "KS", name: "Kansas" },
  { code: "KY", name: "Kentucky" },
  { code: "LA", name: "Louisiana" },
  { code: "ME", name: "Maine" },
  { code: "MD", name: "Maryland" },
  { code: "MA", name: "Massachusetts" },
  { code: "MI", name: "Michigan" },
  { code: "MN", name: "Minnesota" },
  { code: "MS", name: "Mississippi" },
  { code: "MO", name: "Missouri" },
  { code: "MT", name: "Montana" },
  { code: "NE", name: "Nebraska" },
  { code: "NV", name: "Nevada" },
  { code: "NH", name: "New Hampshire" },
  { code: "NJ", name: "New Jersey" },
  { code: "NM", name: "New Mexico" },
  { code: "NY", name: "New York" },
  { code: "NC", name: "North Carolina" },
  { code: "ND", name: "North Dakota" },
  { code: "OH", name: "Ohio" },
  { code: "OK", name: "Oklahoma" },
  { code: "OR", name: "Oregon" },
  { code: "PA", name: "Pennsylvania" },
  { code: "RI", name: "Rhode Island" },
  { code: "SC", name: "South Carolina" },
  { code: "SD", name: "South Dakota" },
  { code: "TN", name: "Tennessee" },
  { code: "TX", name: "Texas" },
  { code: "UT", name: "Utah" },
  { code: "VT", name: "Vermont" },
  { code: "VA", name: "Virginia" },
  { code: "WA", name: "Washington" },
  { code: "WV", name: "West Virginia" },
  { code: "WI", name: "Wisconsin" },
  { code: "WY", name: "Wyoming" },
];

const STATE_CODE_SET = new Set(US_STATES_AND_DC.map((s) => s.code));
const STATE_NAME_MAP = new Map(US_STATES_AND_DC.map((s) => [s.code, s.name]));

export function normalizeUsStateFilter(input: string | null | undefined): string {
  if (!input) return "";
  const upper = input.trim().toUpperCase();
  return STATE_CODE_SET.has(upper) ? upper : "";
}

export function getUsStateName(code: string): string {
  if (code === "ALL") return "All US States & DC";
  return STATE_NAME_MAP.get(code.toUpperCase()) ?? code;
}

export function toUsStateSlug(nameOrCode: string): string {
  const matched =
    STATE_NAME_MAP.get(nameOrCode.trim().toUpperCase()) ?? nameOrCode.trim();
  return matched
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const SLUG_TO_STATE_MAP = new Map<string, UsStateOption>(
  US_STATES_AND_DC.map((s) => [toUsStateSlug(s.name), s])
);

export const US_STATE_HUB_ENTRIES = US_STATES_AND_DC.map((s) => ({
  ...s,
  slug: toUsStateSlug(s.name),
  href: `/grants/states/${toUsStateSlug(s.name)}`,
}));

export function resolveUsStateFromSlug(
  slug: string | null | undefined
): (UsStateOption & { slug: string; href: string }) | null {
  if (!slug) return null;
  const clean = slug.trim().toLowerCase();
  const bySlug = SLUG_TO_STATE_MAP.get(clean);
  if (bySlug) {
    return {
      ...bySlug,
      slug: clean,
      href: `/grants/states/${clean}`,
    };
  }
  const byCode = STATE_NAME_MAP.get(clean.toUpperCase());
  if (byCode) {
    const canonicalSlug = toUsStateSlug(byCode);
    return {
      code: clean.toUpperCase(),
      name: byCode,
      slug: canonicalSlug,
      href: `/grants/states/${canonicalSlug}`,
    };
  }
  return null;
}

export function resolveFplRegionFromState(stateCode: string | null | undefined): "us" | "ak" | "hi" {
  const upper = (stateCode ?? "").trim().toUpperCase();
  if (upper === "AK") return "ak";
  if (upper === "HI") return "hi";
  return "us";
}
