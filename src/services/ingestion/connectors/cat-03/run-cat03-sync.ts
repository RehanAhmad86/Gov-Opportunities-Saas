import { syncCuratedCat03 } from "@/services/ingestion/connectors/cat-03/curated-cat03.adapter";
import { syncDataGovCatalogCat03 } from "@/services/ingestion/connectors/cat-03/datagov-catalog.adapter";
import { syncFederalRegisterCat03 } from "@/services/ingestion/connectors/cat-03/federal-register.adapter";
import { syncGrantsGovCat03 } from "@/services/ingestion/connectors/cat-03/grants-gov.adapter";
import { syncCat03Providers } from "@/services/ingestion/connectors/cat-03/hrsa-findtreatment-providers.adapter";
import { syncMedicaidChipStatesCat03 } from "@/services/ingestion/connectors/cat-03/medicaid-chip-states.adapter";
import { syncSamCsvCat03 } from "@/services/ingestion/connectors/cat-03/sam-csv.adapter";
import { syncUsaspendingCat03 } from "@/services/ingestion/connectors/cat-03/usaspending.adapter";
import {
  runCategorySync,
  type BatchNumber,
  type CategorySourceDefinition,
} from "@/services/ingestion/lib/run-category-sync";
import type { SyncSourceResult } from "@/types/ingestion";

const CAT03_SOURCES: CategorySourceDefinition[] = [
  {
    batch: 1,
    sourceKey: "federal_register_cat03",
    sourceName: "Federal Register API v1 (CMS / HRSA / SAMHSA)",
    department: "National Archives / Federal Register",
    sourceType: "api",
    endpointOrUrl: "https://www.federalregister.gov/api/v1/documents.json",
    updateFrequency: "Daily",
    runner: syncFederalRegisterCat03,
  },
  {
    batch: 1,
    sourceKey: "usaspending_cat03",
    sourceName: "USAspending.gov API v2 (Category 03 ALNs)",
    department: "U.S. Department of the Treasury",
    sourceType: "api",
    endpointOrUrl:
      "https://api.usaspending.gov/api/v2/search/spending_by_category/cfda/",
    updateFrequency: "Weekly",
    runner: syncUsaspendingCat03,
  },
  {
    batch: 2,
    sourceKey: "curated_cat03",
    sourceName: "Curated Cat. 03 Federal Health Programmes & Nonprofit Rx/Dental",
    department: "CMS / HRSA / SAMHSA / CDC / ACL",
    sourceType: "download",
    endpointOrUrl: "https://www.healthcare.gov/",
    updateFrequency: "Weekly",
    runner: syncCuratedCat03,
  },
  {
    batch: 2,
    sourceKey: "sam_csv_cat03",
    sourceName: "SAM.gov Assistance Listings CC0 Bulk CSV (Cat. 03 ALNs)",
    department: "U.S. General Services Administration (SAM.gov)",
    sourceType: "download",
    endpointOrUrl:
      "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv",
    updateFrequency: "Weekly",
    runner: syncSamCsvCat03,
  },
  {
    batch: 3,
    sourceKey: "grants_gov_cat03",
    sourceName: "Grants.gov Public API (HRSA / SAMHSA / CDC NOFOs)",
    department: "HHS / Grants.gov",
    sourceType: "api",
    endpointOrUrl: "https://api.grants.gov/v1/api/search2",
    updateFrequency: "Daily",
    runner: syncGrantsGovCat03,
  },
  {
    batch: 4,
    sourceKey: "medicaid_chip_states",
    sourceName: "Data.Medicaid.gov 50-State + DC Eligibility FPL Levels",
    department: "Centers for Medicare & Medicaid Services (Data.Medicaid.gov)",
    sourceType: "api",
    endpointOrUrl:
      "https://data.medicaid.gov/api/1/datastore/query/d7e4cccb-1c56-5b5d-acce-5e7744c6d3b4/0",
    updateFrequency: "Monthly",
    runner: syncMedicaidChipStatesCat03,
  },
  {
    batch: 4,
    sourceKey: "cat03_providers",
    sourceName: "HRSA GIS (FQHC / NHSC Dental / Hill-Burton) & SAMHSA FindTreatment",
    department: "HRSA / SAMHSA",
    sourceType: "api",
    endpointOrUrl:
      "https://gisportal.hrsa.gov/server/rest/services/HealthCareFacilities/HealthCareFacilities/MapServer",
    updateFrequency: "Weekly",
    runner: syncCat03Providers,
  },
  {
    batch: 4,
    sourceKey: "datagov_v4_cat03",
    sourceName: "Data.gov Catalog v4 (Category 03 Healthcare Datasets)",
    department: "U.S. General Services Administration (Data.gov)",
    sourceType: "api",
    endpointOrUrl: "https://api.gsa.gov/technology/datagov/v4/search",
    updateFrequency: "Monthly",
    authRequirement: "free_api_key",
    runner: syncDataGovCatalogCat03,
  },
];

export async function runCategory03Sync(options: {
  dryRun?: boolean;
  sourceFilter?: string;
  batchFilter?: BatchNumber;
}): Promise<SyncSourceResult[]> {
  return runCategorySync("03", CAT03_SOURCES, options);
}
