import { STATE_AG_PORTALS } from "@/config/geography/state-ag-portals";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertServiceProvider } from "@/services/ingestion/lib/upsert-provider";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "cat13_providers";

const SARE_REGIONS = [
  {
    id: "ne",
    name: "Northeast SARE — Sustainable Agriculture Research & Education",
    state: "VT",
    city: "South Burlington",
    url: "https://northeast.sare.org/",
    notes: "Covers CT, DE, DC, ME, MD, MA, NH, NJ, NY, PA, RI, VT, WV — Farmer Grants up to $30,000.",
  },
  {
    id: "nc",
    name: "North Central SARE — Sustainable Agriculture Research & Education",
    state: "MN",
    city: "Saint Paul",
    url: "https://northcentral.sare.org/",
    notes: "Covers IL, IN, IA, KS, MI, MN, MO, NE, ND, OH, SD, WI — Farmer Rancher Grants up to $15k–$30k.",
  },
  {
    id: "s",
    name: "Southern SARE — Sustainable Agriculture Research & Education",
    state: "GA",
    city: "Griffin",
    url: "https://southern.sare.org/",
    notes: "Covers AL, AR, FL, GA, KY, LA, MS, NC, OK, SC, TN, TX, VA — Producer Grants up to $20k.",
  },
  {
    id: "w",
    name: "Western SARE — Sustainable Agriculture Research & Education",
    state: "MT",
    city: "Bozeman",
    url: "https://western.sare.org/",
    notes: "Covers AK, AZ, CA, CO, HI, ID, MT, NV, NM, OR, UT, WA, WY — Farmer/Rancher Grants.",
  },
];

export async function syncCat13Providers(
  dryRun: boolean
): Promise<SyncSourceResult> {
  const startedAt = Date.now();
  let unchangedSkipped = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  const errors: QuarantineError[] = [];

  const records = [
    ...STATE_AG_PORTALS.flatMap((st) => [
      {
        canonicalKey: `cat13:provider:state-ag:${st.state}`,
        externalId: `cat13-state-ag-${st.state.toLowerCase()}`,
        parentCanonicalKeys: [`cat13:state-ag:${st.state}`, "cat13:federal:scbgp-ams-10.170"],
        name: st.agencyName,
        providerType: "state_dept_of_ag",
        sourceClassification: "government" as const,
        state: st.state,
        city: st.city,
        phone: st.phone,
        notes: `Administers ${st.stateName} Specialty Crop Block Grants (SCBGP), Organic Cost-Share, and state ag equipment grants.`,
        officialUrl: st.agPortalUrl,
      },
      {
        canonicalKey: `cat13:provider:usda-state:${st.state}`,
        externalId: `cat13-usda-state-${st.state.toLowerCase()}`,
        parentCanonicalKeys: ["cat13:federal:eqip-nrcs-10.912", "cat13:federal:fsa-microloans-10.406"],
        name: `USDA Farm Service Agency & NRCS State Hub — ${st.stateName}`,
        providerType: "usda_state_office",
        sourceClassification: "government" as const,
        state: st.state,
        city: st.city,
        phone: undefined,
        notes: `Issues free FSA Farm & Tract Numbers, administers County Service Centers (EQIP/CSP/LFP/Emergency Loans) across ${st.stateName}.`,
        officialUrl: "https://offices.sc.egov.usda.gov/locator/app",
      },
    ]),
    ...SARE_REGIONS.map((s) => ({
      canonicalKey: `cat13:provider:sare:${s.id}`,
      externalId: `cat13-sare-${s.id}`,
      parentCanonicalKeys: ["cat13:federal:sare-10.215"],
      name: s.name,
      providerType: "regional_sare_center",
      sourceClassification: "nonprofit_community" as const,
      state: s.state,
      city: s.city,
      phone: undefined,
      notes: s.notes,
      officialUrl: s.url,
    })),
  ];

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

    const resUpsert = await upsertServiceProvider(
      {
        canonicalKey: rec.canonicalKey,
        sourceKey: SOURCE_KEY,
        externalId: rec.externalId,
        parentCanonicalKeys: rec.parentCanonicalKeys,
        primaryCategory: "13",
        name: rec.name,
        providerType: rec.providerType,
        sourceClassification: rec.sourceClassification,
        status: "open",
        geography: {
          state: rec.state,
          city: rec.city,
        },
        phone: rec.phone,
        notes: rec.notes,
        officialUrl: rec.officialUrl,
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
    fetchedCount: records.length,
    insertedCount,
    updatedCount,
    unchangedSkipped,
    quarantinedCount: errors.length,
    needsReviewCount: 0,
    errors: errors.slice(0, 20),
    durationMs: Date.now() - startedAt,
  };
}
