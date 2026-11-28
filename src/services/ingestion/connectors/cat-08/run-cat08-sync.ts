import { syncCuratedCat08 } from "@/services/ingestion/connectors/cat-08/curated-cat08.adapter";
import { syncDataGovCatalogCat08 } from "@/services/ingestion/connectors/cat-08/datagov-catalog.adapter";
import { syncFederalRegisterCat08 } from "@/services/ingestion/connectors/cat-08/federal-register.adapter";
import { syncGrantsGovCat08 } from "@/services/ingestion/connectors/cat-08/grants-gov.adapter";
import { syncSamCsvCat08 } from "@/services/ingestion/connectors/cat-08/sam-csv.adapter";
import { syncCat08Providers } from "@/services/ingestion/connectors/cat-08/socrata-ajc-providers.adapter";
import { syncStateWorkforceCat08 } from "@/services/ingestion/connectors/cat-08/state-workforce-etpl.adapter";
import { syncUsaspendingCat08 } from "@/services/ingestion/connectors/cat-08/usaspending.adapter";
import {
  runCategorySync,
  type BatchNumber,
  type CategorySourceDefinition,
} from "@/services/ingestion/lib/run-category-sync";
import type { SyncSourceResult } from "@/types/ingestion";

const CAT08_SOURCES: CategorySourceDefinition[] = [
  {
    batch: 1,
    sourceKey: "federal_register_cat08",
    sourceName: "Federal Register API v1 (DOL ETA WIOA, Apprenticeship & NTIA Digital Equity)",
    department: "National Archives / Federal Register",
    sourceType: "api",
    endpointOrUrl: "https://www.federalregister.gov/api/v1/documents.json",
    updateFrequency: "Daily",
    runner: syncFederalRegisterCat08,
  },
  {
    batch: 1,
    sourceKey: "usaspending_cat08",
    sourceName: "USAspending.gov API v2 (Category 08 WIOA, Apprenticeship, TAA & NTIA ALNs)",
    department: "U.S. Department of the Treasury",
    sourceType: "api",
    endpointOrUrl:
      "https://api.usaspending.gov/api/v2/search/spending_by_category/cfda/",
    updateFrequency: "Weekly",
    runner: syncUsaspendingCat08,
  },
  {
    batch: 2,
    sourceKey: "curated_cat08",
    sourceName:
      "Curated Cat. 08 WIOA ITAs, Job Corps, ApprenticeshipUSA, NICCS & Nonprofit Bootcamps",
    department: "DOL ETA / CISA / NTIA / DOE / NSF / 501(c)(3) Partners",
    sourceType: "download",
    endpointOrUrl: "https://www.dol.gov/agencies/eta/wioa",
    updateFrequency: "Weekly",
    runner: syncCuratedCat08,
  },
  {
    batch: 2,
    sourceKey: "sam_csv_cat08",
    sourceName: "SAM.gov Assistance Listings CC0 Bulk CSV (Cat. 08 Workforce ALNs)",
    department: "U.S. General Services Administration (SAM.gov)",
    sourceType: "download",
    endpointOrUrl:
      "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv",
    updateFrequency: "Weekly",
    runner: syncSamCsvCat08,
  },
  {
    batch: 3,
    sourceKey: "grants_gov_cat08",
    sourceName: "Grants.gov Public API (WIOA, Apprenticeship, Workforce & Digital Equity NOFOs)",
    department: "DOL ETA / NTIA / Grants.gov",
    sourceType: "api",
    endpointOrUrl: "https://api.grants.gov/v1/api/search2",
    updateFrequency: "Daily",
    runner: syncGrantsGovCat08,
  },
  {
    batch: 4,
    sourceKey: "state_workforce_cat08",
    sourceName: "50-State + DC WIOA ETPL Portals & Flagship State Credential Grants",
    department: "State Workforce Development Agencies",
    sourceType: "download",
    endpointOrUrl: "https://www.trainingproviderresults.gov/",
    updateFrequency: "Monthly",
    runner: syncStateWorkforceCat08,
  },
  {
    batch: 4,
    sourceKey: "cat08_providers",
    sourceName:
      "Socrata Open Data Directory (American Job Centers, TX/NYC ETPL Providers & Public Libraries)",
    department: "State & Municipal Open Data Portals (NY, MO, TX, IL, CA, VT)",
    sourceType: "api",
    endpointOrUrl: "https://api.us.socrata.com/api/catalog/v1",
    updateFrequency: "Monthly",
    runner: syncCat08Providers,
  },
  {
    batch: 4,
    sourceKey: "datagov_v4_cat08",
    sourceName: "Data.gov Catalog v4 (ETPL, WIOA & Registered Apprenticeship Datasets)",
    department: "U.S. General Services Administration (Data.gov)",
    sourceType: "api",
    endpointOrUrl: "https://api.gsa.gov/technology/datagov/v4/search",
    updateFrequency: "Monthly",
    authRequirement: "free_api_key",
    runner: syncDataGovCatalogCat08,
  },
];

export async function runCategory08Sync(options: {
  dryRun?: boolean;
  sourceFilter?: string;
  batchFilter?: BatchNumber;
}): Promise<SyncSourceResult[]> {
  return runCategorySync("08", CAT08_SOURCES, options);
}
