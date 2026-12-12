import { US_STATES_AND_DC } from "@/config/geography/us-states";
import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { sanitizeHtmlToText } from "@/lib/validation/sanitize-html";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertServiceProvider } from "@/services/ingestion/lib/upsert-provider";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "cat07_providers";

const VALID_STATE_CODES = new Set(US_STATES_AND_DC.map((s) => s.code));

interface ScorecardSchool {
  id?: number;
  "school.name"?: string;
  "school.city"?: string;
  "school.state"?: string;
  "school.zip"?: string;
  "school.school_url"?: string;
  "school.ownership"?: number;
  "school.degrees_awarded.predominant"?: number;
  "latest.cost.tuition.in_state"?: number | null;
  "latest.aid.pell_grant_rate"?: number | null;
  "latest.student.size"?: number | null;
}

interface ScorecardRes {
  results?: ScorecardSchool[];
}

function normalizeUrl(raw: unknown): string {
  if (typeof raw !== "string") return "https://collegescorecard.ed.gov/";
  const trimmed = raw.trim().replace(/\s+/g, "");
  if (!trimmed) return "https://collegescorecard.ed.gov/";
  const candidate =
    trimmed.startsWith("https://") || trimmed.startsWith("http://")
      ? trimmed
      : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return "https://collegescorecard.ed.gov/";
  }
  return "https://collegescorecard.ed.gov/";
}

export async function syncCat07Providers(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  const apiKey = process.env.DATA_GOV_API_KEY?.trim() || "DEMO_KEY";

  let fetchedCount = 0;
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const fields = [
    "id",
    "school.name",
    "school.city",
    "school.state",
    "school.zip",
    "school.school_url",
    "school.ownership",
    "school.degrees_awarded.predominant",
    "latest.cost.tuition.in_state",
    "latest.aid.pell_grant_rate",
    "latest.student.size",
  ].join(",");

  // Fetch top public Title IV institutions (ownership=1 public, predominant 2=Associate & 3=Bachelor's) sorted deterministically by id
  for (let page = 0; page < 2; page += 1) {
    const url =
      `https://api.data.gov/ed/collegescorecard/v1/schools` +
      `?api_key=${encodeURIComponent(apiKey)}` +
      `&school.ownership=1&school.degrees_awarded.predominant=2,3` +
      `&latest.student.size__range=1000..` +
      `&fields=${encodeURIComponent(fields)}&sort=id:asc&per_page=100&page=${page}`;

    const res = await fetchJsonWithRetry<ScorecardRes>(url, {
      timeoutMs: 25000,
      delayAfterMs: 200,
    });
    const schools = res.results ?? [];
    fetchedCount += schools.length;

    for (const sc of schools) {
      const id = Number(sc.id);
      const name = sanitizeHtmlToText(sc["school.name"] ?? "");
      const st = (sc["school.state"] ?? "").trim().toUpperCase();
      const city = sanitizeHtmlToText(sc["school.city"] ?? "") || undefined;
      const zip = (sc["school.zip"] ?? "").trim().slice(0, 10) || undefined;
      if (!id || !name || !VALID_STATE_CODES.has(st) || (!city && !zip)) continue;

      const tuition = sc["latest.cost.tuition.in_state"];
      const pellRate = sc["latest.aid.pell_grant_rate"];
      const size = sc["latest.student.size"];
      const degreeCode = sc["school.degrees_awarded.predominant"];
      const providerType =
        degreeCode === 2
          ? "Public Community College (Title IV)"
          : "Public University (Title IV)";

      const notes = [
        typeof tuition === "number"
          ? `In-state tuition: $${tuition.toLocaleString("en-US")}/yr`
          : null,
        typeof pellRate === "number"
          ? `Pell grant recipients: ${Math.round(pellRate * 100)}%`
          : null,
        typeof size === "number"
          ? `Enrollment: ${size.toLocaleString("en-US")}`
          : null,
      ]
        .filter(Boolean)
        .join(" · ");

      const extId = `scorecard:${id}`;
      const stage = await checkAndStageRawPayload({
        sourceKey: SOURCE_KEY,
        externalId: extId,
        payload: { id, name, st, city, zip, tuition, pellRate, size },
        mapperVersion: MAPPER_VERSION,
        dryRun,
      });

      if (!stage.shouldProcess) {
        unchangedSkipped += 1;
        continue;
      }

      const upRes = await upsertServiceProvider(
        {
          canonicalKey: `cat07:college:${id}`,
          sourceKey: SOURCE_KEY,
          externalId: extId,
          parentCanonicalKeys: [
            "cat07:federal:84.063",
            `cat07:state:${st}:aid-portal`,
          ],
          primaryCategory: "07",
          name,
          providerType,
          sourceClassification: "government",
          status: "open",
          geography: { country: "US", state: st, city, zip },
          officialUrl: normalizeUrl(sc["school.school_url"]),
          notes,
          lastVerifiedAt: new Date(),
        },
        dryRun
      );

      if (upRes.action === "quarantined") errors.push(...upRes.errors);
      else if (upRes.action === "inserted") insertedCount += 1;
      else updatedCount += 1;
    }
  }

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status: "completed",
    fetchedCount,
    unchangedSkipped,
    insertedCount,
    updatedCount,
    needsReviewCount: 0,
    quarantinedCount: errors.length,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
