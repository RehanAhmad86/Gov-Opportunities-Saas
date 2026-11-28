import {
  ACL_PENSION_PROJECTS,
  STATE_AGING_TAX_PORTALS,
} from "@/config/geography/state-aging-tax-portals";
import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { sanitizeHtmlToText, smartTitleCase } from "@/lib/validation/sanitize-html";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertServiceProvider } from "@/services/ingestion/lib/upsert-provider";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "cat15_providers";

// Standard non-.NET User-Agent required per CMS Provider Data Akamai rules
const CMS_UA = "FindGovAid-Cat15-Ingestion/1.0 (+https://findgovaid.example)";

interface CmsHomeHealthRow {
  state?: string;
  cms_certification_number_ccn?: string;
  provider_name?: string;
  address?: string;
  citytown?: string;
  zip_code?: string;
  telephone_number?: string;
  type_of_ownership?: string;
  quality_of_patient_care_star_rating?: string;
}

interface CmsDatastoreRes {
  results?: CmsHomeHealthRow[];
}

function formatUsPhone(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  let digits = raw.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("1")) digits = digits.slice(1);
  if (digits.length < 10) return undefined;
  digits = digits.slice(0, 10);
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
}

export async function syncCat15Providers(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const records: Array<{
    canonicalKey: string;
    externalId: string;
    parentCanonicalKeys: string[];
    name: string;
    providerType: string;
    sourceClassification: "government" | "nonprofit_community";
    state: string;
    city?: string;
    zip?: string;
    address?: string;
    phone?: string;
    notes: string;
    officialUrl: string;
  }> = [
    ...STATE_AGING_TAX_PORTALS.map((st) => ({
      canonicalKey: `cat15:provider:sua:${st.state}`,
      externalId: `cat15-sua-${st.state.toLowerCase()}`,
      parentCanonicalKeys: [
        `cat15:state-tax-aging:${st.state}`,
        "cat15:federal:oaa-title-iii-meals-caregiver",
        "cat15:federal:medicaid-1915c-hcbs-mfp",
      ],
      name: st.agencyName,
      providerType: "state_unit_on_aging",
      sourceClassification: "government" as const,
      state: st.state,
      city: st.city,
      phone: st.phone,
      notes: `${st.stateName} State Unit on Aging & Area Agency on Aging (AAA) network. Senior Property Relief (${st.minAgePropertyRelief}+): ${st.propertyReliefSummary}`,
      officialUrl: st.agingPortalUrl,
    })),
    {
      canonicalKey: "cat15:provider:eldercare-locator-national",
      externalId: "cat15-eldercare-locator",
      parentCanonicalKeys: ["cat15:federal:oaa-title-iii-meals-caregiver"],
      name: "Eldercare Locator (ACL / USAging National 618+ AAA Directory)",
      providerType: "aaa_eldercare_hub",
      sourceClassification: "government",
      state: "DC",
      city: "Washington",
      phone: "800-677-1116",
      notes:
        "Free federal public service connecting older adults (60+) & caregivers with local Area Agencies on Aging, Meals on Wheels, transportation, and caregiver respite.",
      officialUrl: "https://eldercare.acl.gov/home",
    },
    {
      canonicalKey: "cat15:provider:pensionhelp-america-national",
      externalId: "cat15-pensionhelp-america",
      parentCanonicalKeys: ["cat15:federal:acl-pension-counseling-93-048"],
      name: "PensionHelp America (Nationwide Free Pension Recovery Network)",
      providerType: "pension_counseling_project",
      sourceClassification: "nonprofit_community",
      state: "DC",
      city: "Washington",
      phone: "202-296-3776",
      notes:
        "Routes workers & retirees to the 6 ACL regional pension counseling legal projects, PBGC Missing Participants, and EBSA Advisors at $0 cost.",
      officialUrl: "https://www.pensionhelp.org/",
    },
    ...ACL_PENSION_PROJECTS.map((proj) => ({
      canonicalKey: `cat15:provider:acl-pension:${proj.id}`,
      externalId: `cat15-acl-pension-${proj.id}`,
      parentCanonicalKeys: ["cat15:federal:acl-pension-counseling-93-048"],
      name: proj.name,
      providerType: "pension_counseling_project",
      sourceClassification: "nonprofit_community" as const,
      state: proj.statesCovered[0],
      city: proj.city,
      phone: proj.phone,
      notes: `${proj.regionLabel} — Covers ${proj.statesCovered.join(", ")}. Free pension legal help & lost retirement plan recovery (no age/income cap).`,
      officialUrl: proj.url,
    })),
  ];

  // Fetch Medicare-certified Home Health Care Agencies from CMS Provider Data (dataset 6jpm-sxkc)
  const targetCmsStates = [
    "CA", "TX", "FL", "NY", "PA", "IL", "OH", "MI", "NC", "GA",
    "AZ", "NJ", "WA", "MA", "VA", "MN", "CO", "TN",
  ];
  const seenCcns = new Set<string>();

  for (const stCode of targetCmsStates) {
    try {
      const res = await fetchJsonWithRetry<CmsDatastoreRes>(
        `https://data.cms.gov/provider-data/api/1/datastore/query/6jpm-sxkc/0?limit=5&conditions[0][property]=state&conditions[0][value]=${stCode}`,
        {
          headers: {
            "User-Agent": CMS_UA,
            Accept: "application/json",
          },
          timeoutMs: 15000,
          retries: 1,
          delayAfterMs: 120,
        }
      );

      for (const row of res.results ?? []) {
        const ccn = row.cms_certification_number_ccn?.trim();
        const rawName = sanitizeHtmlToText(row.provider_name)?.trim();
        const state = row.state?.trim().toUpperCase();
        if (!ccn || seenCcns.has(ccn) || !rawName || !state || state.length !== 2) {
          continue;
        }
        seenCcns.add(ccn);

        const star = row.quality_of_patient_care_star_rating?.trim();
        const own = row.type_of_ownership?.trim();

        records.push({
          canonicalKey: `cat15:provider:cms-hha:${ccn}`,
          externalId: `cms-hha-${ccn}`,
          parentCanonicalKeys: [
            "cat15:federal:medicare-pace-all-inclusive-care",
            "cat15:federal:medicaid-1915c-hcbs-mfp",
          ],
          name: smartTitleCase(rawName),
          providerType: "cms_home_health_agency",
          sourceClassification: "government",
          state,
          city: row.citytown ? smartTitleCase(row.citytown) : undefined,
          zip: row.zip_code ? row.zip_code.slice(0, 5) : undefined,
          address: row.address ? smartTitleCase(row.address) : undefined,
          phone: formatUsPhone(row.telephone_number),
          notes: [
            `CMS-certified Home Health Agency (CCN ${ccn}).`,
            star && star !== "-" ? `Patient Care Star Rating: ${star}/5.` : null,
            own ? `Ownership: ${own}.` : null,
          ]
            .filter(Boolean)
            .join(" "),
          officialUrl: `https://www.medicare.gov/care-compare/details/home-health/${ccn}`,
        });
      }
    } catch (err) {
      errors.push({
        externalId: `cms-6jpm-sxkc-${stCode}`,
        fieldPath: "cms_fetch",
        reason: err instanceof Error ? err.message : `Failed CMS Home Health fetch (${stCode})`,
      });
    }
  }

  for (const rec of records) {
    const stage = await checkAndStageRawPayload({
      sourceKey: SOURCE_KEY,
      externalId: rec.externalId,
      payload: rec,
      mapperVersion: MAPPER_VERSION,
      dryRun,
    });

    if (!stage.shouldProcess) {
      unchangedSkipped += 1;
      continue;
    }

    const up = await upsertServiceProvider(
      {
        canonicalKey: rec.canonicalKey,
        sourceKey: SOURCE_KEY,
        externalId: rec.externalId,
        parentCanonicalKeys: rec.parentCanonicalKeys,
        primaryCategory: "15",
        name: rec.name,
        providerType: rec.providerType,
        sourceClassification: rec.sourceClassification,
        status: "open",
        geography: {
          state: rec.state,
          city: rec.city,
          zip: rec.zip,
          address: rec.address,
        },
        phone: rec.phone,
        notes: rec.notes,
        officialUrl: rec.officialUrl,
        lastVerifiedAt: new Date(),
      },
      dryRun
    );

    if (up.action === "quarantined") {
      errors.push(...up.errors);
    } else if (up.action === "inserted") {
      insertedCount += 1;
    } else {
      updatedCount += 1;
    }
  }

  return {
    sourceKey: SOURCE_KEY,
    dryRun,
    status: errors.length > 0 && insertedCount + updatedCount === 0 && unchangedSkipped === 0 ? "failed" : "completed",
    fetchedCount: records.length,
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors,
    durationMs: Date.now() - startedAt,
  };
}
