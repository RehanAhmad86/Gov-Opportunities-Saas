import { syncCuratedCat13 } from "@/services/ingestion/connectors/cat-13/curated-cat13.adapter";
import { syncDataGovCatalogCat13 } from "@/services/ingestion/connectors/cat-13/datagov-catalog.adapter";
import { syncFederalRegisterCat13 } from "@/services/ingestion/connectors/cat-13/federal-register.adapter";
import { syncFsaAgDisastersCat13 } from "@/services/ingestion/connectors/cat-13/fsa-ag-disasters.adapter";
import { syncGrantsGovCat13 } from "@/services/ingestion/connectors/cat-13/grants-gov.adapter";
import { syncSamCsvCat13 } from "@/services/ingestion/connectors/cat-13/sam-csv.adapter";
import { syncStateAgCat13 } from "@/services/ingestion/connectors/cat-13/state-ag-portals.adapter";
import { syncUsaspendingCat13 } from "@/services/ingestion/connectors/cat-13/usaspending.adapter";
import { syncCat13Providers } from "@/services/ingestion/connectors/cat-13/usda-service-providers.adapter";
import {
  runCategorySync,
  type BatchNumber,
  type CategorySourceDefinition,
} from "@/services/ingestion/lib/run-category-sync";
import type { SyncSourceResult } from "@/types/ingestion";

const CAT13_SOURCES: CategorySourceDefinition[] = [
  {
    batch: 1,
    sourceKey: "federal_register_cat13",
    sourceName: "Federal Register API v1 (USDA FSA, NRCS, AMS, NIFA & RUS Notices)",
    department: "National Archives / Federal Register",
    sourceType: "api",
    endpointOrUrl: "https://www.federalregister.gov/api/v1/documents.json",
    updateFrequency: "Daily",
    runner: syncFederalRegisterCat13,
  },
  {
    batch: 1,
    sourceKey: "usaspending_cat13",
    sourceName: "USAspending.gov API v2 (Category 13 NRCS EQIP, CSP, CRP, SARE, SCBGP & NAP ALNs)",
    department: "U.S. Department of the Treasury",
    sourceType: "api",
    endpointOrUrl:
      "https://api.usaspending.gov/api/v2/search/spending_by_category/cfda/",
    updateFrequency: "Weekly",
    runner: syncUsaspendingCat13,
  },
  {
    batch: 1,
    sourceKey: "fsa_ag_disasters_cat13",
    sourceName: "County & Contiguous Agricultural Disaster Triggers (OpenFEMA DR / FSA 10.404)",
    department: "USDA Farm Service Agency & FEMA",
    sourceType: "api",
    endpointOrUrl:
      "https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries",
    updateFrequency: "Daily",
    runner: syncFsaAgDisastersCat13,
  },
  {
    batch: 2,
    sourceKey: "curated_cat13",
    sourceName:
      "Curated Cat. 13 NRCS EQIP/CSP/CRP, FSA Direct & Microloans, SCBGP, SARE, OCCSP, LFP/ELAP & ARC/PLC",
    department: "USDA FSA / NRCS / AMS / SARE",
    sourceType: "download",
    endpointOrUrl: "https://www.farmers.gov/",
    updateFrequency: "Weekly",
    runner: syncCuratedCat13,
  },
  {
    batch: 2,
    sourceKey: "sam_csv_cat13",
    sourceName: "SAM.gov Assistance Listings CC0 Bulk CSV (Cat. 13 USDA ALNs)",
    department: "U.S. General Services Administration (SAM.gov)",
    sourceType: "download",
    endpointOrUrl:
      "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv",
    updateFrequency: "Weekly",
    runner: syncSamCsvCat13,
  },
  {
    batch: 3,
    sourceKey: "grants_gov_cat13",
    sourceName: "Grants.gov Public API (Funding Category AG — Agriculture NOFOs)",
    department: "Grants.gov / U.S. Department of Agriculture",
    sourceType: "api",
    endpointOrUrl: "https://api.grants.gov/v1/api/search2",
    updateFrequency: "Daily",
    runner: syncGrantsGovCat13,
  },
  {
    batch: 4,
    sourceKey: "state_ag_cat13",
    sourceName: "50-State + DC Departments of Agriculture & SCBGP Grant Portals",
    department: "51 State Departments of Agriculture (NASDA)",
    sourceType: "download",
    endpointOrUrl: "https://www.ams.usda.gov/services/grants/scbgp",
    updateFrequency: "Weekly",
    runner: syncStateAgCat13,
  },
  {
    batch: 4,
    sourceKey: "cat13_providers",
    sourceName: "USDA State FSA/NRCS Hubs, State Dept. of Agriculture Offices & 4 Regional SARE Centers",
    department: "USDA Service Centers & Regional SARE",
    sourceType: "api",
    endpointOrUrl: "https://offices.sc.egov.usda.gov/locator/app",
    updateFrequency: "Monthly",
    runner: syncCat13Providers,
  },
  {
    batch: 4,
    sourceKey: "datagov_v4_cat13",
    sourceName: "Data.gov Catalog v4 (USDA Service Centers, EQIP & Specialty Crop Datasets)",
    department: "U.S. General Services Administration (Data.gov)",
    sourceType: "api",
    endpointOrUrl: "https://api.gsa.gov/technology/datagov/v4/search",
    updateFrequency: "Monthly",
    authRequirement: "free_api_key",
    runner: syncDataGovCatalogCat13,
  },
];

export async function runCategory13Sync(options: {
  dryRun?: boolean;
  sourceFilter?: string;
  batchFilter?: BatchNumber;
}): Promise<SyncSourceResult[]> {
  return runCategorySync("13", CAT13_SOURCES, options);
}
