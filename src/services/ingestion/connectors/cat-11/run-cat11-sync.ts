import { syncCuratedCat11 } from "@/services/ingestion/connectors/cat-11/curated-cat11.adapter";
import { syncDataGovCatalogCat11 } from "@/services/ingestion/connectors/cat-11/datagov-catalog.adapter";
import { syncFederalRegisterCat11 } from "@/services/ingestion/connectors/cat-11/federal-register.adapter";
import { syncGrantsGovCat11 } from "@/services/ingestion/connectors/cat-11/grants-gov.adapter";
import { syncCat11Providers } from "@/services/ingestion/connectors/cat-11/propublica-foundations.adapter";
import { syncSamCsvCat11 } from "@/services/ingestion/connectors/cat-11/sam-csv.adapter";
import { syncStateNonprofitCat11 } from "@/services/ingestion/connectors/cat-11/state-nonprofit-portals.adapter";
import { syncUsaspendingCat11 } from "@/services/ingestion/connectors/cat-11/usaspending.adapter";
import {
  runCategorySync,
  type BatchNumber,
  type CategorySourceDefinition,
} from "@/services/ingestion/lib/run-category-sync";
import type { SyncSourceResult } from "@/types/ingestion";

const CAT11_SOURCES: CategorySourceDefinition[] = [
  {
    batch: 1,
    sourceKey: "federal_register_cat11",
    sourceName: "Federal Register API v1 (AmeriCorps, NEA, NEH & IMLS Nonprofit Notices)",
    department: "National Archives / Federal Register",
    sourceType: "api",
    endpointOrUrl: "https://www.federalregister.gov/api/v1/documents.json",
    updateFrequency: "Daily",
    runner: syncFederalRegisterCat11,
  },
  {
    batch: 1,
    sourceKey: "usaspending_cat11",
    sourceName: "USAspending.gov API v2 (Category 11 FEMA NSGP, CDBG, USDA CF, NEH, IMLS & VISTA ALNs)",
    department: "U.S. Department of the Treasury",
    sourceType: "api",
    endpointOrUrl:
      "https://api.usaspending.gov/api/v2/search/spending_by_category/cfda/",
    updateFrequency: "Weekly",
    runner: syncUsaspendingCat11,
  },
  {
    batch: 2,
    sourceKey: "curated_cat11",
    sourceName:
      "Curated Cat. 11 Federal/State Nonprofit Tracks & 990-Enriched Direct Private Foundations",
    department: "FEMA NSGP / AmeriCorps / HUD / USDA / NEA / NEH / Direct Foundations",
    sourceType: "download",
    endpointOrUrl: "https://projects.propublica.org/nonprofits/api/v2/",
    updateFrequency: "Weekly",
    runner: syncCuratedCat11,
  },
  {
    batch: 2,
    sourceKey: "sam_csv_cat11",
    sourceName: "SAM.gov Assistance Listings CC0 Bulk CSV (Cat. 11 Nonprofit ALNs)",
    department: "U.S. General Services Administration (SAM.gov)",
    sourceType: "download",
    endpointOrUrl:
      "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv",
    updateFrequency: "Weekly",
    runner: syncSamCsvCat11,
  },
  {
    batch: 3,
    sourceKey: "grants_gov_cat11",
    sourceName: "Grants.gov Public API (Eligibilities 12|13 — 501(c)(3) & Nonprofit NOFOs)",
    department: "Grants.gov / U.S. Federal Agencies",
    sourceType: "api",
    endpointOrUrl: "https://api.grants.gov/v1/api/search2",
    updateFrequency: "Daily",
    runner: syncGrantsGovCat11,
  },
  {
    batch: 4,
    sourceKey: "state_nonprofit_cat11",
    sourceName:
      "50-State + DC Arts/Nonprofit Councils + California Grants Portal Open Nonprofit Feed (CKAN)",
    department: "State Arts Agencies & California State Library",
    sourceType: "download",
    endpointOrUrl: "https://www.grants.ca.gov/",
    updateFrequency: "Daily",
    runner: syncStateNonprofitCat11,
  },
  {
    batch: 4,
    sourceKey: "cat11_providers",
    sourceName:
      "ProPublica Nonprofit Explorer API v2 (IRS Form 990 Grantmaking & Community Foundations)",
    department: "ProPublica 990 Open Data / IRS EO BMF",
    sourceType: "api",
    endpointOrUrl: "https://projects.propublica.org/nonprofits/api/v2/search.json",
    updateFrequency: "Monthly",
    runner: syncCat11Providers,
  },
  {
    batch: 4,
    sourceKey: "datagov_v4_cat11",
    sourceName: "Data.gov Catalog v4 (FEMA NSGP, CDBG & IMLS Nonprofit Datasets)",
    department: "U.S. General Services Administration (Data.gov)",
    sourceType: "api",
    endpointOrUrl: "https://api.gsa.gov/technology/datagov/v4/search",
    updateFrequency: "Monthly",
    authRequirement: "free_api_key",
    runner: syncDataGovCatalogCat11,
  },
];

export async function runCategory11Sync(options: {
  dryRun?: boolean;
  sourceFilter?: string;
  batchFilter?: BatchNumber;
}): Promise<SyncSourceResult[]> {
  return runCategorySync("11", CAT11_SOURCES, options);
}
