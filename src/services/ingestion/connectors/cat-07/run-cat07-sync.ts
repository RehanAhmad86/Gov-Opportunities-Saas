import { syncCuratedCat07 } from "@/services/ingestion/connectors/cat-07/curated-cat07.adapter";
import { syncDataGovCatalogCat07 } from "@/services/ingestion/connectors/cat-07/datagov-catalog.adapter";
import { syncFederalRegisterCat07 } from "@/services/ingestion/connectors/cat-07/federal-register.adapter";
import { syncGrantsGovCat07 } from "@/services/ingestion/connectors/cat-07/grants-gov.adapter";
import { syncNsfNihCat07 } from "@/services/ingestion/connectors/cat-07/nsf-nih-research.adapter";
import { syncSamCsvCat07 } from "@/services/ingestion/connectors/cat-07/sam-csv.adapter";
import { syncCat07Providers } from "@/services/ingestion/connectors/cat-07/scorecard-providers.adapter";
import { syncStateAidCat07 } from "@/services/ingestion/connectors/cat-07/state-aid-promises.adapter";
import { syncUsaspendingCat07 } from "@/services/ingestion/connectors/cat-07/usaspending.adapter";
import {
  runCategorySync,
  type BatchNumber,
  type CategorySourceDefinition,
} from "@/services/ingestion/lib/run-category-sync";
import type { SyncSourceResult } from "@/types/ingestion";

const CAT07_SOURCES: CategorySourceDefinition[] = [
  {
    batch: 1,
    sourceKey: "federal_register_cat07",
    sourceName: "Federal Register API v1 (ED Pell / Loan Forgiveness & NSF)",
    department: "National Archives / Federal Register",
    sourceType: "api",
    endpointOrUrl: "https://www.federalregister.gov/api/v1/documents.json",
    updateFrequency: "Daily",
    runner: syncFederalRegisterCat07,
  },
  {
    batch: 1,
    sourceKey: "usaspending_cat07",
    sourceName: "USAspending.gov API v2 (Category 07 Pell, FSEOG, TRIO, STEM ALNs)",
    department: "U.S. Department of the Treasury",
    sourceType: "api",
    endpointOrUrl:
      "https://api.usaspending.gov/api/v2/search/spending_by_category/cfda/",
    updateFrequency: "Weekly",
    runner: syncUsaspendingCat07,
  },
  {
    batch: 2,
    sourceKey: "curated_cat07",
    sourceName: "Curated Cat. 07 Pell Grant ($7,395), PSLF, IBR, TEACH, SMART & GRFP",
    department: "ED FSA / IRS / AmeriCorps / HRSA / NSF / NIH",
    sourceType: "download",
    endpointOrUrl: "https://www.usa.gov/fafsa",
    updateFrequency: "Weekly",
    runner: syncCuratedCat07,
  },
  {
    batch: 2,
    sourceKey: "sam_csv_cat07",
    sourceName: "SAM.gov Assistance Listings CC0 Bulk CSV (Cat. 07 ALNs)",
    department: "U.S. General Services Administration (SAM.gov)",
    sourceType: "download",
    endpointOrUrl:
      "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv",
    updateFrequency: "Weekly",
    runner: syncSamCsvCat07,
  },
  {
    batch: 3,
    sourceKey: "grants_gov_cat07",
    sourceName: "Grants.gov Public API (Scholarships, Fellowships & TRIO NOFOs)",
    department: "ED / NSF / HRSA / Grants.gov",
    sourceType: "api",
    endpointOrUrl: "https://api.grants.gov/v1/api/search2",
    updateFrequency: "Daily",
    runner: syncGrantsGovCat07,
  },
  {
    batch: 3,
    sourceKey: "nsf_nih_cat07",
    sourceName: "NSF Awards API v1 (S-STEM) & NIH RePORTER v2 (F31/F32 Fellowships)",
    department: "National Science Foundation / National Institutes of Health",
    sourceType: "api",
    endpointOrUrl: "https://api.nsf.gov/services/v1/awards.json",
    updateFrequency: "Weekly",
    runner: syncNsfNihCat07,
  },
  {
    batch: 4,
    sourceKey: "state_aid_cat07",
    sourceName: "50-State + DC Higher Education Aid Portals & State Free College Promises",
    department: "State Higher Education Assistance Agencies",
    sourceType: "download",
    endpointOrUrl: "https://studentaid.gov/",
    updateFrequency: "Monthly",
    runner: syncStateAidCat07,
  },
  {
    batch: 4,
    sourceKey: "cat07_providers",
    sourceName: "US Dept. of Education College Scorecard API (Title IV Public Colleges)",
    department: "U.S. Department of Education",
    sourceType: "api",
    endpointOrUrl: "https://api.data.gov/ed/collegescorecard/v1/schools",
    updateFrequency: "Monthly",
    authRequirement: "free_api_key",
    runner: syncCat07Providers,
  },
  {
    batch: 4,
    sourceKey: "datagov_v4_cat07",
    sourceName: "Data.gov Catalog v4 (College Scorecard, Pell Grant & TRIO Datasets)",
    department: "U.S. General Services Administration (Data.gov)",
    sourceType: "api",
    endpointOrUrl: "https://api.gsa.gov/technology/datagov/v4/search",
    updateFrequency: "Monthly",
    authRequirement: "free_api_key",
    runner: syncDataGovCatalogCat07,
  },
];

export async function runCategory07Sync(options: {
  dryRun?: boolean;
  sourceFilter?: string;
  batchFilter?: BatchNumber;
}): Promise<SyncSourceResult[]> {
  return runCategorySync("07", CAT07_SOURCES, options);
}
