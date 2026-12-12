import { createHash } from "node:crypto";
import { connectToDatabase } from "@/lib/db/mongodb";
import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import {
  sanitizeHtmlToText,
  scrubJunkString,
  smartTitleCase,
  toSlug,
} from "@/lib/validation/sanitize-html";
import {
  GlobalFundingOpportunityModel,
  type GlobalFundingRegion,
  type GlobalFundingSector,
  type GlobalFundingType,
} from "@/models/GlobalFundingOpportunity";
import { IngestionRunModel } from "@/models/IngestionRun";
import { invalidateGlobalFundingQueryCaches } from "@/services/global-funding/global-funding-query.service";

const ADMIN_GF_SOURCE_KEY = "global_funding_active_sync";
const WB_PROCNOTICES_URL = "https://search.worldbank.org/api/v2/procnotices";
const WB_PROJECTS_URL = "https://search.worldbank.org/api/v2/projects";
const IDB_CKAN_SQL_URL =
  "https://data.iadb.org/api/3/action/datastore_search_sql";
const IDB_RESOURCE_ID = "814b7b54-477a-4c25-b3bf-6be05412069d";
const EU_TED_SEARCH_URL = "https://api.ted.europa.eu/v3/notices/search";

interface GlobalFundingUpsertRecord {
  externalKey: string;
  referenceNumber: string;
  title: string;
  slug: string;
  overview: string;
  institution: string;
  fundingType: GlobalFundingType;
  sector: GlobalFundingSector;
  region: GlobalFundingRegion;
  country: string;
  fundingStatus: "open" | "pipeline";
  amountUsd: number | null;
  amountDisplay: string;
  publishedDate: Date | null;
  deadlineDate: Date | null;
  contactName: string;
  contactEmail: string;
  officialUrl: string;
  sourceKey: string;
  sourceLabel: string;
}

export interface GlobalFundingSyncResult {
  dryRun: boolean;
  skippedAlreadyRunning?: boolean;
  totalFetched: number;
  activeKept: number;
  insertedCount: number;
  updatedCount: number;
  closedRemovedCount: number;
  breakdown: {
    wbProcNotices: number;
    wbGrants: number;
    idbGrants: number;
    euTed: number;
  };
  durationMs: number;
  errors: string[];
}

const ROLLING_DEADLINE_SENTINEL = new Date("2099-12-31T23:59:59.000Z");

function ensureLeadingCap(str: string): string {
  const s = str.trim();
  if (!s) return s;
  return /^[a-z]/.test(s) ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

function buildStableSlug(title: string, externalKey: string): string {
  const base =
    toSlug(title).slice(0, 72).replace(/-+$/g, "") || "global-funding";
  const hash = createHash("sha1")
    .update(externalKey)
    .digest("hex")
    .slice(0, 8);
  return `${base}-${hash}`;
}

function startOfTodayUtc(): Date {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );
}

function parseDateSafe(raw: string | null | undefined): Date | null {
  if (!raw || !raw.trim()) return null;
  const cleaned = raw.trim().replace(/\.\d+$/, "");
  const d = new Date(cleaned);
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatUsdCompact(amount: number | null): string {
  if (amount == null || !Number.isFinite(amount) || amount <= 0) {
    return "Check official notice";
  }
  if (amount >= 1_000_000_000) {
    return `$${(amount / 1_000_000_000).toFixed(2)}B`;
  }
  if (amount >= 1_000_000) {
    return `$${(amount / 1_000_000).toFixed(2)}M`;
  }
  if (amount >= 1_000) {
    return `$${Math.round(amount).toLocaleString("en-US")}`;
  }
  return `$${amount.toLocaleString("en-US")}`;
}

function classifySector(text: string): GlobalFundingSector {
  const s = text.toLowerCase();
  if (
    /climate|solar|wind|energy|power|grid|carbon|emission|forest|environment|renewable|biodiversity|green/.test(
      s
    )
  ) {
    return "Climate, Energy & Environment";
  }
  if (
    /road|bridge|transport|rail|port|airport|urban|housing|building|construction|highway|metro|municipal/.test(
      s
    )
  ) {
    return "Infrastructure, Transport & Urban";
  }
  if (
    /health|medical|hospital|vaccine|nutrition|social protection|clinic|disease|sanitation|maternal|pandemic/.test(
      s
    )
  ) {
    return "Health, Nutrition & Social Protection";
  }
  if (
    /education|school|university|skill|training|governance|justice|public sector|tax|customs|court/.test(
      s
    )
  ) {
    return "Education, Skills & Governance";
  }
  if (
    /agricult|farm|food|irrigat|water|watershed|fishery|rural|livestock|crop|drainage/.test(
      s
    )
  ) {
    return "Agriculture, Water & Food Security";
  }
  if (
    /finance|bank|sme|msme|trade|export|digital|ict|software|telecom|cyber|fintech|broadband|private sector/.test(
      s
    )
  ) {
    return "Finance, Private Sector & Digital";
  }
  return "Consulting & Technical Assistance";
}

function classifyRegionFromText(text: string): GlobalFundingRegion {
  const s = text.toLowerCase();
  if (
    /latin america|caribbean|argentina|brazil|colombia|chile|peru|mexico|ecuador|bolivia|paraguay|uruguay|guatemala|honduras|nicaragua|costa rica|panama|jamaica|haiti|dominican|bahamas|barbados|guyana|suriname|belize|el salvador/.test(
      s
    )
  ) {
    return "Latin America & Caribbean";
  }
  if (
    /africa|kenya|nigeria|ethiopia|ghana|tanzania|uganda|rwanda|mozambique|senegal|zambia|malawi|madagascar|cameroon|ivory coast|cote d'ivoire|angola|zimbabwe|botswana|namibia|mali|niger|benin|togo|burkina|somalia|sudan|congo|drc|mauritius|seychelles|eswatini|lesotho/.test(
      s
    )
  ) {
    return "Africa";
  }
  if (
    /asia|pacific|india|indonesia|vietnam|philippines|bangladesh|pakistan|nepal|sri lanka|cambodia|laos|myanmar|thailand|malaysia|china|mongolia|papua|fiji|samoo?a|tonga|vanuatu|solomon|bhutan|maldives/.test(
      s
    )
  ) {
    return "Asia & Pacific";
  }
  if (
    /europe|central asia|ukraine|uzbekistan|kazakhstan|kyrgyz|tajik|georgia|armenia|azerbaijan|moldova|serbia|albania|bosnia|montenegro|kosovo|romania|bulgaria|poland|estonia|latvia|lithuania|germany|france|italy|spain|portugal|netherlands|belgium|sweden|finland|denmark|austria|greece|czech|slovakia|hungary|croatia|slovenia|ireland|turkey|turkiye/.test(
      s
    )
  ) {
    return "Europe & Central Asia";
  }
  if (
    /middle east|north africa|mena|egypt|morocco|tunisia|jordan|lebanon|iraq|yemen|west bank|gaza|palestine|djibouti|oman|saudi/.test(
      s
    )
  ) {
    return "Middle East & North Africa";
  }
  return "Global / Multi-Region";
}

const ISO3_COUNTRY_MAP: Record<string, string> = {
  EST: "Estonia",
  DEU: "Germany",
  FRA: "France",
  ITA: "Italy",
  ESP: "Spain",
  POL: "Poland",
  NLD: "Netherlands",
  BEL: "Belgium",
  SWE: "Sweden",
  FIN: "Finland",
  DNK: "Denmark",
  AUT: "Austria",
  PRT: "Portugal",
  GRC: "Greece",
  CZE: "Czechia",
  ROU: "Romania",
  BGR: "Bulgaria",
  HUN: "Hungary",
  SVK: "Slovakia",
  HRV: "Croatia",
  SVN: "Slovenia",
  LTU: "Lithuania",
  LVA: "Latvia",
  IRL: "Ireland",
  LUX: "Luxembourg",
  MLT: "Malta",
  CYP: "Cyprus",
  NOR: "Norway",
  CHE: "Switzerland",
  ISL: "Iceland",
};

/* -------------------------------------------------------------------------- */
/* Source 1: World Bank Open Procurement Notices (Active Future Deadlines)     */
/* -------------------------------------------------------------------------- */

interface WbProcNotice {
  id?: string;
  notice_type?: string;
  noticedate?: string;
  notice_lang_name?: string;
  notice_status?: string;
  submission_deadline_date?: string;
  project_ctry_name?: string;
  project_id?: string;
  project_name?: string;
  bid_reference_no?: string;
  bid_description?: string;
  procurement_method_name?: string;
  contact_email?: string;
  contact_name?: string;
  contact_organization?: string;
  notice_text?: string;
}

interface WbProcResponse {
  procnotices?: WbProcNotice[];
}

async function pullWorldBankProcNotices(
  todayUtc: Date,
  errors: string[]
): Promise<GlobalFundingUpsertRecord[]> {
  const out: GlobalFundingUpsertRecord[] = [];
  const seen = new Set<string>();
  const rows = 100;

  // srt=submission_deadline_date desc brings furthest/active deadlines to top; stop once a page has 0 future items
  for (let page = 0; page < 6; page += 1) {
    const os = page * rows;
    try {
      const res = await fetchJsonWithRetry<WbProcResponse>(
        `${WB_PROCNOTICES_URL}?format=json&rows=${rows}&os=${os}&apilang=en&srt=submission_deadline_date%20desc`,
        { timeoutMs: 14000, retries: 1, delayAfterMs: 100 }
      );
      const list = res.procnotices ?? [];
      if (list.length === 0) break;

      let activeOnPage = 0;
      for (const n of list) {
        const id = n.id?.trim();
        if (!id || seen.has(id)) continue;

        const noticeType = scrubJunkString(n.notice_type) || "";
        if (/award|cancel/i.test(noticeType)) continue;

        const deadlineDate = parseDateSafe(n.submission_deadline_date);
        if (!deadlineDate || deadlineDate.getTime() < todayUtc.getTime()) {
          continue;
        }
        activeOnPage += 1;
        seen.add(id);

        const rawTitle =
          scrubJunkString(n.bid_description) ||
          scrubJunkString(n.project_name) ||
          `World Bank ${noticeType || "Procurement Notice"} ${id}`;
        const title = ensureLeadingCap(smartTitleCase(rawTitle)).slice(0, 220);
        const country = scrubJunkString(n.project_ctry_name) || "Global";
        const projectName = scrubJunkString(n.project_name) || "";
        const methodName = scrubJunkString(n.procurement_method_name) || "";
        const noticeBody = n.notice_text
          ? (sanitizeHtmlToText(n.notice_text) ?? "")
          : "";

        const summaryPrefix = [
          noticeType,
          methodName ? `(${methodName})` : "",
          projectName ? `Project: ${projectName}.` : "",
        ]
          .filter(Boolean)
          .join(" ");

        const overview = (
          noticeBody.length > 40
            ? `${summaryPrefix ? `${summaryPrefix} — ` : ""}${noticeBody}`
            : `${summaryPrefix} Open procurement call in ${country}. View full bidding terms and submission requirements on the official notice page.`
        ).slice(0, 1080);

        const externalKey = `wb_proc:${id}`;
        const contactOrg = scrubJunkString(n.contact_organization) || "";
        const contactName =
          [scrubJunkString(n.contact_name), contactOrg]
            .filter(Boolean)
            .join(" · ")
            .slice(0, 140);

        out.push({
          externalKey,
          referenceNumber:
            scrubJunkString(n.bid_reference_no) || n.project_id || id,
          title,
          slug: buildStableSlug(title, externalKey),
          overview,
          institution: "World Bank",
          fundingType: "Open Procurement / Consulting",
          sector: classifySector(`${title} ${projectName} ${overview}`),
          region: classifyRegionFromText(`${country} ${title}`),
          country: country.slice(0, 80),
          fundingStatus: "open",
          amountUsd: null,
          amountDisplay: "Procurement Bid / REOI",
          publishedDate: parseDateSafe(n.noticedate),
          deadlineDate,
          contactName,
          contactEmail: scrubJunkString(n.contact_email) || "",
          officialUrl: `https://projects.worldbank.org/en/projects-operations/procurement-detail/${encodeURIComponent(id)}`,
          sourceKey: "wb_procnotices",
          sourceLabel: "World Bank Notice",
        });
      }

      if (activeOnPage === 0) break;
    } catch (err) {
      errors.push(
        `World Bank ProcNotices page ${page}: ${
          err instanceof Error ? err.message : "failed"
        }`
      );
      break;
    }
  }

  return out;
}

/* -------------------------------------------------------------------------- */
/* Source 2: World Bank Active & Pipeline Trust Fund Grants (prodline=RE)      */
/* -------------------------------------------------------------------------- */

interface WbProjectItem {
  id?: string;
  project_name?: string;
  regionname?: string;
  countryname?: string[];
  countryshortname?: string;
  projectstatusdisplay?: string;
  lendinginstr?: string;
  borrower?: string;
  impagency?: string;
  curr_total_commitment?: string | number;
  totalamt?: string | number;
  url?: string;
  p2a_updated_date?: string;
  sector1?: { Name?: string };
  theme1?: { Name?: string };
  teamleadname?: string;
}

interface WbProjectsResponse {
  total?: string | number;
  projects?: Record<string, WbProjectItem>;
}

async function pullWorldBankGrantProjects(
  errors: string[]
): Promise<GlobalFundingUpsertRecord[]> {
  const out: GlobalFundingUpsertRecord[] = [];
  const rows = 200;
  let os = 0;
  let total = Infinity;

  while (os < total && os < 1000) {
    try {
      const res = await fetchJsonWithRetry<WbProjectsResponse>(
        `${WB_PROJECTS_URL}?format=json&rows=${rows}&os=${os}&prodline_exact=RE&status_exact=Active%5EPipeline&srt=boardapprovaldate%20desc`,
        { timeoutMs: 18000, delayAfterMs: 150 }
      );
      total = Number(res.total ?? 0);
      const entries = Object.values(res.projects ?? {});
      if (entries.length === 0) break;

      for (const p of entries) {
        const id = p.id?.trim();
        const rawTitle = scrubJunkString(p.project_name);
        if (!id || !rawTitle) continue;

        const title = ensureLeadingCap(smartTitleCase(rawTitle)).slice(0, 220);
        const country =
          scrubJunkString(p.countryshortname) ||
          scrubJunkString(p.countryname?.[0]) ||
          "Multi-Country";
        const rawRegion = scrubJunkString(p.regionname) || "";
        const sectorHint = scrubJunkString(p.sector1?.Name) || "";
        const themeHint = scrubJunkString(p.theme1?.Name) || "";
        const impAgency = scrubJunkString(p.impagency) || "";
        const borrower = scrubJunkString(p.borrower) || "";

        const rawAmt = Number(p.curr_total_commitment ?? p.totalamt ?? 0);
        const amountUsd =
          Number.isFinite(rawAmt) && rawAmt > 0 ? Math.round(rawAmt * 1_000_000) : null;

        const isPipeline =
          String(p.projectstatusdisplay ?? "").toLowerCase() === "pipeline";
        const externalKey = `wb_re:${id}`;
        const officialUrl =
          p.url && p.url.startsWith("http")
            ? p.url
            : `https://projects.worldbank.org/en/projects-operations/project-detail/${encodeURIComponent(id)}`;

        const overviewParts = [
          `Recipient-Executed Trust Fund / Grant operation (${
            isPipeline ? "Pipeline" : "Active Implementation"
          }).`,
          sectorHint ? `Primary sector: ${sectorHint}.` : "",
          themeHint ? `Theme: ${themeHint}.` : "",
          impAgency ? `Implementing agency: ${impAgency}.` : "",
          borrower && borrower !== impAgency ? `Recipient: ${borrower}.` : "",
        ].filter(Boolean);

        out.push({
          externalKey,
          referenceNumber: id,
          title,
          slug: buildStableSlug(title, externalKey),
          overview: overviewParts.join(" ").slice(0, 1080),
          institution: "World Bank",
          fundingType: "Development Grant / Trust Fund",
          sector: classifySector(`${title} ${sectorHint} ${themeHint}`),
          region: classifyRegionFromText(`${rawRegion} ${country}`),
          country: country.slice(0, 80),
          fundingStatus: isPipeline ? "pipeline" : "open",
          amountUsd,
          amountDisplay: formatUsdCompact(amountUsd),
          publishedDate: parseDateSafe(p.p2a_updated_date),
          deadlineDate: null,
          contactName: scrubJunkString(p.teamleadname) || impAgency.slice(0, 120),
          contactEmail: "",
          officialUrl,
          sourceKey: "wb_projects_re",
          sourceLabel: "World Bank Grant",
        });
      }

      if (entries.length < rows) break;
      os += rows;
    } catch (err) {
      errors.push(
        `World Bank RE Grants os=${os}: ${
          err instanceof Error ? err.message : "failed"
        }`
      );
      break;
    }
  }

  return out;
}

/* -------------------------------------------------------------------------- */
/* Source 3: Inter-American Development Bank (IDB) Grants & Tech Cooperation  */
/* -------------------------------------------------------------------------- */

interface IdbRecord {
  oper_num?: string;
  oper_nm?: string;
  apprvl_dt?: string;
  cntry_nm?: string;
  publc_sts_nm?: string;
  sector_nm?: string;
  subsector_nm?: string;
  oper_typ_cd?: string;
  opertyp_nm?: string;
  objtv?: string;
  orig_apprvd_useq_amnt?: string | number;
  sts_cd?: string;
}

interface IdbSqlResponse {
  success?: boolean;
  result?: { records?: IdbRecord[] };
}

async function queryIdbSql(sql: string): Promise<IdbRecord[]> {
  const url = `${IDB_CKAN_SQL_URL}?sql=${encodeURIComponent(sql)}`;
  const res = await fetchJsonWithRetry<IdbSqlResponse>(url, {
    timeoutMs: 18000,
    delayAfterMs: 150,
  });
  return res.result?.records ?? [];
}

async function pullIdbActiveGrants(
  errors: string[]
): Promise<GlobalFundingUpsertRecord[]> {
  const out: GlobalFundingUpsertRecord[] = [];
  const seen = new Set<string>();

  try {
    const [grantRows, tcpRows] = await Promise.all([
      queryIdbSql(
        `SELECT oper_num, oper_nm, apprvl_dt, cntry_nm, publc_sts_nm, sector_nm, subsector_nm, oper_typ_cd, opertyp_nm, objtv, orig_apprvd_useq_amnt, sts_cd FROM "${IDB_RESOURCE_ID}" WHERE sts_cd IN ('ACTIVE','PIPELINE') AND oper_typ_cd IN ('IGR','GRF') ORDER BY apprvl_dt DESC LIMIT 500`
      ),
      queryIdbSql(
        `SELECT oper_num, oper_nm, apprvl_dt, cntry_nm, publc_sts_nm, sector_nm, subsector_nm, oper_typ_cd, opertyp_nm, objtv, orig_apprvd_useq_amnt, sts_cd FROM "${IDB_RESOURCE_ID}" WHERE sts_cd IN ('ACTIVE','PIPELINE') AND oper_typ_cd = 'TCP' ORDER BY apprvl_dt DESC LIMIT 250`
      ),
    ]);

    for (const r of [...grantRows, ...tcpRows]) {
      const operNum = scrubJunkString(r.oper_num);
      const rawTitle = scrubJunkString(r.oper_nm);
      if (!operNum || !rawTitle || seen.has(operNum)) continue;
      seen.add(operNum);

      const title = smartTitleCase(rawTitle).slice(0, 220);
      const country = scrubJunkString(r.cntry_nm) || "Latin America";
      const sectorRaw = scrubJunkString(r.sector_nm) || "";
      const subSectorRaw = scrubJunkString(r.subsector_nm) || "";
      const opTypeName = scrubJunkString(r.opertyp_nm) || "Development Grant";
      const objective = scrubJunkString(r.objtv) || "";
      const isTcp = String(r.oper_typ_cd ?? "").toUpperCase() === "TCP";
      const isPipeline =
        String(r.sts_cd ?? "").toUpperCase() === "PIPELINE" ||
        /preparation/i.test(String(r.publc_sts_nm ?? ""));

      const amtNum = Number(r.orig_apprvd_useq_amnt ?? 0);
      const amountUsd =
        Number.isFinite(amtNum) && amtNum > 0 ? Math.round(amtNum) : null;

      const externalKey = `idb:${operNum}`;
      const overview = objective
        ? objective.slice(0, 1080)
        : `${opTypeName} in ${country}${sectorRaw ? ` (${sectorRaw})` : ""}. Public status: ${r.publc_sts_nm || "Active"}.`;

      out.push({
        externalKey,
        referenceNumber: operNum,
        title,
        slug: buildStableSlug(title, externalKey),
        overview,
        institution: "Inter-American Development Bank (IDB)",
        fundingType: isTcp
          ? "Technical Cooperation"
          : "Development Grant / Trust Fund",
        sector: classifySector(
          `${title} ${sectorRaw} ${subSectorRaw} ${objective}`
        ),
        region: "Latin America & Caribbean",
        country: country.slice(0, 80),
        fundingStatus: isPipeline ? "pipeline" : "open",
        amountUsd,
        amountDisplay: formatUsdCompact(amountUsd),
        publishedDate: parseDateSafe(r.apprvl_dt),
        deadlineDate: null,
        contactName: "",
        contactEmail: "",
        officialUrl: `https://www.iadb.org/en/project/${encodeURIComponent(operNum)}`,
        sourceKey: "idb_grants_tc",
        sourceLabel: "IDB Grants",
      });
    }
  } catch (err) {
    errors.push(
      `IDB Grants/TCP query: ${err instanceof Error ? err.message : "failed"}`
    );
  }

  return out;
}

/* -------------------------------------------------------------------------- */
/* Source 4: EU TED Active Public Tenders (Recent Active Competitive Calls)   */
/* -------------------------------------------------------------------------- */

interface TedNotice {
  ND?: string;
  PD?: string;
  CY?: string[];
  TI?: Record<string, string>;
  links?: {
    html?: Record<string, string>;
  };
}

interface TedSearchResponse {
  notices?: TedNotice[];
}

async function pullEuTedActiveTenders(
  errors: string[]
): Promise<GlobalFundingUpsertRecord[]> {
  const out: GlobalFundingUpsertRecord[] = [];
  const d = new Date(Date.now() - 5 * 86_400_000);
  const yyyymmdd = d.toISOString().slice(0, 10).replace(/-/g, "");
  const seen = new Set<string>();

  try {
    const res = await fetch(EU_TED_SEARCH_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "User-Agent": "GrabGrantBot/1.0 (+https://grabgrant.com)",
      },
      body: JSON.stringify({
        query: `publication-date >= ${yyyymmdd} AND notice-type = cn-standard`,
        fields: ["ND", "PD", "CY", "TI"],
        scope: "ACTIVE",
        page: 1,
        limit: 25,
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
      errors.push(`EU TED returned HTTP ${res.status}`);
      return out;
    }
    const json = (await res.json()) as TedSearchResponse;
    for (const n of json.notices ?? []) {
      const nd = n.ND?.trim();
      const engTitle =
        scrubJunkString(n.TI?.eng) ||
        scrubJunkString(Object.values(n.TI ?? {})[0]);
      if (!nd || !engTitle || seen.has(nd)) continue;
      seen.add(nd);

      const iso3 = String(n.CY?.[0] ?? "").toUpperCase();
      const country = ISO3_COUNTRY_MAP[iso3] || iso3 || "European Union";
      const title = ensureLeadingCap(engTitle).slice(0, 220);
      const externalKey = `eu_ted:${nd}`;

      out.push({
        externalKey,
        referenceNumber: nd,
        title,
        slug: buildStableSlug(title, externalKey),
        overview: `Active European public procurement contract notice published for ${country}. Inspect tender documents, technical specifications, and submission deadlines via the official portal link.`,
        institution: "European Union (TED Public Procurement)",
        fundingType: "Public Sector Tender",
        sector: classifySector(title),
        region: "Europe & Central Asia",
        country: country.slice(0, 80),
        fundingStatus: "open",
        amountUsd: null,
        amountDisplay: "EU Public Tender",
        publishedDate: parseDateSafe(n.PD?.split("+")[0]),
        deadlineDate: null,
        contactName: "",
        contactEmail: "",
        officialUrl: `https://ted.europa.eu/en/notice/-/detail/${encodeURIComponent(nd)}`,
        sourceKey: "eu_ted_tenders",
        sourceLabel: "EU Public Tender",
      });
    }
  } catch (err) {
    errors.push(
      `EU TED search: ${err instanceof Error ? err.message : "failed"}`
    );
  }

  return out;
}

/* -------------------------------------------------------------------------- */
/* Orchestrator: Full Active-Only Global Funding Sync + Stale Cleanup         */
/* -------------------------------------------------------------------------- */

export async function syncActiveGlobalFunding(options?: {
  dryRun?: boolean;
}): Promise<GlobalFundingSyncResult> {
  const dryRun = Boolean(options?.dryRun);
  const startedAt = Date.now();
  await connectToDatabase();

  const now = new Date();
  const activeRun = await IngestionRunModel.findOne({
    sourceKey: ADMIN_GF_SOURCE_KEY,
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
      breakdown: {
        wbProcNotices: 0,
        wbGrants: 0,
        idbGrants: 0,
        euTed: 0,
      },
      durationMs: Date.now() - startedAt,
      errors: [],
    };
  }

  const runLog = !dryRun
    ? await IngestionRunModel.create({
        runId: `gf_${Date.now()}_${createHash("sha1")
          .update(String(Math.random()))
          .digest("hex")
          .slice(0, 6)}`,
        sourceKey: ADMIN_GF_SOURCE_KEY,
        category: "global_funding",
        dryRun: false,
        startedAt: now,
        lockExpiresAt: new Date(now.getTime() + 20 * 60 * 1000),
        status: "running",
      })
    : null;

  const errors: string[] = [];
  const todayUtc = startOfTodayUtc();

  try {
    const [wbProc, wbGrants, idbGrants, euTed] = await Promise.all([
      pullWorldBankProcNotices(todayUtc, errors),
      pullWorldBankGrantProjects(errors),
      pullIdbActiveGrants(errors),
      pullEuTedActiveTenders(errors),
    ]);

    const allActive = [...wbProc, ...wbGrants, ...idbGrants, ...euTed];
    let insertedCount = 0;
    let updatedCount = 0;
    let closedRemovedCount = 0;

    if (!dryRun) {
      const BATCH_SIZE = 400;
      const syncNow = new Date();
      for (let i = 0; i < allActive.length; i += BATCH_SIZE) {
        const chunk = allActive.slice(i, i + BATCH_SIZE);
        const res = await GlobalFundingOpportunityModel.bulkWrite(
          chunk.map((item) => {
            const { externalKey, slug, ...mutableFields } = item;
            return {
              updateOne: {
                filter: { externalKey },
                update: {
                  $set: {
                    ...mutableFields,
                    deadlineSortAt:
                      item.deadlineDate ?? ROLLING_DEADLINE_SENTINEL,
                    lastSyncedAt: syncNow,
                  },
                  $setOnInsert: {
                    externalKey,
                    slug,
                  },
                },
                upsert: true,
              },
            };
          }),
          { ordered: false }
        );
        insertedCount += res.upsertedCount ?? 0;
        updatedCount += res.modifiedCount ?? 0;
      }

      // Self-heal any retained rows from temporarily skipped feeds that lack deadlineSortAt
      const missingSortRows = await GlobalFundingOpportunityModel.find({
        $or: [{ deadlineSortAt: { $exists: false } }, { deadlineSortAt: null }],
      })
        .select("_id deadlineDate")
        .lean();
      if (missingSortRows.length > 0) {
        await GlobalFundingOpportunityModel.bulkWrite(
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

      // Delete any calls whose deadline has now passed
      const delExpired = await GlobalFundingOpportunityModel.deleteMany({
        deadlineDate: { $ne: null, $lt: todayUtc },
      });
      closedRemovedCount += delExpired.deletedCount ?? 0;

      // Per-source stale cleanup only when source returned > 0 active rows
      const groups = [
        { key: "wb_procnotices", records: wbProc },
        { key: "wb_projects_re", records: wbGrants },
        { key: "idb_grants_tc", records: idbGrants },
        { key: "eu_ted_tenders", records: euTed },
      ];
      for (const grp of groups) {
        if (grp.records.length === 0) continue;
        const keys = grp.records.map((r) => r.externalKey);
        const delStale = await GlobalFundingOpportunityModel.deleteMany({
          sourceKey: grp.key,
          externalKey: { $nin: keys },
        });
        closedRemovedCount += delStale.deletedCount ?? 0;
      }

      invalidateGlobalFundingQueryCaches();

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
        wbProcNotices: wbProc.length,
        wbGrants: wbGrants.length,
        idbGrants: idbGrants.length,
        euTed: euTed.length,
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
                fieldPath: "syncActiveGlobalFunding",
                reason:
                  err instanceof Error
                    ? err.message
                    : "Global funding sync failed",
              },
            ],
          },
        }
      );
    }
    throw err;
  }
}
