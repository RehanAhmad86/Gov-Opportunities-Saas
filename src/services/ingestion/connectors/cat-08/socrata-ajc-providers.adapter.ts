import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { sanitizeHtmlToText, toSlug } from "@/lib/validation/sanitize-html";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertServiceProvider } from "@/services/ingestion/lib/upsert-provider";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "cat08_providers";

function formatUsPhone(raw: unknown): string | undefined {
  if (typeof raw !== "string" && typeof raw !== "number") return undefined;
  const firstPart = String(raw).split(/ext|toll/i)[0] ?? "";
  let digits = firstPart.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("1")) digits = digits.slice(1);
  if (digits.length < 10) return undefined;
  digits = digits.slice(0, 10);
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
}

function normalizeHttpUrl(raw: unknown, fallback: string): string {
  const candidate =
    typeof raw === "string"
      ? raw.trim()
      : typeof raw === "object" && raw !== null && "url" in raw
        ? String((raw as { url?: unknown }).url ?? "").trim()
        : "";
  if (!candidate) return fallback;
  const withProto =
    candidate.startsWith("https://") || candidate.startsWith("http://")
      ? candidate
      : `https://${candidate}`;
  try {
    const parsed = new URL(withProto);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return fallback;
  }
  return fallback;
}

function cleanField(v: unknown, maxLen = 180): string | undefined {
  if (typeof v !== "string" && typeof v !== "number") return undefined;
  const cleaned = sanitizeHtmlToText(String(v))?.trim() ?? "";
  return cleaned ? cleaned.slice(0, maxLen) : undefined;
}

interface ProviderFeedRecord {
  feedId: string;
  externalId: string;
  canonicalKey: string;
  parentCanonicalKeys: string[];
  name: string;
  providerType: "american_job_center" | "etpl_training_provider" | "public_library_learning_hub";
  state: string;
  county?: string;
  city?: string;
  zip?: string;
  address?: string;
  phone?: string;
  notes?: string;
  officialUrl: string;
}

async function fetchSocrataRows(url: string): Promise<Array<Record<string, unknown>>> {
  return fetchJsonWithRetry<Array<Record<string, unknown>>>(url, {
    timeoutMs: 18000,
    retries: 2,
    delayAfterMs: 150,
  });
}

export async function syncCat08Providers(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let fetchedCount = 0;
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const candidates: ProviderFeedRecord[] = [];
  const seenKeys = new Set<string>();

  const pushUnique = (rec: ProviderFeedRecord) => {
    if (
      seenKeys.has(rec.canonicalKey) ||
      rec.name.length < 2 ||
      !(rec.address || rec.city || rec.zip || rec.county)
    ) {
      return;
    }
    seenKeys.add(rec.canonicalKey);
    candidates.push(rec);
  };

  // 1. New York State Career Centers (American Job Centers)
  const nyRows = await fetchSocrataRows(
    "https://data.ny.gov/resource/g8h7-98zz.json?$limit=60&$order=:id"
  );
  nyRows.forEach((r, idx) => {
    const name = cleanField(r.name, 190);
    if (!name) return;
    const city = cleanField(r.city, 80);
    const idSlug = `${toSlug(name).slice(0, 60)}-${toSlug(city ?? String(idx)).slice(0, 20)}-${idx}`;
    pushUnique({
      feedId: "ny-ajc",
      externalId: `ny-ajc-${idSlug}`,
      canonicalKey: `cat08:provider:ajc:ny:${idSlug}`,
      parentCanonicalKeys: [
        "cat08:federal:wagner-peyser-17.207",
        "cat08:federal:wioa-adult-ita-17.258",
      ],
      name,
      providerType: "american_job_center",
      state: "NY",
      county: cleanField(r.county, 60),
      city,
      zip: cleanField(r.zip, 12),
      address: cleanField(r.street_address, 140),
      phone: formatUsPhone(r.phone),
      notes: cleanField(r.hours, 480) ?? "NYS Career Center / American Job Center",
      officialUrl: normalizeHttpUrl(r.url, "https://dol.ny.gov/career-centers"),
    });
  });

  // 2. Missouri Job Centers (American Job Centers)
  const moRows = await fetchSocrataRows(
    "https://data.mo.gov/resource/p2ie-br32.json?$limit=45&$order=:id"
  );
  moRows.forEach((r, idx) => {
    const name = cleanField(r.career_center_name, 190);
    if (!name) return;
    const city = cleanField(r.city, 80);
    const idSlug = `${toSlug(name).slice(0, 60)}-${idx}`;
    pushUnique({
      feedId: "mo-ajc",
      externalId: `mo-ajc-${idSlug}`,
      canonicalKey: `cat08:provider:ajc:mo:${idSlug}`,
      parentCanonicalKeys: [
        "cat08:federal:wagner-peyser-17.207",
        "cat08:federal:wioa-adult-ita-17.258",
      ],
      name,
      providerType: "american_job_center",
      state: "MO",
      city,
      zip: cleanField(r.zipcode, 12),
      address: cleanField(r.address1, 140),
      phone: formatUsPhone(r.phone),
      notes: "Missouri Job Center — WIOA & Wagner-Peyser Employment Services",
      officialUrl: "https://jobs.mo.gov/",
    });
  });

  // 3. Chicago Workforce Centers (American Job Centers)
  const chiRows = await fetchSocrataRows(
    "https://data.cityofchicago.org/resource/cs4s-nsna.json?$limit=25&$order=:id"
  );
  chiRows.forEach((r, idx) => {
    const name = cleanField(r.site_name, 190);
    if (!name) return;
    const idSlug = `${toSlug(name).slice(0, 60)}-${idx}`;
    pushUnique({
      feedId: "chi-ajc",
      externalId: `chi-ajc-${idSlug}`,
      canonicalKey: `cat08:provider:ajc:il-chicago:${idSlug}`,
      parentCanonicalKeys: ["cat08:federal:wagner-peyser-17.207"],
      name,
      providerType: "american_job_center",
      state: "IL",
      city: cleanField(r.city, 60) ?? "Chicago",
      zip: cleanField(r.zip, 12),
      address: cleanField(r.address, 140),
      phone: formatUsPhone(r.phone),
      notes: cleanField(r.hours_of_operation, 450) ?? "Chicago Workforce Center",
      officialUrl: "https://www.illinoisworknet.com/",
    });
  });

  // 4. Los Angeles WorkSource Centers (American Job Centers)
  const laRows = await fetchSocrataRows(
    "https://data.lacity.org/resource/u4wk-p2cm.json?$limit=35&$order=:id"
  );
  laRows.forEach((r, idx) => {
    const name = cleanField(r.agency_name, 190);
    if (!name) return;
    const city = cleanField(r.city, 60) ?? "Los Angeles";
    const idSlug = `${toSlug(name).slice(0, 60)}-${idx}`;
    pushUnique({
      feedId: "la-ajc",
      externalId: `la-ajc-${idSlug}`,
      canonicalKey: `cat08:provider:ajc:ca-la:${idSlug}`,
      parentCanonicalKeys: ["cat08:federal:wagner-peyser-17.207"],
      name,
      providerType: "american_job_center",
      state: "CA",
      city,
      zip: cleanField(r.zip, 12),
      address: cleanField(r.street_address, 140),
      phone: formatUsPhone(r.phone),
      notes: "Los Angeles EWDD WorkSource Center — Free Career Counseling & WIOA",
      officialUrl: "https://edd.ca.gov/",
    });
  });

  // 5. Texas Statewide Eligible Training Providers List (ETPL) — deduplicated per campus
  const txRows = await fetchSocrataRows(
    "https://data.texas.gov/resource/hcbr-9ms7.json?$limit=90&$order=:id"
  );
  const seenTxCampus = new Set<string>();
  for (const r of txRows) {
    const name = cleanField(r.provider_name, 190);
    const campus = cleanField(r.campus_name, 60) ?? "";
    const city = cleanField(r.campus_city, 60);
    const st = cleanField(r.campus_state, 2)?.toUpperCase() ?? "TX";
    if (!name || !/^[A-Z]{2}$/.test(st)) continue;
    const dedupKey = `${name.toLowerCase()}|${(city ?? campus).toLowerCase()}`;
    if (seenTxCampus.has(dedupKey)) continue;
    seenTxCampus.add(dedupKey);

    const idSlug = `${toSlug(name).slice(0, 50)}-${toSlug(city ?? campus).slice(0, 20)}`;
    const programSample = cleanField(r.program_name, 140);
    const formatSample = cleanField(r.program_format, 40);
    pushUnique({
      feedId: "tx-etpl",
      externalId: `tx-etpl-${idSlug}`,
      canonicalKey: `cat08:provider:etpl:tx:${idSlug}`,
      parentCanonicalKeys: [
        "cat08:federal:wioa-adult-ita-17.258",
        "cat08:federal:trainingproviderresults-etpl",
      ],
      name: campus && !name.includes(campus) ? `${name} (${campus})` : name,
      providerType: "etpl_training_provider",
      state: st,
      county: cleanField(r.campus_county, 60),
      city,
      zip: cleanField(r.campus_zip_code, 12),
      address: cleanField(r.campus_address1, 140),
      notes: programSample
        ? `Texas WIOA ETPL Approved · Sample Program: ${programSample}${
            formatSample ? ` (${formatSample})` : ""
          }`
        : "Texas WIOA Eligible Training Provider",
      officialUrl: normalizeHttpUrl(r.provider_url, "https://www.twc.texas.gov/"),
    });
  }

  // 6. NYC Courses / Training Provider Listing (ETPL) — deduplicated per org
  const nycRows = await fetchSocrataRows(
    "https://data.cityofnewyork.us/resource/fgq8-am2v.json?$limit=70&$order=:id"
  );
  const seenNycOrg = new Set<string>();
  for (const r of nycRows) {
    const name = cleanField(r.organization_name, 190);
    const addr = cleanField(r.address1, 140);
    if (!name || (!addr && !cleanField(r.city, 60))) continue;
    const dedupKey = `${name.toLowerCase()}|${(addr ?? "").toLowerCase()}`;
    if (seenNycOrg.has(dedupKey)) continue;
    seenNycOrg.add(dedupKey);

    const idSlug = toSlug(`${name}-${cleanField(r.zip_code, 10) ?? ""}`).slice(0, 70);
    const courseSample = cleanField(r.course_name, 120);
    const delivery = cleanField(r.delivery_method, 50);
    pushUnique({
      feedId: "nyc-etpl",
      externalId: `nyc-etpl-${idSlug}`,
      canonicalKey: `cat08:provider:etpl:nyc:${idSlug}`,
      parentCanonicalKeys: ["cat08:federal:wioa-adult-ita-17.258"],
      name,
      providerType: "etpl_training_provider",
      state: "NY",
      county: cleanField(r.borough, 60),
      city: cleanField(r.city, 60) ?? "New York",
      zip: cleanField(r.zip_code, 12),
      address: addr,
      phone: formatUsPhone(r.phone1),
      notes: courseSample
        ? `NYC Training Provider · Sample Course: ${courseSample}${delivery ? ` (${delivery})` : ""}`
        : "NYC Registered Vocational & Workforce Training Provider",
      officialUrl: "https://dol.ny.gov/",
    });
  }

  // 7. Vermont Public Libraries (IMLS Public Library Digital Learning Hubs)
  const vtRows = await fetchSocrataRows(
    "https://data.vermont.gov/resource/gbrn-7qh4.json?$limit=35&$where=street_address%20IS%20NOT%20NULL&$order=:id"
  );
  const seenVtLib = new Set<string>();
  for (const r of vtRows) {
    const libName = cleanField(r.library, 170);
    const city = cleanField(r.city ?? r.town, 60);
    if (!libName || !city) continue;
    const dedupKey = `${libName.toLowerCase()}|${city.toLowerCase()}`;
    if (seenVtLib.has(dedupKey)) continue;
    seenVtLib.add(dedupKey);

    const idSlug = toSlug(`${libName}-${city}`).slice(0, 70);
    pushUnique({
      feedId: "vt-lib",
      externalId: `vt-lib-${idSlug}`,
      canonicalKey: `cat08:provider:library:vt:${idSlug}`,
      parentCanonicalKeys: ["cat08:federal:public-library-free-learning"],
      name: `${libName} Public Library`,
      providerType: "public_library_learning_hub",
      state: "VT",
      county: cleanField(r.county, 60),
      city,
      address: cleanField(r.street_address, 140),
      phone: formatUsPhone(r.phone_no),
      notes: "Public Library Digital Learning Hub — Free Internet Computers, Digital Literacy & Online Learning",
      officialUrl: "https://libraries.vermont.gov/",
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
        primaryCategory: "08",
        name: p.name,
        providerType: p.providerType,
        sourceClassification: "government",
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

    if (resUpsert.action === "quarantined") {
      errors.push(...resUpsert.errors);
    } else if (resUpsert.action === "inserted") {
      insertedCount += 1;
    } else {
      updatedCount += 1;
    }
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
