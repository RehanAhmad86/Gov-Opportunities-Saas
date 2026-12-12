import { syncAspeFpl } from "@/services/ingestion/connectors/cat-01/aspe-fpl.adapter";
import { syncCuratedCat01 } from "@/services/ingestion/connectors/cat-01/curated-cat01.adapter";
import { syncDataGovCatalogCat01 } from "@/services/ingestion/connectors/cat-01/datagov-catalog.adapter";
import { syncFederalRegisterCat01 } from "@/services/ingestion/connectors/cat-01/federal-register.adapter";
import { syncGrantsGovCat01 } from "@/services/ingestion/connectors/cat-01/grants-gov.adapter";
import { syncOpenFemaIhp } from "@/services/ingestion/connectors/cat-01/openfema-ihp.adapter";
import { syncSamCsvCat01 } from "@/services/ingestion/connectors/cat-01/sam-csv.adapter";
import { syncSocrataCkanProvidersCat01 } from "@/services/ingestion/connectors/cat-01/socrata-ckan-providers.adapter";
import { syncStateDirectoriesCat01 } from "@/services/ingestion/connectors/cat-01/state-dir.adapter";
import { syncUsaspendingCat01 } from "@/services/ingestion/connectors/cat-01/usaspending.adapter";
import {
  runCategorySync,
  type BatchNumber,
  type CategorySourceDefinition,
} from "@/services/ingestion/lib/run-category-sync";
import type { SyncSourceResult } from "@/types/ingestion";

const CAT01_SOURCES: CategorySourceDefinition[] = [
  {
    batch: 1,
    sourceKey: "aspe_fpl",
    sourceName: "HHS ASPE Poverty Guidelines API",
    department: "U.S. Department of Health & Human Services (ASPE)",
    sourceType: "api",
    endpointOrUrl:
      "https://aspe.hhs.gov/topics/poverty-economic-mobility/poverty-guidelines/api/",
    updateFrequency: "Annual",
    runner: syncAspeFpl,
  },
  {
    batch: 1,
    sourceKey: "federal_register",
    sourceName: "Federal Register API v1",
    department: "National Archives / Federal Register",
    sourceType: "api",
    endpointOrUrl: "https://www.federalregister.gov/api/v1/documents.json",
    updateFrequency: "Daily",
    runner: syncFederalRegisterCat01,
  },
  {
    batch: 1,
    sourceKey: "usaspending",
    sourceName: "USAspending.gov API v2",
    department: "U.S. Department of the Treasury",
    sourceType: "api",
    endpointOrUrl:
      "https://api.usaspending.gov/api/v2/search/spending_by_category/cfda/",
    updateFrequency: "Weekly",
    runner: syncUsaspendingCat01,
  },
  {
    batch: 2,
    sourceKey: "curated_cat01",
    sourceName: "Curated Cat. 01 Official Programmes + ASPE Tables",
    department: "USDA / HHS / IRS / USA.gov",
    sourceType: "download",
    endpointOrUrl: "https://www.usa.gov/welfare-and-financial-assistance",
    updateFrequency: "Weekly",
    runner: syncCuratedCat01,
  },
  {
    batch: 2,
    sourceKey: "sam_csv",
    sourceName: "SAM.gov Assistance Listings CC0 Bulk CSV Extract",
    department: "U.S. General Services Administration (SAM.gov)",
    sourceType: "download",
    endpointOrUrl:
      "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv",
    updateFrequency: "Weekly",
    runner: syncSamCsvCat01,
  },
  {
    batch: 3,
    sourceKey: "openfema_ihp",
    sourceName: "OpenFEMA v2 Disaster Declarations (IHP)",
    department: "Federal Emergency Management Agency (FEMA)",
    sourceType: "api",
    endpointOrUrl:
      "https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries",
    updateFrequency: "Every 6–12 hours",
    runner: syncOpenFemaIhp,
  },
  {
    batch: 3,
    sourceKey: "grants_gov",
    sourceName: "Grants.gov Public API (search2 + fetchOpportunity)",
    department: "U.S. Department of Health & Human Services / Grants.gov",
    sourceType: "api",
    endpointOrUrl: "https://api.grants.gov/v1/api/search2",
    updateFrequency: "Daily",
    runner: syncGrantsGovCat01,
  },
  {
    batch: 4,
    sourceKey: "state_dir_seed",
    sourceName: "50-State + DC Social Services, State EITC & 2026 State CTCs",
    department: "USA.gov / IRS / State Revenue & Human Services",
    sourceType: "download",
    endpointOrUrl: "https://www.usa.gov/state-social-services",
    updateFrequency: "Weekly",
    runner: syncStateDirectoriesCat01,
  },
  {
    batch: 4,
    sourceKey: "socrata_providers",
    sourceName: "Socrata & CKAN Active Local Provider Directories",
    department: "Municipal & State Open Data Portals",
    sourceType: "api",
    endpointOrUrl: "https://api.us.socrata.com/api/catalog/v1",
    updateFrequency: "Weekly",
    runner: syncSocrataCkanProvidersCat01,
  },
  {
    batch: 4,
    sourceKey: "datagov_v4",
    sourceName: "Data.gov Catalog v4 (Internal Dataset Discovery)",
    department: "U.S. General Services Administration (Data.gov)",
    sourceType: "api",
    endpointOrUrl: "https://api.gsa.gov/technology/datagov/v4/search",
    updateFrequency: "Weekly",
    runner: syncDataGovCatalogCat01,
  },
];

export async function runCategory01Sync(options: {
  dryRun?: boolean;
  sourceFilter?: string;
  batchFilter?: BatchNumber;
}): Promise<SyncSourceResult[]> {
  return runCategorySync("01", CAT01_SOURCES, options);
}
