import { syncCuratedCat14 } from "@/services/ingestion/connectors/cat-14/curated-cat14.adapter";
import { syncDataGovCatalogCat14 } from "@/services/ingestion/connectors/cat-14/datagov-catalog.adapter";
import { syncCat14Providers } from "@/services/ingestion/connectors/cat-14/epa-envirofacts-providers.adapter";
import { syncFederalRegisterCat14 } from "@/services/ingestion/connectors/cat-14/federal-register.adapter";
import { syncGrantsGovCat14 } from "@/services/ingestion/connectors/cat-14/grants-gov.adapter";
import { syncSamCsvCat14 } from "@/services/ingestion/connectors/cat-14/sam-csv.adapter";
import { syncStateEnvCat14 } from "@/services/ingestion/connectors/cat-14/state-env-portals.adapter";
import { syncUsaspendingCat14 } from "@/services/ingestion/connectors/cat-14/usaspending.adapter";
import {
  runCategorySync,
  type BatchNumber,
  type CategorySourceDefinition,
} from "@/services/ingestion/lib/run-category-sync";
import type { SyncSourceResult } from "@/types/ingestion";

const CAT14_SOURCES: CategorySourceDefinition[] = [
  {
    batch: 1,
    sourceKey: "federal_register_cat14",
    sourceName: "Federal Register API v1 (EPA, USFWS, NOAA & IRS Clean-Tech Notices)",
    department: "National Archives / Federal Register",
    sourceType: "api",
    endpointOrUrl: "https://www.federalregister.gov/api/v1/documents.json",
    updateFrequency: "Daily",
    runner: syncFederalRegisterCat14,
  },
  {
    batch: 1,
    sourceKey: "usaspending_cat14",
    sourceName: "USAspending.gov API v2 (Category 14 EPA CWSRF/DWSRF, Brownfields, SWIFR, WaterSMART, USFWS & USFS)",
    department: "U.S. Department of the Treasury",
    sourceType: "api",
    endpointOrUrl:
      "https://api.usaspending.gov/api/v2/search/spending_by_category/cfda/",
    updateFrequency: "Weekly",
    runner: syncUsaspendingCat14,
  },
  {
    batch: 2,
    sourceKey: "curated_cat14",
    sourceName:
      "Curated Cat. 14 EPA Brownfields/SWIFR/WaterSense, WaterSMART, USFWS, NFWF, §45Y/§48E/§45V & Closed Historical GGRF/CCG",
    department: "EPA / USBR / USFWS / USFS / IRS / NFWF",
    sourceType: "download",
    endpointOrUrl: "https://lookforwatersense.epa.gov/rebates/",
    updateFrequency: "Weekly",
    runner: syncCuratedCat14,
  },
  {
    batch: 2,
    sourceKey: "sam_csv_cat14",
    sourceName: "SAM.gov Assistance Listings CC0 Bulk CSV (Cat. 14 Environmental & Conservation ALNs)",
    department: "U.S. General Services Administration (SAM.gov)",
    sourceType: "download",
    endpointOrUrl:
      "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv",
    updateFrequency: "Weekly",
    runner: syncSamCsvCat14,
  },
  {
    batch: 3,
    sourceKey: "grants_gov_cat14",
    sourceName: "Grants.gov Public API (ENV|NR — Environment & Natural Resources NOFOs)",
    department: "Grants.gov / EPA / DOI / NOAA",
    sourceType: "api",
    endpointOrUrl: "https://api.grants.gov/v1/api/search2",
    updateFrequency: "Daily",
    runner: syncGrantsGovCat14,
  },
  {
    batch: 4,
    sourceKey: "state_env_cat14",
    sourceName: "50-State + DC Environmental Quality, CWSRF/DWSRF & Green Bank Portals",
    department: "State Environmental Agencies & Green Banks",
    sourceType: "download",
    endpointOrUrl: "https://www.epa.gov/grants",
    updateFrequency: "Weekly",
    runner: syncStateEnvCat14,
  },
  {
    batch: 4,
    sourceKey: "cat14_providers",
    sourceName: "EPA Envirofacts Public Community Water Systems + 51 State Env/SRF Agencies + NFWF/USBR",
    department: "EPA Envirofacts & State Water/Env Agencies",
    sourceType: "api",
    endpointOrUrl: "https://data.epa.gov/efservice/",
    updateFrequency: "Monthly",
    runner: syncCat14Providers,
  },
  {
    batch: 4,
    sourceKey: "datagov_v4_cat14",
    sourceName: "Data.gov Catalog v4 (EPA Brownfields, WaterSense & DWSRF Datasets)",
    department: "U.S. General Services Administration (Data.gov)",
    sourceType: "api",
    endpointOrUrl: "https://api.gsa.gov/technology/datagov/v4/search",
    updateFrequency: "Monthly",
    authRequirement: "free_api_key",
    runner: syncDataGovCatalogCat14,
  },
];

export async function runCategory14Sync(options: {
  dryRun?: boolean;
  sourceFilter?: string;
  batchFilter?: BatchNumber;
}): Promise<SyncSourceResult[]> {
  return runCategorySync("14", CAT14_SOURCES, options);
}
