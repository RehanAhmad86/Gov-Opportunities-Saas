import { STATE_COMMUNITY_PORTALS } from "@/config/geography/state-community-portals";
import { fetchJsonWithRetry } from "@/lib/http/rate-limited-fetch";
import { checkAndStageRawPayload } from "@/services/ingestion/lib/raw-staging";
import { upsertServiceProvider } from "@/services/ingestion/lib/upsert-provider";
import type { QuarantineError, SyncSourceResult } from "@/types/ingestion";

const MAPPER_VERSION = 1;
const SOURCE_KEY = "cat17_providers";

interface SocrataCatalogRes {
  results?: Array<{
    resource?: {
      id?: string;
      name?: string;
      description?: string;
    };
    metadata?: { domain?: string };
    link?: string;
  }>;
}

export async function syncCat17Providers(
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
    city: string;
    phone?: string;
    notes: string;
    officialUrl: string;
  }> = [
    ...STATE_COMMUNITY_PORTALS.map((st) => ({
      canonicalKey: `cat17:provider:state-oem:${st.state}`,
      externalId: `cat17-state-oem-${st.state.toLowerCase()}`,
      parentCanonicalKeys: [
        `cat17:state-community:${st.state}`,
        "cat17:federal:fema-ihp-disaster-assistance",
        "cat17:federal:usa-gov-unclaimed-money-and-naupa",
      ],
      name: st.oemName,
      providerType: "state_oem_unclaimed_office",
      sourceClassification: "government" as const,
      state: st.state,
      city: st.oemCity,
      phone: st.oemPhone,
      notes: `${st.stateName} Emergency Management & Unclaimed Property (${st.unclaimedUrl}). Library perks: ${st.libraryPassNote}.`.slice(
        0,
        500
      ),
      officialUrl: st.oemUrl,
    })),
    {
      canonicalKey: "cat17:provider:211-helpline-national",
      externalId: "cat17-211-hub",
      parentCanonicalKeys: ["cat17:nonprofit:211-national-community-helpline"],
      name: "211.org National Helpline (Nonprofit / Community Safety Net)",
      providerType: "community_211_food_hub",
      sourceClassification: "nonprofit_community",
      state: "VA",
      city: "Alexandria",
      phone: "866-211-9966",
      notes:
        "NONPROFIT / COMMUNITY SERVICE: Dial 211 nationwide 24/7 for emergency food, shelter, utility/rent assistance, and local crisis stabilization.",
      officialUrl: "https://www.211.org/",
    },
    {
      canonicalKey: "cat17:provider:feeding-america-network",
      externalId: "cat17-feeding-america-hub",
      parentCanonicalKeys: ["cat17:nonprofit:feeding-america-food-bank-network"],
      name: "Feeding America National Food Bank Locator (Nonprofit / Community)",
      providerType: "community_211_food_hub",
      sourceClassification: "nonprofit_community",
      state: "IL",
      city: "Chicago",
      phone: "800-771-2303",
      notes:
        "NONPROFIT / COMMUNITY SERVICE: Connects households to 200+ regional Feeding America food banks & 60,000+ neighborhood pantries.",
      officialUrl: "https://www.feedingamerica.org/find-your-local-foodbank",
    },
    {
      canonicalKey: "cat17:provider:efsp-united-way-board",
      externalId: "cat17-efsp-hub",
      parentCanonicalKeys: ["cat17:federal:fema-efsp-and-usda-tefap"],
      name: "Emergency Food and Shelter Program (EFSP) Local Boards Directory",
      providerType: "community_211_food_hub",
      sourceClassification: "nonprofit_community",
      state: "VA",
      city: "Alexandria",
      notes:
        "FEMA-funded Emergency Food and Shelter Program (97.024) administered locally through United Way & nonprofit/faith-based partner boards.",
      officialUrl: "https://www.efsp.unitedway.org/efsp/website/index.cfm",
    },
    {
      canonicalKey: "cat17:provider:usac-lifeline-verifier",
      externalId: "cat17-usac-lifeline",
      parentCanonicalKeys: ["cat17:federal:fcc-lifeline-connectivity-discount"],
      name: "USAC Lifeline National Verifier ($9.25/mo · $34.25/mo Tribal)",
      providerType: "consumer_protection_hub",
      sourceClassification: "government",
      state: "DC",
      city: "Washington",
      phone: "800-234-9473",
      notes:
        "Official FCC/USAC portal to verify <=135% FPL or SNAP/Medicaid eligibility for Lifeline phone and broadband discounts.",
      officialUrl: "https://www.lifelinesupport.org/",
    },
    {
      canonicalKey: "cat17:provider:ftc-identitytheft-cfpb-cpsc",
      externalId: "cat17-consumer-hub",
      parentCanonicalKeys: ["cat17:federal:ftc-cfpb-cpsc-consumer-protection-recalls"],
      name: "FTC IdentityTheft.gov · CFPB Complaints · CPSC Recalls Center",
      providerType: "consumer_protection_hub",
      sourceClassification: "government",
      state: "DC",
      city: "Washington",
      phone: "855-411-2372",
      notes:
        "Official federal consumer protection, identity recovery plans, CFPB financial complaint intake, and SaferProducts.gov recall lookup.",
      officialUrl: "https://www.identitytheft.gov/",
    },
    {
      canonicalKey: "cat17:provider:imls-public-libraries-hub",
      externalId: "cat17-imls-hub",
      parentCanonicalKeys: ["cat17:federal:imls-public-libraries-museum-and-park-passes"],
      name: "IMLS Public Libraries & State Cultural Pass Hub",
      providerType: "civic_library_311_hub",
      sourceClassification: "government",
      state: "DC",
      city: "Washington",
      phone: "202-653-4700",
      notes:
        "Official federal agency supporting 9,000+ public library systems (ALN 45.310), museum passes, Wi-Fi hotspots, and digital skills labs.",
      officialUrl: "https://www.imls.gov/",
    },
  ];

  // Fetch live municipal 311 / civic service datasets from Socrata Discovery API
  try {
    const socrataRes = await fetchJsonWithRetry<SocrataCatalogRes>(
      "https://api.us.socrata.com/api/catalog/v1?q=311%20service%20requests&limit=8&only=datasets",
      { timeoutMs: 12000, retries: 1 }
    );

    const domainStates: Record<string, { state: string; city: string }> = {
      "data.cityofnewyork.us": { state: "NY", city: "New York" },
      "data.kcmo.org": { state: "MO", city: "Kansas City" },
      "data.nola.gov": { state: "LA", city: "New Orleans" },
      "data.seattle.gov": { state: "WA", city: "Seattle" },
      "data.sfgov.org": { state: "CA", city: "San Francisco" },
      "data.cityofchicago.org": { state: "IL", city: "Chicago" },
      "data.austintexas.gov": { state: "TX", city: "Austin" },
      "data.princegeorgescountymd.gov": { state: "MD", city: "Upper Marlboro" },
    };

    for (const r of socrataRes.results ?? []) {
      const id = r.resource?.id?.trim();
      const name = r.resource?.name?.trim();
      const domain = r.metadata?.domain?.trim();
      const geo = domain ? domainStates[domain] : undefined;
      if (!id || !name || !domain || !geo) continue;

      records.push({
        canonicalKey: `cat17:provider:socrata311:${id}`,
        externalId: `socrata-311-${id}`,
        parentCanonicalKeys: ["cat17:federal:imls-public-libraries-museum-and-park-passes"],
        name: `${geo.city} Civic 311 Dataset — ${name}`.slice(0, 195),
        providerType: "civic_library_311_hub",
        sourceClassification: "government",
        state: geo.state,
        city: geo.city,
        notes: `Live Socrata municipal 311 open-data feed (${domain}, dataset ${id}).`.slice(0, 500),
        officialUrl: r.link?.startsWith("http")
          ? r.link
          : `https://${domain}/d/${id}`,
      });
    }
  } catch {
    // resilient fallback if Socrata catalog throttles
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
        primaryCategory: "17",
        name: rec.name,
        providerType: rec.providerType,
        sourceClassification: rec.sourceClassification,
        status: "open",
        geography: {
          state: rec.state,
          city: rec.city,
        },
        ...(rec.phone ? { phone: rec.phone } : {}),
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
