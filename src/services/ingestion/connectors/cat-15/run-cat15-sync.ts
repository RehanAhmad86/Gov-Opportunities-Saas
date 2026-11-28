import { syncCat15Providers } from "@/services/ingestion/connectors/cat-15/cms-aging-providers.adapter";
import { syncCuratedCat15 } from "@/services/ingestion/connectors/cat-15/curated-cat15.adapter";
import { syncDataGovCatalogCat15 } from "@/services/ingestion/connectors/cat-15/datagov-catalog.adapter";
import { syncFederalRegisterCat15 } from "@/services/ingestion/connectors/cat-15/federal-register.adapter";
import { syncGrantsGovCat15 } from "@/services/ingestion/connectors/cat-15/grants-gov.adapter";
import { syncSamCsvCat15 } from "@/services/ingestion/connectors/cat-15/sam-csv.adapter";
import { syncStateAgingTaxCat15 } from "@/services/ingestion/connectors/cat-15/state-aging-tax-portals.adapter";
import { syncUsaspendingCat15 } from "@/services/ingestion/connectors/cat-15/usaspending.adapter";
import {
  runCategorySync,
  type BatchNumber,
  type CategorySourceDefinition,
} from "@/services/ingestion/lib/run-category-sync";
import type { SyncSourceResult } from "@/types/ingestion";

const CAT15_SOURCES: CategorySourceDefinition[] = [
  {
    batch: 1,
    sourceKey: "federal_register_cat15",
    sourceName: "Federal Register API v1 (SSA, ACL, CMS PACE & IRS Senior Notices)",
    department: "National Archives / Federal Register",
    sourceType: "api",
    endpointOrUrl: "https://www.federalregister.gov/api/v1/documents.json",
    updateFrequency: "Daily",
    runner: syncFederalRegisterCat15,
  },
  {
    batch: 1,
    sourceKey: "usaspending_cat15",
    sourceName: "USAspending.gov API v2 (Cat. 15 OAA, ACL, SFMNP, CSFP, SCSEP & SSA ALNs)",
    department: "U.S. Department of the Treasury",
    sourceType: "api",
    endpointOrUrl: "https://api.usaspending.gov/api/v2/search/spending_by_category/cfda/",
    updateFrequency: "Weekly",
    runner: syncUsaspendingCat15,
  },
  {
    batch: 2,
    sourceKey: "curated_cat15",
    sourceName:
      "Curated Cat. 15 SSA Retirement/SSI Aged, PBGC/EBSA/ACL Pension Recovery, PACE, $6k OBBBA Deduction, OAA Meals, SCSEP & Senior Pass",
    department: "SSA / PBGC / DOL / CMS / ACL / IRS / NPS",
    sourceType: "download",
    endpointOrUrl: "https://eldercare.acl.gov/home",
    updateFrequency: "Weekly",
    runner: syncCuratedCat15,
  },
  {
    batch: 2,
    sourceKey: "sam_csv_cat15",
    sourceName: "SAM.gov Assistance Listings CC0 Bulk CSV (Cat. 15 Aging & Retirement ALNs)",
    department: "U.S. General Services Administration (SAM.gov)",
    sourceType: "download",
    endpointOrUrl:
      "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv",
    updateFrequency: "Weekly",
    runner: syncSamCsvCat15,
  },
  {
    batch: 3,
    sourceKey: "grants_gov_cat15",
    sourceName: "Grants.gov Public API (HHS-ACL Posted & Forecasted Aging NOFOs)",
    department: "HHS Administration for Community Living (ACL)",
    sourceType: "api",
    endpointOrUrl: "https://api.grants.gov/v1/api/search2",
    updateFrequency: "Daily",
    runner: syncGrantsGovCat15,
  },
  {
    batch: 4,
    sourceKey: "state_aging_cat15",
    sourceName: "50-State + DC State Units on Aging & Senior Property Tax Relief Directory",
    department: "State Units on Aging & State Tax Authorities",
    sourceType: "download",
    endpointOrUrl: "https://eldercare.acl.gov/home",
    updateFrequency: "Monthly",
    runner: syncStateAgingTaxCat15,
  },
  {
    batch: 4,
    sourceKey: "cat15_providers",
    sourceName: "CMS Medicare Home Health Agencies + 51 State Aging Units + 6 ACL Pension Counseling Projects",
    department: "CMS Provider Data / ACL / Eldercare Locator",
    sourceType: "api",
    endpointOrUrl: "https://data.cms.gov/provider-data/api/1/datastore/query/6jpm-sxkc/0",
    updateFrequency: "Monthly",
    runner: syncCat15Providers,
  },
  {
    batch: 4,
    sourceKey: "datagov_v4_cat15",
    sourceName: "Data.gov Catalog v4 (CMS Home Health, OAA & Senior Tax Exemption Datasets)",
    department: "U.S. General Services Administration (Data.gov)",
    sourceType: "api",
    endpointOrUrl: "https://api.gsa.gov/technology/datagov/v4/search",
    updateFrequency: "Monthly",
    authRequirement: "free_api_key",
    runner: syncDataGovCatalogCat15,
  },
];

export async function runCategory15Sync(options: {
  dryRun?: boolean;
  sourceFilter?: string;
  batchFilter?: BatchNumber;
}): Promise<SyncSourceResult[]> {
  return runCategorySync("15", CAT15_SOURCES, options);
}
