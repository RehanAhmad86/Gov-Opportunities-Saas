import { syncCuratedCat06 } from "@/services/ingestion/connectors/cat-06/curated-cat06.adapter";
import { syncDataGovCatalogCat06 } from "@/services/ingestion/connectors/cat-06/datagov-catalog.adapter";
import { syncFederalRegisterCat06 } from "@/services/ingestion/connectors/cat-06/federal-register.adapter";
import { syncGrantsGovCat06 } from "@/services/ingestion/connectors/cat-06/grants-gov.adapter";
import { syncNlrAfdcLawsCat06 } from "@/services/ingestion/connectors/cat-06/nlr-afdc-laws.adapter";
import { syncCat06Providers } from "@/services/ingestion/connectors/cat-06/nlr-stations-providers.adapter";
import { syncSamCsvCat06 } from "@/services/ingestion/connectors/cat-06/sam-csv.adapter";
import { syncUsaspendingCat06 } from "@/services/ingestion/connectors/cat-06/usaspending.adapter";
import {
  runCategorySync,
  type BatchNumber,
  type CategorySourceDefinition,
} from "@/services/ingestion/lib/run-category-sync";
import type { SyncSourceResult } from "@/types/ingestion";

const CAT06_SOURCES: CategorySourceDefinition[] = [
  {
    batch: 1,
    sourceKey: "federal_register_cat06",
    sourceName: "Federal Register API v1 (FTA, FHWA & EPA Clean School Bus)",
    department: "National Archives / Federal Register",
    sourceType: "api",
    endpointOrUrl: "https://www.federalregister.gov/api/v1/documents.json",
    updateFrequency: "Daily",
    runner: syncFederalRegisterCat06,
  },
  {
    batch: 1,
    sourceKey: "usaspending_cat06",
    sourceName: "USAspending.gov API v2 (Category 06 Transit, Clean Bus & EV ALNs)",
    department: "U.S. Department of the Treasury",
    sourceType: "api",
    endpointOrUrl:
      "https://api.usaspending.gov/api/v2/search/spending_by_category/cfda/",
    updateFrequency: "Weekly",
    runner: syncUsaspendingCat06,
  },
  {
    batch: 2,
    sourceKey: "curated_cat06",
    sourceName: "Curated Cat. 06 Transit Fare Discounts, E-Bikes, Clean Bus & 2026 Cutoffs",
    department: "DOT FTA / EPA / Regional Transit / IRS",
    sourceType: "download",
    endpointOrUrl: "https://afdc.energy.gov/laws",
    updateFrequency: "Weekly",
    runner: syncCuratedCat06,
  },
  {
    batch: 2,
    sourceKey: "sam_csv_cat06",
    sourceName: "SAM.gov Assistance Listings CC0 Bulk CSV (Cat. 06 ALNs)",
    department: "U.S. General Services Administration (SAM.gov)",
    sourceType: "download",
    endpointOrUrl:
      "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv",
    updateFrequency: "Weekly",
    runner: syncSamCsvCat06,
  },
  {
    batch: 3,
    sourceKey: "grants_gov_cat06",
    sourceName: "Grants.gov Public API (Transit, Clean School Bus & EV NOFOs)",
    department: "DOT / FTA / FHWA / EPA / Grants.gov",
    sourceType: "api",
    endpointOrUrl: "https://api.grants.gov/v1/api/search2",
    updateFrequency: "Daily",
    runner: syncGrantsGovCat06,
  },
  {
    batch: 4,
    sourceKey: "nlr_afdc_laws_cat06",
    sourceName: "NLR AFDC Transportation Laws & Incentives API v1 (State & Utility EV/EVSE)",
    department: "U.S. DOE National Laboratory of the Rockies (AFDC)",
    sourceType: "api",
    endpointOrUrl:
      "https://developer.nlr.gov/api/transportation-incentives-laws/v1.json",
    updateFrequency: "Weekly",
    authRequirement: "free_api_key",
    runner: syncNlrAfdcLawsCat06,
  },
  {
    batch: 4,
    sourceKey: "cat06_providers",
    sourceName: "NLR Alternative Fuel Stations API v1 (Public DC Fast Charging Infrastructure)",
    department: "U.S. DOE Alternative Fuels Data Center",
    sourceType: "api",
    endpointOrUrl: "https://developer.nlr.gov/api/alt-fuel-stations/v1.json",
    updateFrequency: "Weekly",
    authRequirement: "free_api_key",
    runner: syncCat06Providers,
  },
  {
    batch: 4,
    sourceKey: "datagov_v4_cat06",
    sourceName: "Data.gov Catalog v4 (National Transit Database & AFDC Datasets)",
    department: "U.S. General Services Administration (Data.gov)",
    sourceType: "api",
    endpointOrUrl: "https://api.gsa.gov/technology/datagov/v4/search",
    updateFrequency: "Monthly",
    authRequirement: "free_api_key",
    runner: syncDataGovCatalogCat06,
  },
];

export async function runCategory06Sync(options: {
  dryRun?: boolean;
  sourceFilter?: string;
  batchFilter?: BatchNumber;
}): Promise<SyncSourceResult[]> {
  return runCategorySync("06", CAT06_SOURCES, options);
}
