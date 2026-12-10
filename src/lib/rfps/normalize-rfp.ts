import { US_STATES_AND_DC } from "@/config/geography/us-states";

const EXTRA_US_TERRITORY_AND_MILITARY_STATES: Record<string, string> = {
  PR: "Puerto Rico",
  GU: "Guam",
  VI: "U.S. Virgin Islands",
  AS: "American Samoa",
  MP: "Northern Mariana Islands",
  UM: "U.S. Minor Outlying Islands",
  FM: "Federated States of Micronesia",
  MH: "Marshall Islands",
  PW: "Palau",
  AA: "Armed Forces Americas",
  AE: "Armed Forces Europe",
  AP: "Armed Forces Pacific",
};

const STATE_NAME_LOOKUP = new Map<string, string>([
  ...US_STATES_AND_DC.map((s) => [s.code, s.name] as const),
  ...Object.entries(EXTRA_US_TERRITORY_AND_MILITARY_STATES),
]);

export const MAX_RFP_OVERVIEW_LENGTH = 1200;

export function cleanText(input: unknown, maxLen?: number): string {
  if (input == null) return "";
  const str = String(input).replace(/\s+/g, " ").trim();
  if (!maxLen || str.length <= maxLen) return str;
  return str.slice(0, maxLen).trim();
}

/**
 * Strips HTML tags/entities if present and strictly caps overview text at 1,200 chars
 * to enforce M0 storage limits without truncating abruptly mid-word when avoidable.
 */
export function capRfpOverview(
  raw: unknown,
  maxLen: number = MAX_RFP_OVERVIEW_LENGTH
): string {
  if (raw == null) return "";
  let text = String(raw)
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();

  if (!text || text.length <= maxLen) return text;

  const sliceLimit = Math.max(1, maxLen - 3);
  const sliced = text.slice(0, sliceLimit);
  const lastSpace = sliced.lastIndexOf(" ");
  const boundary =
    lastSpace > Math.floor(sliceLimit * 0.7) ? sliced.slice(0, lastSpace) : sliced;
  text = `${boundary.replace(/[\s,;:\-–—]+$/, "")}...`;
  return text.slice(0, maxLen);
}

/**
 * Generates a collision-proof URL-safe slug combining the title slug with an 8-char
 * noticeId suffix.
 */
export function buildRfpSlug(title: string, noticeId: string): string {
  const cleanId = noticeId.toLowerCase().replace(/[^a-z0-9]/g, "");
  const suffix = (cleanId.slice(-8) || cleanId || "samrfp").slice(0, 12);

  const rawTitleSlug = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (!rawTitleSlug) {
    return `rfp-${suffix}`;
  }

  const maxBaseLen = 76;
  let base = rawTitleSlug;
  if (base.length > maxBaseLen) {
    const cut = base.slice(0, maxBaseLen);
    const lastDash = cut.lastIndexOf("-");
    base = lastDash > 24 ? cut.slice(0, lastDash) : cut;
    base = base.replace(/-+$/g, "");
  }

  return `${base}-${suffix}`;
}

export function resolveRfpState(rawState: unknown): {
  popState: string;
  stateName: string;
} {
  const cleaned = cleanText(rawState).toUpperCase();
  if (!cleaned) {
    return { popState: "", stateName: "" };
  }
  const code = cleaned.slice(0, 2);
  if (!/^[A-Z]{2}$/.test(code)) {
    return { popState: "", stateName: "" };
  }
  return {
    popState: code,
    stateName: STATE_NAME_LOOKUP.get(code) ?? code,
  };
}

export function getRfpStateName(code: string | null | undefined): string {
  if (!code) return "";
  const upper = code.trim().toUpperCase();
  return STATE_NAME_LOOKUP.get(upper) ?? upper;
}

const TITLE_KEYWORD_RULES: Array<{ pattern: RegExp; category: string }> = [
  {
    pattern:
      /\b(aircraft|aviation|aerospace|helicopter|drone|uav|uas|radar|missile|avionics|flight|airfield|runway|submarine|destroyer|vessel|frigate|uss\s+[a-z0-9-]+|sonar|torpedo|ordnance|ammunition|tactical)\b/i,
    category: "Defense, Aerospace & Aviation",
  },
  {
    pattern:
      /\b(cyber|software|saas|cloud|it\s+support|information\s+technology|network|firewall|server|database|antenna|rfid|radio\s+frequency|telecomm|bandwidth|help\s*desk|zero\s+trust)\b/i,
    category: "IT, Cybersecurity & Telecommunications",
  },
  {
    pattern:
      /\b(medical|hospital|clinic|healthcare|health\s+care|dental|pharma|pharmaceutical|surgical|nursing|diagnostic|patient|x-ray|radiology|prosthetic|respirator|ambulance)\b/i,
    category: "Healthcare & Medical Supplies",
  },
  {
    pattern:
      /\b(construction|renovation|hvac|roofing|plumbing|electrical\s+upgrade|paving|asphalt|concrete|bridge|culvert|dredg|demolition|masonry|flooring|painting\s+building|elevator|bldg)\b/i,
    category: "Construction & Facilities Engineering",
  },
  {
    pattern:
      /\b(janitorial|custodial|groundskeeping|landscaping|lawn\s+care|trash|refuse|waste\s+removal|security\s+guard|guard\s+services|pest\s+control|laundry|staffing)\b/i,
    category: "Facilities, Janitorial & Support Services",
  },
  {
    pattern:
      /\b(freight|trucking|shipping|courier|moving|relocation|hauling|transportation|vehicle|fleet|automotive|bus\s+service|cargo|logistics|warehouse)\b/i,
    category: "Transportation, Logistics & Freight",
  },
  {
    pattern:
      /\b(solar|fuel|diesel|gasoline|generator|ups\s+replacement|battery|transformer|switchgear|utilities|wastewater|water\s+treatment|remediation|environmental|hazardous)\b/i,
    category: "Energy, Utilities & Environmental",
  },
  {
    pattern:
      /\b(repair|overhaul|modification|calibration|preventive\s+maintenance|maintenance\s+service|inspection|refurbish|recondition|plating\s+services)\b/i,
    category: "Maintenance, Repair & Overhaul",
  },
  {
    pattern:
      /\b(food|catering|meal|dining|ration|subsistence|produce|dairy|agriculture|forestry|timber|seed|fertilizer|veterinary)\b/i,
    category: "Agriculture, Forestry & Food",
  },
  {
    pattern:
      /\b(training|curriculum|instructor|workshop|simulation|education|academy|seminar)\b/i,
    category: "Education & Training",
  },
  {
    pattern:
      /\b(consulting|engineering\s+services|architecture|research|study|audit|accounting|legal|program\s+management|rfi|sources\s+sought)\b/i,
    category: "Professional, Scientific & Technical Services",
  },
  {
    pattern:
      /\b(lease|rental|real\s+estate|lodging|hotel|conference\s+space)\b/i,
    category: "Finance, Real Estate & Leasing",
  },
  {
    pattern:
      /\b(gasket|elbow|valve|pump|connector|cable|bearing|fastener|bolt|screw|packing|seal|harness|bracket|actuator|filter|compressor|nsn|niin|part|kit|equipment|machining|steel|aluminum)\b/i,
    category: "Manufacturing & Industrial Equipment",
  },
];

const NAICS_TWO_DIGIT_MAP: Record<string, string> = {
  "11": "Agriculture, Forestry & Food",
  "21": "Mining, Oil & Natural Resources",
  "22": "Energy, Utilities & Environmental",
  "23": "Construction & Facilities Engineering",
  "31": "Manufacturing & Industrial Equipment",
  "32": "Manufacturing & Industrial Equipment",
  "33": "Manufacturing & Industrial Equipment",
  "42": "Wholesale, Retail & Supply",
  "44": "Wholesale, Retail & Supply",
  "45": "Wholesale, Retail & Supply",
  "48": "Transportation, Logistics & Freight",
  "49": "Transportation, Logistics & Freight",
  "51": "IT, Cybersecurity & Telecommunications",
  "52": "Finance, Real Estate & Leasing",
  "53": "Finance, Real Estate & Leasing",
  "54": "Professional, Scientific & Technical Services",
  "55": "Professional, Scientific & Technical Services",
  "56": "Facilities, Janitorial & Support Services",
  "61": "Education & Training",
  "62": "Healthcare & Medical Supplies",
  "71": "Public Administration & General Services",
  "72": "Agriculture, Forestry & Food",
  "81": "Maintenance, Repair & Overhaul",
  "92": "Public Administration & General Services",
};

/**
 * Maps NAICS prefix (with granular 3/4-digit overrides for aerospace, IT, medical, food)
 * plus title keyword fallback into clean, human-readable industry labels.
 */
export function mapRfpIndustryCategory(
  rawNaicsCode: unknown,
  rawTitle: unknown
): string {
  const naics = cleanText(rawNaicsCode).replace(/[^0-9]/g, "");
  const title = cleanText(rawTitle);

  // High-specificity 3/4-digit NAICS overrides
  if (naics.startsWith("3364") || naics.startsWith("3366")) {
    return "Defense, Aerospace & Aviation";
  }
  if (naics.startsWith("5415")) {
    return "IT, Cybersecurity & Telecommunications";
  }
  if (naics.startsWith("5413")) {
    return "Construction & Facilities Engineering";
  }
  if (naics.startsWith("5417") || naics.startsWith("5416") || naics.startsWith("5412")) {
    return "Professional, Scientific & Technical Services";
  }
  if (naics.startsWith("3391") || naics.startsWith("3254")) {
    return "Healthcare & Medical Supplies";
  }
  if (naics.startsWith("311") || naics.startsWith("312")) {
    return "Agriculture, Forestry & Food";
  }
  if (naics.startsWith("334") || naics.startsWith("335")) {
    // Allow title keyword check for IT vs electronics manufacturing if obviously software/IT
    if (/\b(software|cyber|cloud|network|antenna|radio)\b/i.test(title)) {
      return "IT, Cybersecurity & Telecommunications";
    }
  }
  if (naics.startsWith("562")) {
    return "Energy, Utilities & Environmental";
  }

  const twoDigit = naics.slice(0, 2);
  if (twoDigit && NAICS_TWO_DIGIT_MAP[twoDigit]) {
    // Refine 33 (Manufacturing) when title is explicitly aviation/defense or medical
    if (twoDigit === "33" || twoDigit === "32") {
      if (
        /\b(aircraft|aerospace|avionics|missile|helicopter|drone|uav|uas|shipyard|submarine|destroyer|vessel|naval|torpedo)\b/i.test(
          title
        )
      ) {
        return "Defense, Aerospace & Aviation";
      }
      if (/\b(medical|surgical|hospital|dental|diagnostic|laboratory)\b/i.test(title)) {
        return "Healthcare & Medical Supplies";
      }
    }
    return NAICS_TWO_DIGIT_MAP[twoDigit];
  }

  // Fallback to title keyword matching when NAICS is missing or unrecognized
  if (title) {
    for (const rule of TITLE_KEYWORD_RULES) {
      if (rule.pattern.test(title)) {
        return rule.category;
      }
    }
  }

  return "General Procurement";
}

export function parseSamDate(raw: unknown): Date | null {
  if (raw instanceof Date) {
    return Number.isNaN(raw.getTime()) ? null : raw;
  }
  const str = cleanText(raw);
  if (!str) return null;

  // Date-only YYYY-MM-DD -> treat as end/start cleanly in UTC
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const dt = new Date(`${str}T00:00:00.000Z`);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }

  // YYYY-MM-DD HH:MM:SS (common in SAM CSV exports)
  const spaceDateTime = str.match(
    /^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2}(?::\d{2})?)(.*)$/
  );
  if (spaceDateTime) {
    const dt = new Date(`${spaceDateTime[1]}T${spaceDateTime[2]}${spaceDateTime[3] || "Z"}`);
    if (!Number.isNaN(dt.getTime())) return dt;
  }

  const direct = new Date(str);
  if (!Number.isNaN(direct.getTime())) {
    return direct;
  }

  // MM/DD/YYYY fallback
  const usMatch = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (usMatch) {
    const month = usMatch[1].padStart(2, "0");
    const day = usMatch[2].padStart(2, "0");
    const year = usMatch[3];
    const dt = new Date(`${year}-${month}-${day}T00:00:00.000Z`);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }

  return null;
}

export function normalizeSolNumberKey(solNumber: unknown): string {
  const cleaned = cleanText(solNumber).toUpperCase();
  if (!cleaned) return "";
  return cleaned.replace(/[^A-Z0-9]/g, "");
}

export function formatDeadlineCountdown(
  deadlineInput: Date | string | null | undefined,
  status?: string | null
): { label: string; tone: "urgent" | "soon" | "normal" | "closed" } | null {
  if (status === "closed") {
    return { label: "Closed", tone: "closed" };
  }
  if (!deadlineInput) return null;
  const deadline =
    deadlineInput instanceof Date ? deadlineInput : new Date(deadlineInput);
  if (Number.isNaN(deadline.getTime())) return null;

  const diffMs = deadline.getTime() - Date.now();
  if (diffMs <= 0) {
    return { label: "Deadline passed", tone: "closed" };
  }
  const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (daysLeft <= 1) {
    return { label: "Due within 24h", tone: "urgent" };
  }
  if (daysLeft <= 7) {
    return { label: `${daysLeft} days left`, tone: "urgent" };
  }
  if (daysLeft <= 14) {
    return { label: `${daysLeft} days left`, tone: "soon" };
  }
  return { label: `${daysLeft} days left`, tone: "normal" };
}
