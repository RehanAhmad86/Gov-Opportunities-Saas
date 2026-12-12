import { normalizeUsStateFilter } from "@/config/geography/us-states";
import { Cat07ScorecardQuerySchema } from "@/lib/validation/cat07-query-params";
import { queryCat07Opportunities } from "@/services/cat07/education-query.service";

interface ScorecardRow {
  id?: number;
  "school.name"?: string;
  "school.city"?: string;
  "school.state"?: string;
  "school.zip"?: string;
  "school.school_url"?: string;
  "school.ownership"?: number;
  "latest.cost.tuition.in_state"?: number | null;
  "latest.cost.avg_net_price.public"?: number | null;
  "latest.cost.avg_net_price.private"?: number | null;
  "latest.aid.pell_grant_rate"?: number | null;
  "latest.student.size"?: number | null;
}

interface ScorecardRes {
  metadata?: { total?: number };
  results?: ScorecardRow[];
}

export async function lookupCollegeScorecard(params: {
  state: string;
  q: string;
}) {
  const parsed = Cat07ScorecardQuerySchema.parse(params);
  const stateCode = normalizeUsStateFilter(parsed.state);
  if (!stateCode && !parsed.q) {
    return {
      ok: false as const,
      status: 400,
      error: "Select a state or enter a college name.",
    };
  }

  const apiKey = process.env.DATA_GOV_API_KEY?.trim() || "DEMO_KEY";
  const fields = [
    "id",
    "school.name",
    "school.city",
    "school.state",
    "school.zip",
    "school.school_url",
    "school.ownership",
    "latest.cost.tuition.in_state",
    "latest.cost.avg_net_price.public",
    "latest.cost.avg_net_price.private",
    "latest.aid.pell_grant_rate",
    "latest.student.size",
  ].join(",");

  const qp = new URLSearchParams({
    api_key: apiKey,
    fields,
    per_page: "9",
    "school.degrees_awarded.predominant": "2,3",
    sort: "latest.student.size:desc",
  });
  if (stateCode) qp.set("school.state", stateCode);
  if (parsed.q) qp.set("school.name", parsed.q);

  const [scRes, stateAid] = await Promise.all([
    fetch(`https://api.data.gov/ed/collegescorecard/v1/schools?${qp.toString()}`, {
      signal: AbortSignal.timeout(12000),
    }),
    stateCode
      ? queryCat07Opportunities({ state: stateCode, stateOnly: true, limit: 6, page: 1 })
      : Promise.resolve({ items: [] }),
  ]);

  if (!scRes.ok) {
    return {
      ok: false as const,
      status: 502,
      error: "College Scorecard API did not respond cleanly.",
    };
  }

  const scJson = (await scRes.json()) as ScorecardRes;
  const schools = (scJson.results ?? []).map((s) => {
    const rawUrl = (s["school.school_url"] ?? "").trim();
    const url = rawUrl
      ? rawUrl.startsWith("http")
        ? rawUrl
        : `https://${rawUrl}`
      : "https://collegescorecard.ed.gov/";
    return {
      id: s.id,
      name: s["school.name"] ?? "College",
      city: s["school.city"] ?? "",
      state: s["school.state"] ?? "",
      zip: s["school.zip"] ?? "",
      url,
      ownershipLabel:
        s["school.ownership"] === 1
          ? "Public"
          : s["school.ownership"] === 2
            ? "Private Nonprofit"
            : "Proprietary",
      inStateTuitionUsd: s["latest.cost.tuition.in_state"] ?? null,
      avgNetPriceUsd:
        s["latest.cost.avg_net_price.public"] ??
        s["latest.cost.avg_net_price.private"] ??
        null,
      pellGrantPercent:
        typeof s["latest.aid.pell_grant_rate"] === "number"
          ? Math.round(s["latest.aid.pell_grant_rate"] * 100)
          : null,
      enrollment: s["latest.student.size"] ?? null,
    };
  });

  return {
    ok: true as const,
    totalMatches: scJson.metadata?.total ?? schools.length,
    schools,
    stateAidProgrammes: stateAid.items,
  };
}
