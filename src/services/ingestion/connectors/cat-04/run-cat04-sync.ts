import { syncCuratedCat04 } from "@/services/ingestion/connectors/cat-04/curated-cat04.adapter";
import { syncDataGovCatalogCat04 } from "@/services/ingestion/connectors/cat-04/datagov-catalog.adapter";
import { syncFederalRegisterCat04 } from "@/services/ingestion/connectors/cat-04/federal-register.adapter";
import { syncGrantsGovCat04 } from "@/services/ingestion/connectors/cat-04/grants-gov.adapter";
import { syncSamCsvCat04 } from "@/services/ingestion/connectors/cat-04/sam-csv.adapter";
import { syncCat04Providers } from "@/services/ingestion/connectors/cat-04/socrata-arcgis-providers.adapter";
import { syncStateChildcarePflCat04 } from "@/services/ingestion/connectors/cat-04/state-childcare-pfl.adapter";
import { syncUsaspendingCat04 } from "@/services/ingestion/connectors/cat-04/usaspending.adapter";
import {
  runCategorySync,
  type BatchNumber,
  type CategorySourceDefinition,
} from "@/services/ingestion/lib/run-category-sync";
import type { SyncSourceResult } from "@/types/ingestion";

const CAT04_SOURCES: CategorySourceDefinition[] = [
  {
    batch: 1,
    sourceKey: "federal_register_cat04",
    sourceName: "Federal Register API v1 (ACF & USDA FNS)",
    department: "National Archives / Federal Register",
    sourceType: "api",
    endpointOrUrl: "https://www.federalregister.gov/api/v1/documents.json",
    updateFrequency: "Daily",
    runner: syncFederalRegisterCat04,
  },
  {
    batch: 1,
    sourceKey: "usaspending_cat04",
    sourceName: "USAspending.gov API v2 (Category 04 ALNs)",
    department: "U.S. Department of the Treasury",
    sourceType: "api",
    endpointOrUrl:
      "https://api.usaspending.gov/api/v2/search/spending_by_category/cfda/",
    updateFrequency: "Weekly",
    runner: syncUsaspendingCat04,
  },
  {
    batch: 2,
    sourceKey: "curated_cat04",
    sourceName: "Curated Cat. 04 Childcare, Head Start, Leave, Foster & School Meals",
    department: "HHS ACF / USDA FNS / IRS / DOL",
    sourceType: "download",
    endpointOrUrl: "https://www.childcare.gov/",
    updateFrequency: "Weekly",
    runner: syncCuratedCat04,
  },
  {
    batch: 2,
    sourceKey: "sam_csv_cat04",
    sourceName: "SAM.gov Assistance Listings CC0 Bulk CSV (Cat. 04 ALNs)",
    department: "U.S. General Services Administration (SAM.gov)",
    sourceType: "download",
    endpointOrUrl:
      "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv",
    updateFrequency: "Weekly",
    runner: syncSamCsvCat04,
  },
  {
    batch: 3,
    sourceKey: "grants_gov_cat04",
    sourceName: "Grants.gov Public API (ACF / HRSA / USDA FNS NOFOs)",
    department: "HHS / USDA / Grants.gov",
    sourceType: "api",
    endpointOrUrl: "https://api.grants.gov/v1/api/search2",
    updateFrequency: "Daily",
    runner: syncGrantsGovCat04,
  },
  {
    batch: 4,
    sourceKey: "state_childcare_pfl_cat04",
    sourceName: "50-State + DC CCDF Portals & 2026 State Paid Family Leave (PFML)",
    department: "State Human Services & Labor / PFML Agencies",
    sourceType: "download",
    endpointOrUrl: "https://www.childcare.gov/state-resources",
    updateFrequency: "Monthly",
    runner: syncStateChildcarePflCat04,
  },
  {
    batch: 4,
    sourceKey: "cat04_providers",
    sourceName: "State Licensed Childcare Socrata (CO/PA/DE) & USDA Summer Meals Schools",
    department: "State Open Data Portals & USDA FNS ArcGIS",
    sourceType: "api",
    endpointOrUrl: "https://api.us.socrata.com/api/catalog/v1",
    updateFrequency: "Weekly",
    runner: syncCat04Providers,
  },
  {
    batch: 4,
    sourceKey: "datagov_v4_cat04",
    sourceName: "Data.gov Catalog v4 (Head Start & Licensed Childcare Datasets)",
    department: "U.S. General Services Administration (Data.gov)",
    sourceType: "api",
    endpointOrUrl: "https://api.gsa.gov/technology/datagov/v4/search",
    updateFrequency: "Monthly",
    authRequirement: "free_api_key",
    runner: syncDataGovCatalogCat04,
  },
];

export async function runCategory04Sync(options: {
  dryRun?: boolean;
  sourceFilter?: string;
  batchFilter?: BatchNumber;
}): Promise<SyncSourceResult[]> {
  return runCategorySync("04", CAT04_SOURCES, options);
}
