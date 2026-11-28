import { syncCuratedCat02 } from "@/services/ingestion/connectors/cat-02/curated-cat02.adapter";
import { syncDataGovCatalogCat02 } from "@/services/ingestion/connectors/cat-02/datagov-catalog.adapter";
import { syncFederalRegisterCat02 } from "@/services/ingestion/connectors/cat-02/federal-register.adapter";
import { syncGrantsGovCat02 } from "@/services/ingestion/connectors/cat-02/grants-gov.adapter";
import { syncHudArcGisProvidersCat02 } from "@/services/ingestion/connectors/cat-02/hud-arcgis-providers.adapter";
import { syncSamCsvCat02 } from "@/services/ingestion/connectors/cat-02/sam-csv.adapter";
import { syncStateHfaCat02 } from "@/services/ingestion/connectors/cat-02/state-hfa.adapter";
import { syncUsaspendingCat02 } from "@/services/ingestion/connectors/cat-02/usaspending.adapter";
import {
  runCategorySync,
  type BatchNumber,
  type CategorySourceDefinition,
} from "@/services/ingestion/lib/run-category-sync";
import type { SyncSourceResult } from "@/types/ingestion";

const CAT02_SOURCES: CategorySourceDefinition[] = [
  {
    batch: 1,
    sourceKey: "federal_register_cat02",
    sourceName: "Federal Register API v1 (HUD & USDA Rural Housing)",
    department: "National Archives / Federal Register",
    sourceType: "api",
    endpointOrUrl: "https://www.federalregister.gov/api/v1/documents.json",
    updateFrequency: "Daily",
    runner: syncFederalRegisterCat02,
  },
  {
    batch: 1,
    sourceKey: "usaspending_cat02",
    sourceName: "USAspending.gov API v2 (Category 02 ALNs)",
    department: "U.S. Department of the Treasury",
    sourceType: "api",
    endpointOrUrl:
      "https://api.usaspending.gov/api/v2/search/spending_by_category/cfda/",
    updateFrequency: "Weekly",
    runner: syncUsaspendingCat02,
  },
  {
    batch: 2,
    sourceKey: "curated_cat02",
    sourceName: "Curated Cat. 02 Federal Housing Programmes & Sunset Notices",
    department: "HUD / USDA RD / IRS / Treasury",
    sourceType: "download",
    endpointOrUrl: "https://www.usa.gov/housing-help",
    updateFrequency: "Weekly",
    runner: syncCuratedCat02,
  },
  {
    batch: 2,
    sourceKey: "sam_csv_cat02",
    sourceName: "SAM.gov Assistance Listings CC0 Bulk CSV (Cat. 02 ALNs)",
    department: "U.S. General Services Administration (SAM.gov)",
    sourceType: "download",
    endpointOrUrl:
      "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv",
    updateFrequency: "Weekly",
    runner: syncSamCsvCat02,
  },
  {
    batch: 3,
    sourceKey: "grants_gov_cat02",
    sourceName: "Grants.gov Public API (HUD & USDA Housing NOFOs)",
    department: "HUD / USDA / Grants.gov",
    sourceType: "api",
    endpointOrUrl: "https://api.grants.gov/v1/api/search2",
    updateFrequency: "Daily",
    runner: syncGrantsGovCat02,
  },
  {
    batch: 4,
    sourceKey: "state_hfa_cat02",
    sourceName: "50-State + DC Housing Finance Agency (HFA) Portals",
    department: "State Housing Finance Agencies",
    sourceType: "download",
    endpointOrUrl: "https://www.usa.gov/housing-help",
    updateFrequency: "Monthly",
    runner: syncStateHfaCat02,
  },
  {
    batch: 4,
    sourceKey: "hud_arcgis_providers",
    sourceName: "HUD Open Data ArcGIS FeatureServers (PHA / HCA / 202 / USDA MFH)",
    department: "HUD / USDA Rural Development",
    sourceType: "api",
    endpointOrUrl:
      "https://services.arcgis.com/VTyQ9soqVukalItT/arcgis/rest/services",
    updateFrequency: "Weekly",
    runner: syncHudArcGisProvidersCat02,
  },
  {
    batch: 4,
    sourceKey: "datagov_v4_cat02",
    sourceName: "Data.gov Catalog v4 (Category 02 Housing Dataset Discovery)",
    department: "U.S. General Services Administration (Data.gov)",
    sourceType: "api",
    endpointOrUrl: "https://api.gsa.gov/technology/datagov/v4/search",
    updateFrequency: "Monthly",
    authRequirement: "free_api_key",
    runner: syncDataGovCatalogCat02,
  },
];

export async function runCategory02Sync(options: {
  dryRun?: boolean;
  sourceFilter?: string;
  batchFilter?: BatchNumber;
}): Promise<SyncSourceResult[]> {
  return runCategorySync("02", CAT02_SOURCES, options);
}
