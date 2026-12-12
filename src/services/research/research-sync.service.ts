import { createHash } from "node:crypto";
import { connectToDatabase } from "@/lib/db/mongodb";
import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import {
  sanitizeHtmlToText,
  scrubJunkString,
  smartTitleCase,
  toSlug,
} from "@/lib/validation/sanitize-html";
import { IngestionRunModel } from "@/models/IngestionRun";
import {
  ResearchOpportunityModel,
  type ResearchApplicantScope,
  type ResearchRegion,
  type ResearchTrack,
} from "@/models/ResearchOpportunity";
import { invalidateResearchQueryCaches } from "@/services/research/research-query.service";

const ADMIN_RESEARCH_SOURCE_KEY = "research_active_sync";
const GRANTS_GOV_SEARCH_URL = "https://api.grants.gov/v1/api/search2";
const GRANTS_GOV_DETAIL_URL = "https://api.grants.gov/v1/api/fetchOpportunity";
const NSF_FUNDING_RSS_URL = "https://www.nsf.gov/rss/rss_www_funding.xml";
const EU_SEDIA_SEARCH_URL =
  "https://api.tech.ec.europa.eu/search-api/prod/rest/search?apiKey=SEDIA&text=***";
const UKRI_RSS_BASE_URL =
  "https://www.ukri.org/opportunity/feed/?_sft_opportunity_status=open";

const RESEARCH_AGENCY_CODES =
  "HHS-NIH11|NSF|NASA|DOE|USDA-NIFA|NEH|NEA|ED|DOC|EPA|DOD";

interface ResearchUpsertRecord {
  externalKey: string;
  opportunityNumber: string;
  title: string;
  slug: string;
  overview: string;
  funder: string;
  programTrack: ResearchTrack;
  applicantScope: ResearchApplicantScope;
  region: ResearchRegion;
  opportunityStatus: "open" | "forecasted";
  awardCeilingUsd: number | null;
  awardFloorUsd: number | null;
  awardDisplay: string;
  openDate: Date | null;
  deadlineDate: Date | null;
  contactEmail: string;
  officialUrl: string;
  sourceKey: string;
  sourceLabel: string;
  hasFreshDetails?: boolean;
}

const ROLLING_DEADLINE_SENTINEL = new Date("2099-12-31T23:59:59.000Z");

function ensureLeadingCap(str: string): string {
  const s = str.trim();
  if (!s) return s;
  return /^[a-z]/.test(s) ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

export interface ResearchSyncResult {
  dryRun: boolean;
  skippedAlreadyRunning?: boolean;
  totalFetched: number;
  activeKept: number;
  insertedCount: number;
  updatedCount: number;
  closedRemovedCount: number;
  breakdown: {
    grantsGov: number;
    euSedia: number;
    ukri: number;
    nsfRss: number;
  };
  durationMs: number;
  errors: string[];
}

function buildStableSlug(title: string, externalKey: string): string {
  const base = toSlug(title).slice(0, 72) || "research-opportunity";
  const hash = createHash("sha1")
    .update(externalKey)
    .digest("hex")
    .slice(0, 8);
  return `${base}-${hash}`;
}

function startOfTodayUtc(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function parseDateSafe(raw: string | null | undefined): Date | null {
  if (!raw || !raw.trim()) return null;
  const d = new Date(raw.trim());
  return Number.isNaN(d.getTime()) ? null : d;
}

function isActiveDeadline(deadline: Date | null, todayUtc: Date): boolean {
  if (!deadline) return true; // Rolling / open-ended until filled
  return deadline.getTime() >= todayUtc.getTime();
}

function parseMoneyVal(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) return raw;
  if (typeof raw === "string") {
    const cleaned = scrubJunkString(raw)?.replace(/[$,]/g, "");
    if (!cleaned) return null;
    const n = Number(cleaned);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return null;
}

function formatAwardDisplay(floor: number | null, ceiling: number | null): string {
  const fmt = (n: number) =>
    n >= 1_000_000
      ? `$${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`
      : `$${Math.round(n).toLocaleString("en-US")}`;
  if (floor && ceiling && ceiling > floor) return `${fmt(floor)} – ${fmt(ceiling)}`;
  if (ceiling) return `Up to ${fmt(ceiling)}`;
  if (floor) return `From ${fmt(floor)}`;
  return "Check official call";
}

function classifyTrack(params: {
  title: string;
  funder: string;
  region: ResearchRegion;
  cfdas?: string[];
}): ResearchTrack {
  const text = `${params.title} ${params.funder}`.toLowerCase();
  if (
    /fellowship|postdoc|doctoral|phd|f31|f32|f99|k99|t32|grfp|msca|marie.*curie|predoctoral|training grant|career award|scholar/i.test(
      text
    )
  ) {
    return "PhD & Postdoc Fellowships";
  }
  if (
    /nih|national institutes of health|clinical|biomedical|cancer|health|medical|disease|genomic|neuro|mrc|nursing/i.test(
      text
    ) ||
    params.cfdas?.some((c) => c.startsWith("93."))
  ) {
    return "Biomedical & Health Research";
  }
  if (
    /climate|energy|agricult|usda|nifa|doe|arpe|solar|environment|ecolog|water|clean|nerc|food/i.test(
      text
    ) ||
    params.cfdas?.some((c) => c.startsWith("10.") || c.startsWith("81."))
  ) {
    return "Climate, Agriculture & Energy";
  }
  if (
    /humanities|arts|neh|nea|ahrc|erasmus|social science|history|culture|education|museum/i.test(
      text
    ) ||
    params.cfdas?.some((c) => c.startsWith("45."))
  ) {
    return "Arts, Humanities & Social Science";
  }
  if (
    /nsf|nasa|epsrc|digital|quantum|cyber|ai |artificial intelligence|engineering|robot|computing|semiconductor|stfc/i.test(
      text
    ) ||
    params.cfdas?.some((c) => c.startsWith("47.") || c.startsWith("43."))
  ) {
    return "STEM, AI & Engineering";
  }
  if (params.region === "EU" || params.region === "UK" || /erc|horizon/i.test(text)) {
    return "International Research Collaboration";
  }
  return "University & Faculty Grants";
}

function classifyScope(
  title: string,
  eligibilityIds?: string[]
): ResearchApplicantScope {
  const lower = title.toLowerCase();
  if (
    /fellowship|postdoc|doctoral|phd|individual|student|f31|f32|k99|grfp|career/i.test(
      lower
    ) ||
    eligibilityIds?.includes("21")
  ) {
    return "PhD, Postdocs & Individuals";
  }
  if (/consort|multi-country|partnership|network|center|lab|institute/i.test(lower)) {
    return "Research Labs & Consortia";
  }
  return "Universities & Colleges";
}

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .trim();
}

function extractXmlTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "i");
  const match = block.match(re);
  return match?.[1] ? decodeXmlEntities(match[1]) : "";
}

/* -------------------------------------------------------------------------- */
/* Source 1: Grants.gov Active Research, Higher-Ed & PhD / Fellowship FOAs    */
/* -------------------------------------------------------------------------- */

interface GrantsSearchHit {
  id: string;
  number?: string;
  title?: string;
  agency?: string;
  agencyCode?: string;
  openDate?: string;
  closeDate?: string;
  oppStatus?: string;
  cfdaList?: string[];
}

interface GrantsSearchRes {
  data?: { hitCount?: number; oppHits?: GrantsSearchHit[] };
}

interface GrantsDetailRes {
  data?: {
    synopsis?: {
      synopsisDesc?: string;
      awardCeiling?: string | number;
      awardFloor?: string | number;
      agencyContactEmail?: string;
      applicantTypes?: Array<{ id?: string; description?: string }>;
    };
    forecast?: {
      forecastDesc?: string;
      awardCeiling?: string | number;
      awardFloor?: string | number;
      agencyContactEmail?: string;
      applicantTypes?: Array<{ id?: string; description?: string }>;
    };
  };
}

async function fetchAllGrantsGovPages(
  bodyBase: Record<string, unknown>,
  errors: string[]
): Promise<GrantsSearchHit[]> {
  const collected: GrantsSearchHit[] = [];
  const rows = 250;
  let startRecordNum = 0;
  let totalHits = Infinity;

  while (startRecordNum < totalHits && startRecordNum < 2500) {
    try {
      const res = await fetchJsonWithRetry<GrantsSearchRes>(
        GRANTS_GOV_SEARCH_URL,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...bodyBase,
            rows,
            startRecordNum,
          }),
          delayAfterMs: 180,
          timeoutMs: 20000,
        }
      );
      const hits = res?.data?.oppHits ?? [];
      totalHits = Number(res?.data?.hitCount ?? hits.length);
      collected.push(...hits);
      if (hits.length < rows) break;
      startRecordNum += rows;
    } catch (err) {
      errors.push(
        `Grants.gov search batch@${startRecordNum}: ${
          err instanceof Error ? err.message : "failed"
        }`
      );
      break;
    }
  }

  return collected;
}

async function pullActiveGrantsGovResearch(
  todayUtc: Date,
  existingKeysWithOverview: Set<string>,
  errors: string[]
): Promise<ResearchUpsertRecord[]> {
  // Query both Higher-Ed/Individual eligibility AND core research agencies so zero active call is missed
  const [byEligibility, byAgency] = await Promise.all([
    fetchAllGrantsGovPages(
      { oppStatuses: "posted|forecasted", eligibilities: "06|20|21" },
      errors
    ),
    fetchAllGrantsGovPages(
      { oppStatuses: "posted|forecasted", agencies: RESEARCH_AGENCY_CODES },
      errors
    ),
  ]);

  const deduped = new Map<string, GrantsSearchHit>();
  for (const h of [...byEligibility, ...byAgency]) {
    if (h?.id && h?.title) {
      deduped.set(String(h.id), h);
    }
  }

  const activeHits: Array<{
    hit: GrantsSearchHit;
    externalKey: string;
    openDate: Date | null;
    deadlineDate: Date | null;
  }> = [];

  for (const hit of deduped.values()) {
    const deadlineDate = parseDateSafe(hit.closeDate);
    if (!isActiveDeadline(deadlineDate, todayUtc)) continue;

    // For agency-wide sweep that lacks explicit Higher-Ed tag, ensure research/academic relevance for DOD/EPA/DOC/ED
    const agencyCode = String(hit.agencyCode ?? "").toUpperCase();
    const text = `${hit.title ?? ""} ${hit.agency ?? ""}`;
    const isCoreScienceAgency = /^(HHS-NIH|NSF|NASA|DOE|USDA-NIFA|NEH|NEA)/i.test(
      agencyCode
    );
    const hasResearchKeyword =
      /research|fellowship|university|college|doctoral|phd|postdoc|grant|science|academic|scholar|training|innovation|sbir|sttr|laboratory/i.test(
        text
      );
    if (!isCoreScienceAgency && !hasResearchKeyword && !byEligibility.some((x) => x.id === hit.id)) {
      continue;
    }

    activeHits.push({
      hit,
      externalKey: `grants_gov:${hit.id}`,
      openDate: parseDateSafe(hit.openDate),
      deadlineDate,
    });
  }

  // Enrich newly discovered grants (capped per sync run for predictable runtime)
  const detailMap = new Map<string, GrantsDetailRes["data"]>();
  const needsEnrich = activeHits
    .filter((item) => !existingKeysWithOverview.has(item.externalKey))
    .slice(0, 200);

  const CONCURRENCY = 8;
  for (let i = 0; i < needsEnrich.length; i += CONCURRENCY) {
    const chunk = needsEnrich.slice(i, i + CONCURRENCY);
    await Promise.all(
      chunk.map(async ({ hit }) => {
        try {
          const detail = await fetchJsonWithRetry<GrantsDetailRes>(
            GRANTS_GOV_DETAIL_URL,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ opportunityId: Number(hit.id) }),
              delayAfterMs: 80,
              timeoutMs: 12000,
            }
          );
          if (detail?.data) {
            detailMap.set(String(hit.id), detail.data);
          }
        } catch {
          // Non-fatal: keep base listing fields cleanly
        }
      })
    );
  }

  return activeHits.map(({ hit, externalKey, openDate, deadlineDate }) => {
    const detail = detailMap.get(String(hit.id));
    const syn = detail?.synopsis ?? detail?.forecast;
    const floor = parseMoneyVal(syn?.awardFloor);
    const ceiling = parseMoneyVal(syn?.awardCeiling);
    const rawDesc =
      (detail?.synopsis?.synopsisDesc || detail?.forecast?.forecastDesc) ?? "";
    const cleanTitle = ensureLeadingCap(
      smartTitleCase(scrubJunkString(hit.title) || String(hit.title))
    );
    const funder =
      scrubJunkString(hit.agency) || hit.agencyCode || "US Federal Agency";
    const eligibilityIds = (syn?.applicantTypes ?? [])
      .map((a) => String(a.id ?? ""))
      .filter(Boolean);
    const overview = rawDesc
      ? (sanitizeHtmlToText(rawDesc) ?? "").slice(0, 1180)
      : `${cleanTitle} — open ${
          hit.oppStatus === "forecasted" ? "forecasted" : "active"
        } federal funding opportunity administered by ${funder}.`;

    return {
      externalKey,
      opportunityNumber: scrubJunkString(hit.number) || String(hit.id),
      title: cleanTitle,
      slug: buildStableSlug(cleanTitle, externalKey),
      overview,
      funder,
      programTrack: classifyTrack({
        title: cleanTitle,
        funder,
        region: "US",
        cfdas: hit.cfdaList,
      }),
      applicantScope: classifyScope(cleanTitle, eligibilityIds),
      region: "US",
      opportunityStatus:
        hit.oppStatus === "forecasted" ? "forecasted" : "open",
      awardCeilingUsd: ceiling,
      awardFloorUsd: floor,
      awardDisplay: formatAwardDisplay(floor, ceiling),
      openDate,
      deadlineDate,
      contactEmail: scrubJunkString(syn?.agencyContactEmail) || "",
      officialUrl: `https://www.grants.gov/search-results-detail/${encodeURIComponent(
        String(hit.id)
      )}`,
      sourceKey: "grants_gov_research",
      sourceLabel: "US Federal Research",
      hasFreshDetails: Boolean(detail),
    };
  });
}

/* -------------------------------------------------------------------------- */
/* Source 2: EU SEDIA Funding & Tenders API (Horizon, ERC, MSCA PhD, Digital) */
/* -------------------------------------------------------------------------- */

interface EuSediaResult {
  reference?: string;
  url?: string;
  title?: string;
  summary?: string;
  metadata?: {
    title?: string[];
    callTitle?: string[];
    identifier?: string[];
    status?: string[];
    startDate?: string[];
    deadlineDate?: string[];
    descriptionByte?: string[];
    frameworkProgramme?: string[];
  };
}

interface EuSediaResponse {
  totalResults?: number;
  results?: EuSediaResult[];
}

async function pullActiveEuSedia(
  todayUtc: Date,
  errors: string[]
): Promise<ResearchUpsertRecord[]> {
  const out: ResearchUpsertRecord[] = [];
  const pageSize = 100;
  let pageNumber = 1;
  let totalResults = Infinity;

  while ((pageNumber - 1) * pageSize < totalResults && pageNumber <= 15) {
    try {
      const fd = new FormData();
      fd.append(
        "query",
        new Blob(
          [
            JSON.stringify({
              bool: {
                must: [
                  { terms: { type: ["1", "2"] } },
                  { terms: { status: ["31094501", "31094502"] } },
                ],
              },
            }),
          ],
          { type: "application/json" }
        )
      );
      fd.append(
        "languages",
        new Blob([JSON.stringify(["en"])], { type: "application/json" })
      );

      const res = await fetch(
        `${EU_SEDIA_SEARCH_URL}&pageSize=${pageSize}&pageNumber=${pageNumber}`,
        {
          method: "POST",
          body: fd,
          headers: { "User-Agent": "GrabGrantBot/1.0 (+https://grabgrant.com)" },
          signal: AbortSignal.timeout(20000),
        }
      );
      if (!res.ok) {
        errors.push(`EU SEDIA page ${pageNumber} returned HTTP ${res.status}`);
        break;
      }
      const data = (await res.json()) as EuSediaResponse;
      totalResults = Number(data.totalResults ?? 0);
      const batch = data.results ?? [];
      if (batch.length === 0) break;

      for (const r of batch) {
        const ref = r.reference?.trim();
        const url = r.url?.trim();
        if (!ref || !url) continue;

        // Pick latest upcoming deadline in deadlineDate array
        const parsedDeadlines = (r.metadata?.deadlineDate ?? [])
          .map((d) => parseDateSafe(d))
          .filter((d): d is Date => Boolean(d))
          .sort((a, b) => b.getTime() - a.getTime());

        const latestDeadline = parsedDeadlines[0] ?? null;
        if (!isActiveDeadline(latestDeadline, todayUtc)) continue;

        const rawTitle =
          r.metadata?.title?.[0] ||
          r.metadata?.callTitle?.[0] ||
          r.title ||
          r.summary ||
          "European Commission Research Call";
        const cleanTitle = ensureLeadingCap(
          smartTitleCase(scrubJunkString(rawTitle) || rawTitle)
        ).slice(0, 220);

        const identifier =
          r.metadata?.identifier?.[0] || ref;
        const callName = r.metadata?.callTitle?.[0] || "";
        const descHtml = r.metadata?.descriptionByte?.[0] || "";
        const overview = descHtml
          ? (sanitizeHtmlToText(descHtml) ?? "").slice(0, 1180)
          : `${cleanTitle}${callName ? ` (${callName})` : ""} — European Commission funding call.`;

        const statusCode = r.metadata?.status?.[0];
        const oppStatus: "open" | "forecasted" =
          statusCode === "31094501" ? "forecasted" : "open";

        const isHorizon =
          ref.includes("TOPICS") ||
          /horizon|erc|msca|marie|erasmus|research|fellow/i.test(
            `${cleanTitle} ${identifier} ${callName}`
          );
        const funder = isHorizon
          ? "European Commission (Horizon Europe / EU Grants)"
          : "European Commission";

        const externalKey = `eu_sedia:${ref}`;
        out.push({
          externalKey,
          opportunityNumber: identifier.slice(0, 80),
          title: cleanTitle,
          slug: buildStableSlug(cleanTitle, externalKey),
          overview,
          funder,
          programTrack: classifyTrack({
            title: `${cleanTitle} ${identifier}`,
            funder,
            region: "EU",
          }),
          applicantScope: classifyScope(`${cleanTitle} ${identifier}`),
          region: "EU",
          opportunityStatus: oppStatus,
          awardCeilingUsd: null,
          awardFloorUsd: null,
          awardDisplay: "See official EC call budget",
          openDate: parseDateSafe(r.metadata?.startDate?.[0]),
          deadlineDate: latestDeadline,
          contactEmail: "",
          officialUrl: url,
          sourceKey: "eu_sedia",
          sourceLabel: "EU / Horizon Call",
          hasFreshDetails: true,
        });
      }

      if (batch.length < pageSize) break;
      pageNumber += 1;
    } catch (err) {
      errors.push(
        `EU SEDIA page ${pageNumber}: ${
          err instanceof Error ? err.message : "failed"
        }`
      );
      break;
    }
  }

  return out;
}

/* -------------------------------------------------------------------------- */
/* Source 3: UKRI Open Funding Opportunities RSS (All Active Pages)           */
/* -------------------------------------------------------------------------- */

async function pullActiveUkriCalls(
  errors: string[]
): Promise<ResearchUpsertRecord[]> {
  const out: ResearchUpsertRecord[] = [];
  const seenUrls = new Set<string>();

  for (let page = 1; page <= 16; page += 1) {
    try {
      const feedUrl =
        page === 1 ? UKRI_RSS_BASE_URL : `${UKRI_RSS_BASE_URL}&paged=${page}`;
      const res = await fetch(feedUrl, {
        headers: { "User-Agent": "GrabGrantBot/1.0 (+https://grabgrant.com)" },
        signal: AbortSignal.timeout(15000),
      });
      if (res.status === 404) break;
      if (!res.ok) {
        errors.push(`UKRI RSS page ${page} returned HTTP ${res.status}`);
        break;
      }
      const xml = await res.text();
      const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
      if (items.length === 0) break;

      for (const block of items) {
        const title = extractXmlTag(block, "title");
        const link = extractXmlTag(block, "link");
        if (!title || !link || seenUrls.has(link)) continue;
        seenUrls.add(link);

        const council =
          extractXmlTag(block, "category") || "UK Research and Innovation";
        const descRaw = extractXmlTag(block, "description");
        const descClean = (descRaw ? sanitizeHtmlToText(descRaw) : "") ?? "";
        const pubDate = parseDateSafe(extractXmlTag(block, "pubDate"));
        const slugPart =
          link
            .replace(/\/+$/, "")
            .split("/")
            .pop()
            ?.slice(0, 60) || createHash("sha1").update(link).digest("hex").slice(0, 12);

        const funder = council.includes("UKRI")
          ? council
          : `UKRI · ${council}`;
        const externalKey = `ukri:${slugPart}`;

        out.push({
          externalKey,
          opportunityNumber: slugPart.toUpperCase().slice(0, 40),
          title: ensureLeadingCap(title).slice(0, 220),
          slug: buildStableSlug(title, externalKey),
          overview:
            descClean.length > 25
              ? descClean.slice(0, 1180)
              : `${title} — open UKRI research funding opportunity (${council}). Visit the official UKRI page for closing date, award size, and eligibility details.`,
          funder,
          programTrack: classifyTrack({ title, funder, region: "UK" }),
          applicantScope: classifyScope(title),
          region: "UK",
          opportunityStatus: "open",
          awardCeilingUsd: null,
          awardFloorUsd: null,
          awardDisplay: "See official UKRI call",
          openDate: pubDate,
          deadlineDate: null,
          contactEmail: "",
          officialUrl: link,
          sourceKey: "ukri_rss",
          sourceLabel: "UKRI Research",
          hasFreshDetails: true,
        });
      }
    } catch (err) {
      errors.push(
        `UKRI page ${page}: ${err instanceof Error ? err.message : "failed"}`
      );
      break;
    }
  }

  return out;
}

/* -------------------------------------------------------------------------- */
/* Source 4: NSF Active Funding RSS (Direct NSF Programs & Dear Colleague)    */
/* -------------------------------------------------------------------------- */

async function pullActiveNsfRss(
  existingTitlesLower: Set<string>,
  errors: string[]
): Promise<ResearchUpsertRecord[]> {
  const out: ResearchUpsertRecord[] = [];
  try {
    const res = await fetch(NSF_FUNDING_RSS_URL, {
      headers: { "User-Agent": "GrabGrantBot/1.0 (+https://grabgrant.com)" },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
      errors.push(`NSF RSS returned HTTP ${res.status}`);
      return out;
    }
    const xml = await res.text();
    const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];

    for (const block of items) {
      const title = extractXmlTag(block, "title");
      const link = extractXmlTag(block, "link");
      if (!title || !link) continue;

      // Avoid duplicating NSF calls already pulled with full Grants.gov metadata
      if (existingTitlesLower.has(title.toLowerCase())) continue;

      const descRaw = extractXmlTag(block, "description");
      const descClean = (descRaw ? sanitizeHtmlToText(descRaw) : "") ?? "";
      const pubDate = parseDateSafe(extractXmlTag(block, "pubDate"));
      const slugId =
        link
          .replace(/\/+$/, "")
          .split("/")
          .pop()
          ?.slice(0, 48) || createHash("sha1").update(link).digest("hex").slice(0, 12);
      const externalKey = `nsf_rss:${slugId}`;

      out.push({
        externalKey,
        opportunityNumber: slugId.toUpperCase().slice(0, 40),
        title: ensureLeadingCap(title).slice(0, 220),
        slug: buildStableSlug(title, externalKey),
        overview:
          descClean.slice(0, 1180) ||
          `${title} — active U.S. National Science Foundation funding program.`,
        funder: "U.S. National Science Foundation (NSF)",
        programTrack: classifyTrack({ title, funder: "NSF", region: "US" }),
        applicantScope: classifyScope(title),
        region: "US",
        opportunityStatus: "open",
        awardCeilingUsd: null,
        awardFloorUsd: null,
        awardDisplay: "See NSF solicitation",
        openDate: pubDate,
        deadlineDate: null,
        contactEmail: "",
        officialUrl: link,
        sourceKey: "nsf_rss",
        sourceLabel: "NSF Funding",
        hasFreshDetails: true,
      });
    }
  } catch (err) {
    errors.push(
      `NSF RSS: ${err instanceof Error ? err.message : "failed"}`
    );
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/* Orchestrator: Full Active-Only Research Sync + Expired Cleanup             */
/* -------------------------------------------------------------------------- */

export async function syncActiveResearchOpportunities(options?: {
  dryRun?: boolean;
}): Promise<ResearchSyncResult> {
  const dryRun = Boolean(options?.dryRun);
  const startedAt = Date.now();
  await connectToDatabase();

  // Check active lock
  const now = new Date();
  const activeRun = await IngestionRunModel.findOne({
    sourceKey: ADMIN_RESEARCH_SOURCE_KEY,
    status: "running",
    dryRun: false,
    lockExpiresAt: { $gt: now },
  }).lean();

  if (activeRun) {
    return {
      dryRun,
      skippedAlreadyRunning: true,
      totalFetched: 0,
      activeKept: 0,
      insertedCount: 0,
      updatedCount: 0,
      closedRemovedCount: 0,
      breakdown: { grantsGov: 0, euSedia: 0, ukri: 0, nsfRss: 0 },
      durationMs: Date.now() - startedAt,
      errors: [],
    };
  }

  const runLog = !dryRun
    ? await IngestionRunModel.create({
        runId: `res_${Date.now()}_${createHash("sha1")
          .update(String(Math.random()))
          .digest("hex")
          .slice(0, 6)}`,
        sourceKey: ADMIN_RESEARCH_SOURCE_KEY,
        category: "research_academic",
        dryRun: false,
        startedAt: now,
        lockExpiresAt: new Date(now.getTime() + 20 * 60 * 1000),
        status: "running",
      })
    : null;

  const errors: string[] = [];
  const todayUtc = startOfTodayUtc();

  try {
    // Identify already-enriched Grants.gov keys so repeat syncs skip re-fetching them AND never overwrite their details
    const existingRows = await ResearchOpportunityModel.find({
      sourceKey: "grants_gov_research",
      detailEnriched: true,
    })
      .select("externalKey")
      .lean();
    const existingKeysWithOverview = new Set(
      existingRows.map((r) => String(r.externalKey))
    );

    const [ggItems, euItems, ukriItems] = await Promise.all([
      pullActiveGrantsGovResearch(todayUtc, existingKeysWithOverview, errors),
      pullActiveEuSedia(todayUtc, errors),
      pullActiveUkriCalls(errors),
    ]);

    const existingTitlesLower = new Set(
      ggItems.map((i) => i.title.toLowerCase())
    );
    const nsfItems = await pullActiveNsfRss(existingTitlesLower, errors);

    const allActive = [...ggItems, ...euItems, ...ukriItems, ...nsfItems];

    let insertedCount = 0;
    let updatedCount = 0;
    let closedRemovedCount = 0;

    if (!dryRun) {
      const BATCH_SIZE = 300;
      const now = new Date();
      const seenKeys = new Set<string>();

      for (let i = 0; i < allActive.length; i += BATCH_SIZE) {
        const batch = allActive.slice(i, i + BATCH_SIZE);
        const ops = batch.map((rec) => {
          seenKeys.add(rec.externalKey);
          const sortAt = rec.deadlineDate ?? ROLLING_DEADLINE_SENTINEL;
          const alwaysSet: Record<string, unknown> = {
            opportunityNumber: rec.opportunityNumber,
            title: rec.title,
            funder: rec.funder,
            programTrack: rec.programTrack,
            applicantScope: rec.applicantScope,
            region: rec.region,
            opportunityStatus: rec.opportunityStatus,
            openDate: rec.openDate,
            deadlineDate: rec.deadlineDate,
            deadlineSortAt: sortAt,
            officialUrl: rec.officialUrl,
            sourceKey: rec.sourceKey,
            sourceLabel: rec.sourceLabel,
            lastSyncedAt: now,
          };
          const onInsertOnly: Record<string, unknown> = {
            externalKey: rec.externalKey,
            slug: rec.slug,
          };

          if (rec.hasFreshDetails) {
            alwaysSet.overview = rec.overview;
            alwaysSet.awardCeilingUsd = rec.awardCeilingUsd;
            alwaysSet.awardFloorUsd = rec.awardFloorUsd;
            alwaysSet.awardDisplay = rec.awardDisplay;
            alwaysSet.contactEmail = rec.contactEmail;
            alwaysSet.detailEnriched = true;
          } else {
            onInsertOnly.overview = rec.overview;
            onInsertOnly.awardCeilingUsd = rec.awardCeilingUsd;
            onInsertOnly.awardFloorUsd = rec.awardFloorUsd;
            onInsertOnly.awardDisplay = rec.awardDisplay;
            onInsertOnly.contactEmail = rec.contactEmail;
            onInsertOnly.detailEnriched = false;
          }

          return {
            updateOne: {
              filter: { externalKey: rec.externalKey },
              update: {
                $set: alwaysSet,
                $setOnInsert: onInsertOnly,
              },
              upsert: true,
            },
          };
        });
        const res = await ResearchOpportunityModel.bulkWrite(ops, {
          ordered: false,
        });
        insertedCount += res.upsertedCount ?? 0;
        updatedCount += res.modifiedCount ?? 0;
      }

      // Self-heal any retained rows from temporarily skipped feeds that lack deadlineSortAt
      const missingSortRows = await ResearchOpportunityModel.find({
        $or: [{ deadlineSortAt: { $exists: false } }, { deadlineSortAt: null }],
      })
        .select("_id deadlineDate")
        .lean();
      if (missingSortRows.length > 0) {
        await ResearchOpportunityModel.bulkWrite(
          missingSortRows.map((row) => ({
            updateOne: {
              filter: { _id: row._id },
              update: {
                $set: {
                  deadlineSortAt:
                    row.deadlineDate ?? ROLLING_DEADLINE_SENTINEL,
                },
              },
            },
          })),
          { ordered: false }
        );
      }

      // Strictly remove expired deadlines across all sources, and remove stale records
      // per-source ONLY when that specific upstream source returned active data
      const delExpired = await ResearchOpportunityModel.deleteMany({
        deadlineDate: { $ne: null, $lt: todayUtc },
      });
      closedRemovedCount += delExpired.deletedCount ?? 0;

      const sourceGroups: Array<{ key: string; records: ResearchUpsertRecord[] }> = [
        { key: "grants_gov_research", records: ggItems },
        { key: "eu_sedia", records: euItems },
        { key: "ukri_rss", records: ukriItems },
        { key: "nsf_rss", records: nsfItems },
      ];
      for (const grp of sourceGroups) {
        if (grp.records.length === 0) continue;
        const grpKeys = grp.records.map((r) => r.externalKey);
        const delStale = await ResearchOpportunityModel.deleteMany({
          sourceKey: grp.key,
          externalKey: { $nin: grpKeys },
        });
        closedRemovedCount += delStale.deletedCount ?? 0;
      }

      invalidateResearchQueryCaches();

      if (runLog) {
        await IngestionRunModel.updateOne(
          { _id: runLog._id },
          {
            $set: {
              status: "completed",
              finishedAt: new Date(),
              fetchedCount: allActive.length,
              insertedCount,
              updatedCount,
              quarantinedCount: errors.length,
              quarantineErrors: errors.slice(0, 10).map((msg, idx) => ({
                externalId: `err-${idx + 1}`,
                fieldPath: "source",
                reason: msg,
              })),
            },
          }
        );
      }
    }

    return {
      dryRun,
      totalFetched: allActive.length,
      activeKept: allActive.length,
      insertedCount,
      updatedCount,
      closedRemovedCount,
      breakdown: {
        grantsGov: ggItems.length,
        euSedia: euItems.length,
        ukri: ukriItems.length,
        nsfRss: nsfItems.length,
      },
      durationMs: Date.now() - startedAt,
      errors,
    };
  } catch (err) {
    if (runLog) {
      await IngestionRunModel.updateOne(
        { _id: runLog._id },
        {
          $set: {
            status: "failed",
            finishedAt: new Date(),
            quarantineErrors: [
              {
                externalId: "fatal",
                fieldPath: "syncActiveResearchOpportunities",
                reason:
                  err instanceof Error ? err.message : "Research sync failed",
              },
            ],
          },
        }
      );
    }
    throw err;
  }
}
