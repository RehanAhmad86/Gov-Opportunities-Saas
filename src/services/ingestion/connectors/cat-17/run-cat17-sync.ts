import { syncCat17Providers } from "@/services/ingestion/connectors/cat-17/cat17-providers.adapter";
import { syncCuratedCat17 } from "@/services/ingestion/connectors/cat-17/curated-cat17.adapter";
import { syncDataGovCatalogCat17 } from "@/services/ingestion/connectors/cat-17/datagov-catalog.adapter";
import { syncFederalRegisterCat17 } from "@/services/ingestion/connectors/cat-17/federal-register.adapter";
import { syncGrantsGovCat17 } from "@/services/ingestion/connectors/cat-17/grants-gov.adapter";
import { syncOpenFemaDisastersCat17 } from "@/services/ingestion/connectors/cat-17/openfema-disasters.adapter";
import { syncSamCsvCat17 } from "@/services/ingestion/connectors/cat-17/sam-csv.adapter";
import { syncStateCommunityCat17 } from "@/services/ingestion/connectors/cat-17/state-community-portals.adapter";
import { syncUsaspendingCat17 } from "@/services/ingestion/connectors/cat-17/usaspending.adapter";
import {
  runCategorySync,
  type BatchNumber,
  type CategorySourceDefinition,
} from "@/services/ingestion/lib/run-category-sync";
import type { SyncSourceResult } from "@/types/ingestion";

const CAT17_SOURCES: CategorySourceDefinition[] = [
  {
    batch: 1,
    sourceKey: "federal_register_cat17",
    sourceName: "Federal Register API v1 (FEMA, FCC Lifeline, FTC & CPSC Recalls)",
    department: "National Archives / Federal Register",
    sourceType: "api",
    endpointOrUrl: "https://www.federalregister.gov/api/v1/documents.json",
    updateFrequency: "Daily",
    runner: syncFederalRegisterCat17,
  },
  {
    batch: 1,
    sourceKey: "usaspending_cat17",
    sourceName: "USAspending.gov API v2 (Cat. 17 FEMA BRIC/HMGP/PA/EFSP, IMLS Libraries, TEFAP & CDBG)",
    department: "U.S. Department of the Treasury",
    sourceType: "api",
    endpointOrUrl: "https://api.usaspending.gov/api/v2/search/spending_by_category/cfda/",
    updateFrequency: "Weekly",
    runner: syncUsaspendingCat17,
  },
  {
    batch: 2,
    sourceKey: "curated_cat17",
    sourceName:
      "Curated Cat. 17 FEMA IHP ($46.4k FY27), BRIC, SBA Disaster Loans, 211/Feeding America, Lifeline & Closed ACP, Unclaimed Money & AK PFD",
    department: "FEMA / SBA / FCC / FTC / CFPB / IMLS / 211 / NAUPA",
    sourceType: "download",
    endpointOrUrl: "https://www.fema.gov/assistance/individual",
    updateFrequency: "Weekly",
    runner: syncCuratedCat17,
  },
  {
    batch: 2,
    sourceKey: "sam_csv_cat17",
    sourceName: "SAM.gov Assistance Listings CC0 Bulk CSV (Cat. 17 FEMA, IMLS, CDBG & TEFAP ALNs)",
    department: "U.S. General Services Administration (SAM.gov)",
    sourceType: "download",
    endpointOrUrl:
      "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv",
    updateFrequency: "Weekly",
    runner: syncSamCsvCat17,
  },
  {
    batch: 3,
    sourceKey: "openfema_disasters_cat17",
    sourceName: "OpenFEMA API v2 (Live DisasterDeclarationsSummaries · IA vs. PA & FY26/27 Caps)",
    department: "Federal Emergency Management Agency (OpenFEMA v2)",
    sourceType: "api",
    endpointOrUrl: "https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries",
    updateFrequency: "Daily",
    runner: syncOpenFemaDisastersCat17,
  },
  {
    batch: 3,
    sourceKey: "grants_gov_cat17",
    sourceName: "Grants.gov Public API (DHS-FEMA, USDA-FNS, HUD & CNCS Community/Disaster NOFOs)",
    department: "Grants.gov / FEMA / USDA-FNS / HUD / AmeriCorps",
    sourceType: "api",
    endpointOrUrl: "https://api.grants.gov/v1/api/search2",
    updateFrequency: "Daily",
    runner: syncGrantsGovCat17,
  },
  {
    batch: 4,
    sourceKey: "state_community_cat17",
    sourceName: "50-State + DC Emergency Mgmt (OEM), NAUPA Unclaimed Property & Public Library Passes",
    department: "State OEMs & State Unclaimed Property Offices",
    sourceType: "download",
    endpointOrUrl: "https://www.unclaimed.org/",
    updateFrequency: "Monthly",
    runner: syncStateCommunityCat17,
  },
  {
    batch: 4,
    sourceKey: "cat17_providers",
    sourceName: "51 State OEM/Unclaimed Offices, 211 & Feeding America (Nonprofit), Consumer Hubs & Socrata 311",
    department: "State OEMs / 211 / Feeding America / USAC / CPSC / Socrata",
    sourceType: "api",
    endpointOrUrl: "https://www.211.org/",
    updateFrequency: "Monthly",
    runner: syncCat17Providers,
  },
  {
    batch: 4,
    sourceKey: "datagov_v4_cat17",
    sourceName: "Data.gov Catalog v4 (OpenFEMA, CPSC Recalls & IMLS Public Library Datasets)",
    department: "U.S. General Services Administration (Data.gov)",
    sourceType: "api",
    endpointOrUrl: "https://api.gsa.gov/technology/datagov/v4/search",
    updateFrequency: "Monthly",
    authRequirement: "free_api_key",
    runner: syncDataGovCatalogCat17,
  },
];

export async function runCategory17Sync(options: {
  dryRun?: boolean;
  sourceFilter?: string;
  batchFilter?: BatchNumber;
}): Promise<SyncSourceResult[]> {
  return runCategorySync("17", CAT17_SOURCES, options);
}
