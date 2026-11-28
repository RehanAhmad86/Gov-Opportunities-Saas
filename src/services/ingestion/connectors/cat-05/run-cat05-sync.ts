import { syncCuratedCat05 } from "@/services/ingestion/connectors/cat-05/curated-cat05.adapter";
import { syncDataGovCatalogCat05 } from "@/services/ingestion/connectors/cat-05/datagov-catalog.adapter";
import { syncFederalRegisterCat05 } from "@/services/ingestion/connectors/cat-05/federal-register.adapter";
import { syncGrantsGovCat05 } from "@/services/ingestion/connectors/cat-05/grants-gov.adapter";
import { syncSamCsvCat05 } from "@/services/ingestion/connectors/cat-05/sam-csv.adapter";
import { syncCat05Providers } from "@/services/ingestion/connectors/cat-05/socrata-energy-providers.adapter";
import { syncStateEnergyUtilityCat05 } from "@/services/ingestion/connectors/cat-05/state-energy-utility.adapter";
import { syncUsaspendingCat05 } from "@/services/ingestion/connectors/cat-05/usaspending.adapter";
import {
  runCategorySync,
  type BatchNumber,
  type CategorySourceDefinition,
} from "@/services/ingestion/lib/run-category-sync";
import type { SyncSourceResult } from "@/types/ingestion";

const CAT05_SOURCES: CategorySourceDefinition[] = [
  {
    batch: 1,
    sourceKey: "federal_register_cat05",
    sourceName: "Federal Register API v1 (DOE, FCC Lifeline & EPA Solar)",
    department: "National Archives / Federal Register",
    sourceType: "api",
    endpointOrUrl: "https://www.federalregister.gov/api/v1/documents.json",
    updateFrequency: "Daily",
    runner: syncFederalRegisterCat05,
  },
  {
    batch: 1,
    sourceKey: "usaspending_cat05",
    sourceName: "USAspending.gov API v2 (Category 05 Energy & Lifeline ALNs)",
    department: "U.S. Department of the Treasury",
    sourceType: "api",
    endpointOrUrl:
      "https://api.usaspending.gov/api/v2/search/spending_by_category/cfda/",
    updateFrequency: "Weekly",
    runner: syncUsaspendingCat05,
  },
  {
    batch: 2,
    sourceKey: "curated_cat05",
    sourceName: "Curated Cat. 05 WAP, HEAR/HOMES, LIHEAP, Lifeline & 2026 Cutoffs",
    department: "DOE SCEP / HHS OCS / FCC USAC / IRS",
    sourceType: "download",
    endpointOrUrl: "https://www.energy.gov/scep/home-energy-rebate-programs",
    updateFrequency: "Weekly",
    runner: syncCuratedCat05,
  },
  {
    batch: 2,
    sourceKey: "sam_csv_cat05",
    sourceName: "SAM.gov Assistance Listings CC0 Bulk CSV (Cat. 05 ALNs)",
    department: "U.S. General Services Administration (SAM.gov)",
    sourceType: "download",
    endpointOrUrl:
      "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv",
    updateFrequency: "Weekly",
    runner: syncSamCsvCat05,
  },
  {
    batch: 3,
    sourceKey: "grants_gov_cat05",
    sourceName: "Grants.gov Public API (DOE / USDA-RD / EPA Energy NOFOs)",
    department: "DOE / USDA-RD / EPA / Grants.gov",
    sourceType: "api",
    endpointOrUrl: "https://api.grants.gov/v1/api/search2",
    updateFrequency: "Daily",
    runner: syncGrantsGovCat05,
  },
  {
    batch: 4,
    sourceKey: "state_energy_utility_cat05",
    sourceName: "50-State + DC Energy Offices (HOMES/HEAR/WAP) & State Discount Programs",
    department: "State Energy Offices & Utility Commissions",
    sourceType: "download",
    endpointOrUrl: "https://www.energy.gov/scep/wap/weatherization-assistance-program",
    updateFrequency: "Monthly",
    runner: syncStateEnergyUtilityCat05,
  },
  {
    batch: 4,
    sourceKey: "cat05_providers",
    sourceName: "State WAP Subgrantees (NY), CAAs (MO), LIHEAP CAOs (PA) & Cooling Centers (IL)",
    department: "State Open Data Portals",
    sourceType: "api",
    endpointOrUrl: "https://api.us.socrata.com/api/catalog/v1",
    updateFrequency: "Weekly",
    runner: syncCat05Providers,
  },
  {
    batch: 4,
    sourceKey: "datagov_v4_cat05",
    sourceName: "Data.gov Catalog v4 (WAP, LIHEAP & ENERGY STAR Datasets)",
    department: "U.S. General Services Administration (Data.gov)",
    sourceType: "api",
    endpointOrUrl: "https://api.gsa.gov/technology/datagov/v4/search",
    updateFrequency: "Monthly",
    authRequirement: "free_api_key",
    runner: syncDataGovCatalogCat05,
  },
];

export async function runCategory05Sync(options: {
  dryRun?: boolean;
  sourceFilter?: string;
  batchFilter?: BatchNumber;
}): Promise<SyncSourceResult[]> {
  return runCategorySync("05", CAT05_SOURCES, options);
}
