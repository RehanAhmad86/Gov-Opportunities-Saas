import { Readable } from "node:stream";
import type { ReadableStream as NodeWebReadableStream } from "node:stream/web";
import { parse } from "csv-parse";
import { connectToDatabase } from "@/lib/db/mongodb";
import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import {
  buildShortSummary,
  sanitizeHtmlToText,
  scrubJunkString,
  smartTitleCase,
  toSlug,
} from "@/lib/validation/sanitize-html";
import { OpportunityModel } from "@/models/Opportunity";
import { classifyOpportunity } from "@/services/ingestion/lib/classify-opportunity";
import {
  acquireSourceLock,
  finalizeSourceRun,
} from "@/services/ingestion/lib/ingestion-lock";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertCanonicalOpportunity } from "@/services/ingestion/lib/upsert-opportunity";
import type {
  CanonicalListingInput,
  QuarantineError,
  SyncSourceResult,
} from "@/types/ingestion";

const MAPPER_VERSION = 1;
const UNIVERSAL_GRANTS_GOV_SOURCE_KEY = "universal_grants_gov_sweep";
const UNIVERSAL_SAM_ALN_SOURCE_KEY = "universal_sam_aln_sweep";
const UNIVERSAL_LOCK_KEY = "universal_catchall_sweep";

const FALLBACK_SAM_ALN_CSV_URL =
  "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv";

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
  data?: {
    hitCount?: number;
    oppHits?: GrantsSearchHit[];
  };
}

interface GrantsDetailRes {
  data?: {
    id?: number | string;
    opportunityNumber?: string;
    opportunityTitle?: string;
    topAgencyDetails?: { agencyName?: string };
    agencyDetails?: { agencyName?: string };
    fundingInstrument?: string;
    applicantTypes?: Array<{ id?: string; description?: string }>;
    synopsis?: {
      synopsisDesc?: string;
      awardCeiling?: string | number;
      awardFloor?: string | number;
      responseDate?: string;
      postingDate?: string;
      applicantEligibilityDesc?: string;
    };
    forecast?: {
      forecastDesc?: string;
      awardCeiling?: string | number;
      awardFloor?: string | number;
      estApplicationResponseDate?: string;
    };
  };
}

function parseUsDate(raw?: string): Date | null {
  if (!raw || !raw.trim()) return null;
  const d = new Date(raw.trim());
  return Number.isNaN(d.getTime()) ? null : d;
}

function parseMoney(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) return raw;
  if (typeof raw === "string") {
    const cleaned = scrubJunkString(raw)?.replace(/[$,]/g, "");
    if (!cleaned) return null;
    const n = Number(cleaned);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return null;
}

function ensureUniqueSlug(
  baseText: string,
  suffixId: string,
  usedSlugs: Set<string>
): string {
  const cleanSuffix = suffixId
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 12);
  let candidate = toSlug(`${baseText}-${cleanSuffix || "grant"}`);
  if (!candidate || candidate.length < 3) {
    candidate = `grant-${cleanSuffix || Date.now()}`;
  }
  if (!usedSlugs.has(candidate)) {
    usedSlugs.add(candidate);
    return candidate;
  }
  const fallback = toSlug(
    `${baseText.slice(0, 60)}-u-${cleanSuffix || Date.now()}`
  );
  const finalSlug =
    fallback.length >= 3 ? fallback : `grant-u-${cleanSuffix || Date.now()}`;
  usedSlugs.add(finalSlug);
  return finalSlug;
}

function resolveBenefitText(
  awardFloor: number | null,
  awardCeiling: number | null,
  fallbackText: string
): string {
  if (awardCeiling && awardFloor) {
    return `$${awardFloor.toLocaleString("en-US")} – $${awardCeiling.toLocaleString("en-US")} per award`;
  }
  if (awardCeiling) {
    return `Up to $${awardCeiling.toLocaleString("en-US")} per award`;
  }
  if (awardFloor) {
    return `From $${awardFloor.toLocaleString("en-US")}`;
  }
  return fallbackText;
}

interface ExistingCatalogKeys {
  grantsGovIds: Set<string>;
  alns: Set<string>;
  urls: Set<string>;
  slugs: Set<string>;
}

async function loadExistingCatalogKeys(): Promise<ExistingCatalogKeys> {
  const existingDocs = await OpportunityModel.find(
    {},
    {
      _id: 0,
      slug: 1,
      officialApplicationUrl: 1,
      officialSourceUrl: 1,
      "categorySpecificData.grantsGovId": 1,
      "categorySpecificData.aln": 1,
    }
  ).lean();

  const grantsGovIds = new Set<string>();
  const alns = new Set<string>();
  const urls = new Set<string>();
  const slugs = new Set<string>();

  for (const doc of existingDocs) {
    if (doc.slug) slugs.add(String(doc.slug));
    if (doc.officialApplicationUrl) urls.add(String(doc.officialApplicationUrl));
    if (doc.officialSourceUrl) urls.add(String(doc.officialSourceUrl));
    const csd = doc.categorySpecificData as Record<string, unknown> | undefined;
    if (csd?.grantsGovId !== undefined && csd?.grantsGovId !== null) {
      grantsGovIds.add(String(csd.grantsGovId));
    }
    if (csd?.aln !== undefined && csd?.aln !== null) {
      alns.add(String(csd.aln).trim());
    }
  }

  return { grantsGovIds, alns, urls, slugs };
}

export interface UniversalCatchAllSweepOptions {
  dryRun?: boolean;
  includeGrantsGov?: boolean;
  includeSamAln?: boolean;
  /** Maximum newly discovered Grants.gov details to fetch in a single run (protects HTTP routes from timeouts). */
  maxNewGrantsGov?: number;
  /** Maximum newly discovered SAM Assistance Listings to upsert in a single run. */
  maxNewSamAln?: number;
}

export interface UniversalCatchAllSweepResult {
  dryRun: boolean;
  skippedAlreadyRunning: boolean;
  grantsGovScanned: number;
  grantsGovInserted: number;
  grantsGovUpdated: number;
  grantsGovSkippedExisting: number;
  samAlnScanned: number;
  samAlnInserted: number;
  samAlnUpdated: number;
  samAlnSkippedExisting: number;
  quarantinedCount: number;
  routedToCategory17Count: number;
  categoryBreakdown: Record<string, number>;
  errors: QuarantineError[];
  durationMs: number;
}

/**
 * Sweeps Grants.gov (all posted/forecasted opportunities without narrow ALN filters)
 * and SAM.gov Assistance Listings CSV, auto-classifying every unseen opportunity into
 * Categories 01-16 or safely into Category 17 (general_federal_other_grants) so zero valid
 * opportunities are dropped.
 */
export async function runUniversalCatchAllSweep(
  options?: UniversalCatchAllSweepOptions
): Promise<UniversalCatchAllSweepResult> {
  const startedAt = Date.now();
  const dryRun = Boolean(options?.dryRun);
  const includeGrantsGov = options?.includeGrantsGov !== false;
  const includeSamAln = options?.includeSamAln !== false;
  const maxNewGrantsGov = Math.max(10, options?.maxNewGrantsGov ?? 180);
  const maxNewSamAln = Math.max(10, options?.maxNewSamAln ?? 500);

  await connectToDatabase();

  const lock = await acquireSourceLock({
    sourceKey: UNIVERSAL_LOCK_KEY,
    category: "universal",
    dryRun,
  });

  if (!lock.acquired) {
    return {
      dryRun,
      skippedAlreadyRunning: true,
      grantsGovScanned: 0,
      grantsGovInserted: 0,
      grantsGovUpdated: 0,
      grantsGovSkippedExisting: 0,
      samAlnScanned: 0,
      samAlnInserted: 0,
      samAlnUpdated: 0,
      samAlnSkippedExisting: 0,
      quarantinedCount: 0,
      routedToCategory17Count: 0,
      categoryBreakdown: {},
      errors: [],
      durationMs: Date.now() - startedAt,
    };
  }

  let grantsGovScanned = 0;
  let grantsGovInserted = 0;
  let grantsGovUpdated = 0;
  let grantsGovSkippedExisting = 0;

  let samAlnScanned = 0;
  let samAlnInserted = 0;
  let samAlnUpdated = 0;
  let samAlnSkippedExisting = 0;

  let routedToCategory17Count = 0;
  const categoryBreakdown: Record<string, number> = {};
  const errors: QuarantineError[] = [];

  try {
    const existingKeys = await loadExistingCatalogKeys();
    const rawExpiresAt = new Date(Date.now() + 45 * 24 * 60 * 60 * 1000);

    // -------------------------------------------------------------------------
    // PART A: Universal Grants.gov Search2 + FetchOpportunity Sweep
    // -------------------------------------------------------------------------
    if (includeGrantsGov) {
      const PAGE_SIZE = 200;
      const MAX_PAGES = 20;
      let newFetchedCount = 0;

      for (let pageIdx = 0; pageIdx < MAX_PAGES; pageIdx++) {
        if (newFetchedCount >= maxNewGrantsGov) break;

        const searchRes = await fetchJsonWithRetry<GrantsSearchRes>(
          "https://api.grants.gov/v1/api/search2",
          {
            method: "POST",
            body: JSON.stringify({
              oppStatuses: "posted|forecasted",
              rows: PAGE_SIZE,
              startRecordNum: pageIdx * PAGE_SIZE,
            }),
            timeoutMs: 15000,
            delayAfterMs: 200,
          }
        );

        const hits = searchRes.data?.oppHits ?? [];
        if (hits.length === 0) break;

        for (const hit of hits) {
          if (newFetchedCount >= maxNewGrantsGov) break;
          if (!hit.id) continue;
          grantsGovScanned += 1;

          const oppIdStr = String(hit.id);
          const hitUrl = `https://www.grants.gov/search-results-detail/${oppIdStr}`;

          if (
            existingKeys.grantsGovIds.has(oppIdStr) ||
            existingKeys.urls.has(hitUrl)
          ) {
            grantsGovSkippedExisting += 1;
            continue;
          }

          const oppIdNum = Number(oppIdStr);
          if (!Number.isFinite(oppIdNum)) continue;

          newFetchedCount += 1;

          let detailData: GrantsDetailRes["data"] | undefined;
          try {
            const detailRes = await fetchJsonWithRetry<GrantsDetailRes>(
              "https://api.grants.gov/v1/api/fetchOpportunity",
              {
                method: "POST",
                body: JSON.stringify({ opportunityId: oppIdNum }),
                timeoutMs: 12000,
                delayAfterMs: 140,
              }
            );
            detailData = detailRes.data;
          } catch (detailErr) {
            errors.push({
              externalId: oppIdStr,
              fieldPath: "fetchOpportunity",
              reason:
                detailErr instanceof Error
                  ? detailErr.message
                  : "Failed fetching Grants.gov detail",
            });
            continue;
          }

          const stage = await checkAndStageRawPayload({
            sourceKey: UNIVERSAL_GRANTS_GOV_SOURCE_KEY,
            externalId: oppIdStr,
            payload: { hit, detail: detailData ?? null },
            mapperVersion: MAPPER_VERSION,
            dryRun,
            compactPayload: true,
            expiresAt: rawExpiresAt,
          });

          if (!stage.shouldProcess) {
            grantsGovSkippedExisting += 1;
            continue;
          }

          const rawTitle =
            scrubJunkString(
              detailData?.opportunityTitle ?? hit.title ?? ""
            ) ?? `Federal Grant ${hit.number ?? oppIdStr}`;
          const title = smartTitleCase(rawTitle).slice(0, 240);

          const agencyName = (
            scrubJunkString(detailData?.agencyDetails?.agencyName) ??
            scrubJunkString(detailData?.topAgencyDetails?.agencyName) ??
            scrubJunkString(hit.agency) ??
            "U.S. Federal Agency (Grants.gov)"
          ).slice(0, 180);

          const descHtml =
            detailData?.synopsis?.synopsisDesc ??
            detailData?.forecast?.forecastDesc ??
            "";
          const descText = sanitizeHtmlToText(descHtml);
          const awardFloor = parseMoney(
            detailData?.synopsis?.awardFloor ?? detailData?.forecast?.awardFloor
          );
          const awardCeiling = parseMoney(
            detailData?.synopsis?.awardCeiling ??
              detailData?.forecast?.awardCeiling
          );
          const openDate = parseUsDate(
            detailData?.synopsis?.postingDate ?? hit.openDate
          );
          let closeDate = parseUsDate(
            detailData?.synopsis?.responseDate ??
              detailData?.forecast?.estApplicationResponseDate ??
              hit.closeDate
          );
          if (openDate && closeDate && closeDate < openDate) closeDate = null;

          const isForecast = (hit.oppStatus ?? "").toLowerCase() === "forecasted";
          const alns = Array.isArray(hit.cfdaList)
            ? hit.cfdaList.map((c) => String(c).trim()).filter(Boolean)
            : [];

          const applicantText = (detailData?.applicantTypes ?? [])
            .map((t) => t.description ?? "")
            .join(" ");

          const classified = classifyOpportunity({
            title,
            description: descText,
            agencyName,
            agencyCode: hit.agencyCode,
            alns,
            fundingInstrument: detailData?.fundingInstrument,
            isNonprofitEligible: /nonprofit|501\(c\)|organization/i.test(
              applicantText
            ),
            isBusinessEligible: /small\s+business|for\s+profit/i.test(
              applicantText
            ),
            isIndividualEligible: /individual/i.test(applicantText),
            isStudentEligible: /student|higher\s+education/i.test(applicantText),
            isTribalOrLocalGovEligible: /city|county|state|tribal|government/i.test(
              applicantText
            ),
          });

          const primaryAln = alns[0];
          const slug = ensureUniqueSlug(
            rawTitle,
            hit.number ?? oppIdStr,
            existingKeys.slugs
          );
          existingKeys.grantsGovIds.add(oppIdStr);
          existingKeys.urls.add(hitUrl);

          const benefitText = resolveBenefitText(
            awardFloor,
            awardCeiling,
            classified.isLoanNotGrant
              ? "Federal Loan Program (Repayment Required)"
              : "Federal Competitive Grant (Grants.gov)"
          );

          const eligibilitySummary = (
            sanitizeHtmlToText(detailData?.synopsis?.applicantEligibilityDesc) ??
            (applicantText
              ? `Eligible applicants: ${applicantText.slice(0, 320)}`
              : "See official Grants.gov announcement for applicant eligibility criteria.")
          ).slice(0, 1180);

          const candidate: CanonicalListingInput = {
            canonicalKey: `univ:grantsgov:${oppIdStr}`,
            slug,
            sourceKey: UNIVERSAL_GRANTS_GOV_SOURCE_KEY,
            externalId: oppIdStr,
            fieldOwnership: "api_authoritative",
            primaryCategory: classified.primaryCategory,
            crossListedCategories: classified.crossListedCategories,
            subsection: classified.subsection,
            tags: [
              "grants-gov",
              isForecast ? "forecasted" : "posted",
              ...(primaryAln ? [`aln-${primaryAln}`] : []),
            ],
            entityType: "opportunity",
            sourceClassification: "government",
            title,
            summary: buildShortSummary(
              descText ||
                `${agencyName} Notice of Funding Opportunity (${hit.number ?? oppIdStr}).`,
              240
            ),
            description: descText ? descText.slice(0, 14500) : undefined,
            department: agencyName,
            geography: {
              country: "US",
              scope: "nationwide",
              states: ["ALL"],
              level: "federal",
            },
            audienceTypes: classified.audienceTypes,
            assistanceType: classified.assistanceType,
            isLoanNotGrant: classified.isLoanNotGrant,
            benefitAmount: {
              displayText: benefitText.slice(0, 100),
              minAmount: awardFloor,
              maxAmount: awardCeiling,
              kind: awardCeiling ? "fixed_or_cap" : "variable",
            },
            eligibility: {
              summary: eligibilitySummary,
            },
            dates: {
              openDate,
              closeDate,
              isOngoing: !closeDate,
            },
            status: isForecast ? "upcoming" : "open",
            officialApplicationUrl: hitUrl,
            officialSourceUrl: hitUrl,
            keyFacts: [
              {
                label: "Opportunity #",
                value: String(hit.number ?? oppIdStr).slice(0, 160),
                tone: "highlight",
              },
              ...(primaryAln
                ? [{ label: "ALN / CFDA", value: primaryAln.slice(0, 80) }]
                : []),
              {
                label: "NOFO Status",
                value: isForecast ? "Forecasted" : "Open on Grants.gov",
              },
            ],
            categorySpecificData: {
              grantsGovId: oppIdStr,
              opportunityNumber: hit.number,
              ...(primaryAln ? { aln: primaryAln } : {}),
              subType: classified.subsection,
              sourceClassification: "Official Government",
              isLoanNotGrant: classified.isLoanNotGrant,
            },
            mapperVersion: MAPPER_VERSION,
            fplReferenceYear: 2026,
            lastVerifiedAt: new Date(),
          };

          const up = await upsertCanonicalOpportunity(candidate, dryRun);
          if (up.action === "quarantined") {
            errors.push(...up.errors);
          } else {
            categoryBreakdown[classified.primaryCategory] =
              (categoryBreakdown[classified.primaryCategory] ?? 0) + 1;
            if (classified.primaryCategory === "17") {
              routedToCategory17Count += 1;
            }
            if (up.action === "inserted") {
              grantsGovInserted += 1;
            } else {
              grantsGovUpdated += 1;
            }
          }
        }

        if (hits.length < PAGE_SIZE) break;
      }
    }

    // -------------------------------------------------------------------------
    // PART B: Universal SAM.gov Assistance Listings CSV Stream Sweep
    // -------------------------------------------------------------------------
    if (includeSamAln) {
      const csvResponse = await fetch(FALLBACK_SAM_ALN_CSV_URL, {
        method: "GET",
        cache: "no-store",
        signal: AbortSignal.timeout(180_000),
      });

      if (!csvResponse.ok || !csvResponse.body) {
        throw new Error(
          `SAM Assistance Listings CSV HTTP ${csvResponse.status}`
        );
      }

      const webBody =
        csvResponse.body as unknown as NodeWebReadableStream<Uint8Array>;
      const nodeStream = Readable.fromWeb(webBody);
      const csvParser = parse({
        columns: true,
        bom: true,
        skip_empty_lines: true,
        relax_quotes: true,
        relax_column_count: true,
        trim: true,
      });

      nodeStream.on("error", (err) => csvParser.destroy(err));
      nodeStream.pipe(csvParser);

      let newAlnProcessed = 0;

      for await (const rawRow of csvParser) {
        if (newAlnProcessed >= maxNewSamAln) {
          nodeStream.destroy();
          break;
        }

        const row = rawRow as Record<string, string | undefined>;
        samAlnScanned += 1;

        const aln = (
          row["Program Number"] ??
          row["program_number"] ??
          ""
        ).trim();
        const rawTitle = scrubJunkString(
          row["Program Title"] ?? row["program_title"] ?? ""
        );
        if (!aln || !rawTitle) continue;

        if (existingKeys.alns.has(aln)) {
          samAlnSkippedExisting += 1;
          continue;
        }

        const objectives = sanitizeHtmlToText(
          row["Objectives"] ?? row["objectives"] ?? ""
        );
        const beneficiary = sanitizeHtmlToText(
          row["Beneficiary Eligibility"] ?? row["beneficiary_eligibility"] ?? ""
        );
        const appProc = sanitizeHtmlToText(
          row["Application Procedure"] ?? row["application_procedure"] ?? ""
        );
        const agency = (
          scrubJunkString(
            row["Federal Agency"] ?? row["federal_agency"] ?? ""
          ) ?? "U.S. Federal Agency (SAM.gov)"
        ).slice(0, 180);

        const websiteRaw = scrubJunkString(
          row["Website Address"] ?? row["website_address"] ?? ""
        );
        const officialUrl =
          websiteRaw && /^https?:\/\//i.test(websiteRaw)
            ? websiteRaw
            : `https://sam.gov/fal/${encodeURIComponent(aln)}/view`;

        newAlnProcessed += 1;

        const externalId = `sam-aln-${aln}`;
        const stage = await checkAndStageRawPayload({
          sourceKey: UNIVERSAL_SAM_ALN_SOURCE_KEY,
          externalId,
          payload: {
            aln,
            title: rawTitle,
            agency,
            objectives: objectives?.slice(0, 2000),
            officialUrl,
          },
          mapperVersion: MAPPER_VERSION,
          dryRun,
          compactPayload: true,
          expiresAt: rawExpiresAt,
        });

        if (!stage.shouldProcess) {
          samAlnSkippedExisting += 1;
          continue;
        }

        const classified = classifyOpportunity({
          title: rawTitle,
          description: objectives,
          agencyName: agency,
          alns: [aln],
          fundingInstrument: row["Types of Assistance"] ?? "",
        });

        const title = `${smartTitleCase(rawTitle)} (ALN ${aln})`.slice(0, 240);
        const slug = ensureUniqueSlug(
          rawTitle,
          `aln-${aln}`,
          existingKeys.slugs
        );
        existingKeys.alns.add(aln);

        const candidate: CanonicalListingInput = {
          canonicalKey: `univ:sam-aln:${aln}`,
          slug,
          sourceKey: UNIVERSAL_SAM_ALN_SOURCE_KEY,
          externalId,
          fieldOwnership: "api_authoritative",
          primaryCategory: classified.primaryCategory,
          crossListedCategories: classified.crossListedCategories,
          subsection: classified.subsection,
          tags: ["sam-assistance-listing", `aln-${aln}`],
          entityType: "programme",
          sourceClassification: "government",
          title,
          summary: buildShortSummary(
            objectives ||
              `Official federal Assistance Listing ${aln} administered by ${agency}.`,
            240
          ),
          description:
            [objectives, beneficiary]
              .filter(Boolean)
              .join("\n\n")
              .slice(0, 14500) || undefined,
          department: agency,
          geography: {
            country: "US",
            scope: "nationwide",
            states: ["ALL"],
            level: "federal",
          },
          audienceTypes: classified.audienceTypes,
          assistanceType: classified.assistanceType,
          isLoanNotGrant: classified.isLoanNotGrant,
          benefitAmount: {
            displayText: `Official Federal ALN ${aln} Program`,
            minAmount: null,
            maxAmount: null,
            kind: "variable",
          },
          eligibility: {
            summary: (
              beneficiary || "See official federal Assistance Listing criteria."
            ).slice(0, 1180),
            criteria: beneficiary ? [beneficiary.slice(0, 500)] : [],
          },
          applicationProcedure: appProc ? [appProc.slice(0, 500)] : [],
          dates: {
            isOngoing: true,
            renewalPeriod: "Annual / Statutory Continuing",
          },
          status: "open",
          officialApplicationUrl: officialUrl,
          officialSourceUrl: officialUrl,
          keyFacts: [
            {
              label: "Assistance Listing",
              value: `ALN ${aln}`,
              tone: "highlight",
            },
            { label: "Data Source", value: "SAM.gov Assistance Listings CSV" },
          ],
          categorySpecificData: {
            aln,
            subType: classified.subsection,
            sourceClassification: "Official Government",
            isLoanNotGrant: classified.isLoanNotGrant,
          },
          mapperVersion: MAPPER_VERSION,
          fplReferenceYear: 2026,
          lastVerifiedAt: new Date(),
        };

        const up = await upsertCanonicalOpportunity(candidate, dryRun);
        if (up.action === "quarantined") {
          errors.push(...up.errors);
        } else {
          categoryBreakdown[classified.primaryCategory] =
            (categoryBreakdown[classified.primaryCategory] ?? 0) + 1;
          if (classified.primaryCategory === "17") {
            routedToCategory17Count += 1;
          }
          if (up.action === "inserted") {
            samAlnInserted += 1;
          } else {
            samAlnUpdated += 1;
          }
        }
      }
    }

    const totalInserted = grantsGovInserted + samAlnInserted;
    const totalUpdated = grantsGovUpdated + samAlnUpdated;
    const totalSkipped = grantsGovSkippedExisting + samAlnSkippedExisting;

    const syncSummary: SyncSourceResult = {
      sourceKey: UNIVERSAL_LOCK_KEY,
      dryRun,
      status:
        errors.length > 0 && totalInserted + totalUpdated === 0
          ? "failed"
          : "completed",
      fetchedCount: grantsGovScanned + samAlnScanned,
      insertedCount: totalInserted,
      updatedCount: totalUpdated,
      unchangedSkipped: totalSkipped,
      needsReviewCount: 0,
      quarantinedCount: errors.length,
      errors,
      durationMs: Date.now() - startedAt,
    };

    await finalizeSourceRun({
      runId: lock.runId,
      result: syncSummary,
      errors,
    });

    return {
      dryRun,
      skippedAlreadyRunning: false,
      grantsGovScanned,
      grantsGovInserted,
      grantsGovUpdated,
      grantsGovSkippedExisting,
      samAlnScanned,
      samAlnInserted,
      samAlnUpdated,
      samAlnSkippedExisting,
      quarantinedCount: errors.length,
      routedToCategory17Count,
      categoryBreakdown,
      errors: errors.slice(0, 25),
      durationMs: Date.now() - startedAt,
    };
  } catch (err) {
    await finalizeSourceRun({
      runId: lock.runId,
      result: {
        sourceKey: UNIVERSAL_LOCK_KEY,
        dryRun,
        status: "failed",
        fetchedCount: grantsGovScanned + samAlnScanned,
        insertedCount: grantsGovInserted + samAlnInserted,
        updatedCount: grantsGovUpdated + samAlnUpdated,
        unchangedSkipped: grantsGovSkippedExisting + samAlnSkippedExisting,
        needsReviewCount: 0,
        quarantinedCount: errors.length + 1,
        errors,
        durationMs: Date.now() - startedAt,
      },
    }).catch(() => undefined);
    throw err;
  }
}
