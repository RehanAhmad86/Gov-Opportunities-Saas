import { US_STATES_AND_DC } from "@/config/geography/us-states";
import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { sanitizeHtmlToText, toSlug } from "@/lib/validation/sanitize-html";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertServiceProvider } from "@/services/ingestion/lib/upsert-provider";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "cat10_providers";

const VALID_STATE_CODES = new Set(US_STATES_AND_DC.map((s) => s.code));

function cleanStr(v: unknown, maxLen = 180): string | undefined {
  if (typeof v !== "string" && typeof v !== "number") return undefined;
  const cleaned = sanitizeHtmlToText(String(v))?.trim() ?? "";
  return cleaned ? cleaned.slice(0, maxLen) : undefined;
}

function formatUsPhone(raw: unknown): string | undefined {
  if (typeof raw !== "string" && typeof raw !== "number") return undefined;
  let digits = String(raw).replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("1")) digits = digits.slice(1);
  if (digits.length < 10) return undefined;
  digits = digits.slice(0, 10);
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
}

interface OpenFemaRes {
  DisasterDeclarationsSummaries?: Array<{
    femaDeclarationString?: string;
    disasterNumber?: number;
    state?: string;
    incidentType?: string;
    declarationTitle?: string;
    declarationDate?: string;
    lastIAFilingDate?: string | null;
    designatedArea?: string;
  }>;
}

interface ProviderCandidate {
  externalId: string;
  canonicalKey: string;
  parentCanonicalKeys: string[];
  name: string;
  providerType: "municipal_business_center" | "sba_disaster_loan_zone";
  sourceClassification: "government";
  state: string;
  county?: string;
  city?: string;
  zip?: string;
  address?: string;
  phone?: string;
  notes?: string;
  officialUrl: string;
}

export async function syncCat10Providers(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let fetchedCount = 0;
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const candidates: ProviderCandidate[] = [];
  const seenKeys = new Set<string>();

  const pushUnique = (rec: ProviderCandidate) => {
    if (
      seenKeys.has(rec.canonicalKey) ||
      rec.name.length < 2 ||
      !VALID_STATE_CODES.has(rec.state) ||
      !(rec.address || rec.city || rec.zip || rec.county)
    ) {
      return;
    }
    seenKeys.add(rec.canonicalKey);
    candidates.push(rec);
  };

  // 1. NYC Business Solutions & Small Business Support Centers (Socrata)
  const nycRows = await fetchJsonWithRetry<Array<Record<string, unknown>>>(
    "https://data.cityofnewyork.us/resource/6smc-7mk6.json?$where=upper(location_type)%20like%20%27%25BUSINESS%25%27&$order=:id",
    { timeoutMs: 15000, retries: 2 }
  );

  nycRows.forEach((r, idx) => {
    const name = cleanStr(r.name, 190);
    if (!name) return;
    const addrParts = [cleanStr(r.number, 20), cleanStr(r.street, 100)]
      .filter(Boolean)
      .join(" ");
    const city = cleanStr(r.city, 60) ?? "New York";
    const zip = cleanStr(r.postcode, 10);
    const idSlug = `${toSlug(name).slice(0, 60)}-${idx}`;
    const hours = cleanStr(r.hours, 120);

    pushUnique({
      externalId: `nyc-biz-${idSlug}`,
      canonicalKey: `cat10:provider:nyc-sbs:${idSlug}`,
      parentCanonicalKeys: ["cat10:federal:sba-sbdc-wbc-vboc-local-assistance"],
      name,
      providerType: "municipal_business_center",
      sourceClassification: "government",
      state: "NY",
      city,
      zip,
      address: addrParts || undefined,
      notes: `${cleanStr(r.location_type, 80) ?? "NYC Small Business Center"}${
        hours ? ` · Hours: ${hours}` : ""
      } — Free Financing Assistance, M/WBE & Business Planning`,
      officialUrl: "https://nyc-business.nyc.gov/nycbusiness/about-nyc-business-solutions",
    });
  });

  // 2. Montgomery County MD Regional Services & Business Resources (Socrata)
  const mdRows = await fetchJsonWithRetry<Array<Record<string, unknown>>>(
    "https://data.montgomerycountymd.gov/resource/42mv-3q74.json?$limit=15&$order=:id",
    { timeoutMs: 15000, retries: 2 }
  ).catch(() => []);

  for (const r of mdRows) {
    const name = cleanStr(r.name, 160);
    const addr = cleanStr(r.address, 140);
    if (!name || !addr) continue;
    const idSlug = toSlug(`${name}-${cleanStr(r.city, 40) ?? "md"}`).slice(0, 65);
    pushUnique({
      externalId: `md-center-${idSlug}`,
      canonicalKey: `cat10:provider:md-biz:${idSlug}`,
      parentCanonicalKeys: ["cat10:federal:sba-sbdc-wbc-vboc-local-assistance"],
      name: `${name} Regional Business & Community Center`,
      providerType: "municipal_business_center",
      sourceClassification: "government",
      state: "MD",
      city: cleanStr(r.city, 60),
      zip: cleanStr(r.zipcode, 10),
      address: addr,
      phone: formatUsPhone(r.phone),
      notes: "County Regional Services Center — Local Permitting & Business Support",
      officialUrl: "https://www.montgomerycountymd.gov/",
    });
  }

  // 3. Live OpenFEMA Declared Disaster Counties (Triggers SBA Physical & EIDL Business Loans 59.008)
  const femaRes = await fetchJsonWithRetry<OpenFemaRes>(
    "https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries?$filter=ihProgramDeclared%20eq%20true&$top=120&$orderby=declarationDate%20desc,id%20asc",
    { timeoutMs: 20000, retries: 2 }
  );

  const seenFemaCounty = new Set<string>();
  for (const d of femaRes.DisasterDeclarationsSummaries ?? []) {
    const st = cleanStr(d.state, 2)?.toUpperCase();
    const area = cleanStr(d.designatedArea, 100);
    const drNum = cleanStr(d.femaDeclarationString, 30) ?? `DR-${d.disasterNumber ?? ""}`;
    if (!st || !area || !VALID_STATE_CODES.has(st)) continue;

    const dedup = `${st}|${area.toLowerCase()}`;
    if (seenFemaCounty.has(dedup)) continue;
    seenFemaCounty.add(dedup);

    const slugId = toSlug(`${st}-${area}-${drNum}`).slice(0, 75);
    const filingDeadline = d.lastIAFilingDate ? d.lastIAFilingDate.slice(0, 10) : "Open";
    pushUnique({
      externalId: `fema-sba-${slugId}`,
      canonicalKey: `cat10:provider:fema-sba:${slugId}`,
      parentCanonicalKeys: ["cat10:federal:sba-disaster-loan-59.008"],
      name: `SBA Disaster Business Loan Zone — ${area}, ${st} (${drNum})`,
      providerType: "sba_disaster_loan_zone",
      sourceClassification: "government",
      state: st,
      county: area,
      notes: `FEMA ${drNum} (${d.incidentType ?? "Disaster"}: ${cleanStr(
        d.declarationTitle,
        80
      ) ?? "Declaration"}) · Eligible for SBA Physical & EIDL Business Loans (59.008) · IA/Physical Window Ref: ${filingDeadline}`,
      officialUrl: "https://www.sba.gov/funding-programs/disaster-assistance",
    });
  }

  fetchedCount = candidates.length;

  for (const p of candidates) {
    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId: p.externalId,
      payload: p,
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const resUpsert = await upsertServiceProvider(
      {
        canonicalKey: p.canonicalKey,
        sourceKey: SOURCE_KEY,
        externalId: p.externalId,
        parentCanonicalKeys: p.parentCanonicalKeys,
        primaryCategory: "10",
        name: p.name,
        providerType: p.providerType,
        sourceClassification: p.sourceClassification,
        status: "open",
        geography: {
          state: p.state,
          county: p.county,
          city: p.city,
          zip: p.zip,
          address: p.address,
        },
        phone: p.phone,
        notes: p.notes?.slice(0, 500),
        officialUrl: p.officialUrl,
        lastVerifiedAt: new Date(),
      },
      dryRun
    );

    if (resUpsert.action === "quarantined") errors.push(...resUpsert.errors);
    else if (resUpsert.action === "inserted") insertedCount += 1;
    else updatedCount += 1;
  }

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status: errors.length > 0 && insertedCount + updatedCount === 0 ? "failed" : "completed",
    fetchedCount,
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors: errors.slice(0, 20),
    durationMs: Date.now() - startedAt,
  };
}
