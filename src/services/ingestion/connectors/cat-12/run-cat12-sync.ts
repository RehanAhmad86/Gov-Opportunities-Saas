import { syncCuratedCat12 } from "@/services/ingestion/connectors/cat-12/curated-cat12.adapter";
import { syncDataGovCatalogCat12 } from "@/services/ingestion/connectors/cat-12/datagov-catalog.adapter";
import { syncFederalRegisterCat12 } from "@/services/ingestion/connectors/cat-12/federal-register.adapter";
import { syncGrantsGovCat12 } from "@/services/ingestion/connectors/cat-12/grants-gov.adapter";
import { syncOpenFemaDuaCat12 } from "@/services/ingestion/connectors/cat-12/openfema-dua.adapter";
import { syncSamCsvCat12 } from "@/services/ingestion/connectors/cat-12/sam-csv.adapter";
import { syncCat12Providers } from "@/services/ingestion/connectors/cat-12/state-bonding-ui-providers.adapter";
import { syncStateUiCat12 } from "@/services/ingestion/connectors/cat-12/state-ui-portals.adapter";
import { syncUsaspendingCat12 } from "@/services/ingestion/connectors/cat-12/usaspending.adapter";
import {
  runCategorySync,
  type BatchNumber,
  type CategorySourceDefinition,
} from "@/services/ingestion/lib/run-category-sync";
import type { SyncSourceResult } from "@/types/ingestion";

const CAT12_SOURCES: CategorySourceDefinition[] = [
  {
    batch: 1,
    sourceKey: "federal_register_cat12",
    sourceName: "Federal Register API v1 (DOL ETA, Wage & Hour, OPM Employment Notices)",
    department: "National Archives / Federal Register",
    sourceType: "api",
    endpointOrUrl: "https://www.federalregister.gov/api/v1/documents.json",
    updateFrequency: "Daily",
    runner: syncFederalRegisterCat12,
  },
  {
    batch: 1,
    sourceKey: "usaspending_cat12",
    sourceName: "USAspending.gov API v2 (Category 12 UI 17.225, WOTC & Dislocated Worker Reserve ALNs)",
    department: "U.S. Department of the Treasury",
    sourceType: "api",
    endpointOrUrl:
      "https://api.usaspending.gov/api/v2/search/spending_by_category/cfda/",
    updateFrequency: "Weekly",
    runner: syncUsaspendingCat12,
  },
  {
    batch: 1,
    sourceKey: "openfema_dua_cat12",
    sourceName: "OpenFEMA Major Disaster IHP Windows (DUA 97.034 Self-Employed/Gig Relief)",
    department: "FEMA & U.S. Department of Labor",
    sourceType: "api",
    endpointOrUrl:
      "https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries",
    updateFrequency: "Daily",
    runner: syncOpenFemaDuaCat12,
  },
  {
    batch: 2,
    sourceKey: "curated_cat12",
    sourceName:
      "Curated Cat. 12 National UI, STC Work-Sharing, SEA, RESEA, Federal Bonding & USAJOBS Tracks",
    department: "DOL ETA / OPM USAJOBS / BLS",
    sourceType: "api",
    endpointOrUrl: "https://api.bls.gov/publicAPI/v2/timeseries/data/",
    updateFrequency: "Weekly",
    runner: syncCuratedCat12,
  },
  {
    batch: 2,
    sourceKey: "sam_csv_cat12",
    sourceName: "SAM.gov Assistance Listings CC0 Bulk CSV (Cat. 12 UI & DUA ALNs)",
    department: "U.S. General Services Administration (SAM.gov)",
    sourceType: "download",
    endpointOrUrl:
      "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv",
    updateFrequency: "Weekly",
    runner: syncSamCsvCat12,
  },
  {
    batch: 3,
    sourceKey: "grants_gov_cat12",
    sourceName: "Grants.gov Public API (Unemployment, Reemployment, Dislocated Worker & Reentry NOFOs)",
    department: "Grants.gov / U.S. Department of Labor",
    sourceType: "api",
    endpointOrUrl: "https://api.grants.gov/v1/api/search2",
    updateFrequency: "Daily",
    runner: syncGrantsGovCat12,
  },
  {
    batch: 4,
    sourceKey: "state_ui_cat12",
    sourceName: "50-State + DC Official Unemployment Insurance Portals & BLS LAUS Rates",
    department: "51 State Workforce & UI Agencies + BLS LAUS",
    sourceType: "api",
    endpointOrUrl: "https://www.usa.gov/unemployment-benefits",
    updateFrequency: "Weekly",
    runner: syncStateUiCat12,
  },
  {
    batch: 4,
    sourceKey: "cat12_providers",
    sourceName: "50-State + DC UI Helpdesks & Federal Bonding Program State Coordinators",
    department: "State Workforce Agencies & Federal Bonding Program",
    sourceType: "api",
    endpointOrUrl: "https://www.bonds4jobs.com/",
    updateFrequency: "Monthly",
    runner: syncCat12Providers,
  },
  {
    batch: 4,
    sourceKey: "datagov_v4_cat12",
    sourceName: "Data.gov Catalog v4 (UI Recipiency, SYEP & Work-Sharing Datasets)",
    department: "U.S. General Services Administration (Data.gov)",
    sourceType: "api",
    endpointOrUrl: "https://api.gsa.gov/technology/datagov/v4/search",
    updateFrequency: "Monthly",
    authRequirement: "free_api_key",
    runner: syncDataGovCatalogCat12,
  },
];

export async function runCategory12Sync(options: {
  dryRun?: boolean;
  sourceFilter?: string;
  batchFilter?: BatchNumber;
}): Promise<SyncSourceResult[]> {
  return runCategorySync("12", CAT12_SOURCES, options);
}
