import { syncCuratedCat10 } from "@/services/ingestion/connectors/cat-10/curated-cat10.adapter";
import { syncDataGovCatalogCat10 } from "@/services/ingestion/connectors/cat-10/datagov-catalog.adapter";
import { syncFederalRegisterCat10 } from "@/services/ingestion/connectors/cat-10/federal-register.adapter";
import { syncGrantsGovCat10 } from "@/services/ingestion/connectors/cat-10/grants-gov.adapter";
import { syncSamCsvCat10 } from "@/services/ingestion/connectors/cat-10/sam-csv.adapter";
import { syncCat10Providers } from "@/services/ingestion/connectors/cat-10/sbdc-cdfi-providers.adapter";
import { syncStateBusinessCat10 } from "@/services/ingestion/connectors/cat-10/state-commerce-ssbci.adapter";
import { syncUsaspendingCat10 } from "@/services/ingestion/connectors/cat-10/usaspending.adapter";
import {
  runCategorySync,
  type BatchNumber,
  type CategorySourceDefinition,
} from "@/services/ingestion/lib/run-category-sync";
import type { SyncSourceResult } from "@/types/ingestion";

const CAT10_SOURCES: CategorySourceDefinition[] = [
  {
    batch: 1,
    sourceKey: "federal_register_cat10",
    sourceName: "Federal Register API v1 (SBA Size/Loans, Treasury SSBCI, USDA Rural Business & EDA)",
    department: "National Archives / Federal Register",
    sourceType: "api",
    endpointOrUrl: "https://www.federalregister.gov/api/v1/documents.json",
    updateFrequency: "Daily",
    runner: syncFederalRegisterCat10,
  },
  {
    batch: 1,
    sourceKey: "usaspending_cat10",
    sourceName: "USAspending.gov API v2 (Category 10 CDFI, SBDC, MEP, EDA, RBDG, STEP & SBA ALNs)",
    department: "U.S. Department of the Treasury",
    sourceType: "api",
    endpointOrUrl:
      "https://api.usaspending.gov/api/v2/search/spending_by_category/cfda/",
    updateFrequency: "Weekly",
    runner: syncUsaspendingCat10,
  },
  {
    batch: 2,
    sourceKey: "curated_cat10",
    sourceName:
      "Curated Cat. 10 SBIR/STTR (2026 Reauthorized), STEP, SBA 7(a)/504/Microloan (Loan-Labeled), WOTC, R&D & REAP",
    department: "SBA / US Treasury SSBCI & CDFI / IRS / NIST MEP / USDA RD",
    sourceType: "download",
    endpointOrUrl: "https://www.sba.gov/funding-programs/loans",
    updateFrequency: "Weekly",
    runner: syncCuratedCat10,
  },
  {
    batch: 2,
    sourceKey: "sam_csv_cat10",
    sourceName: "SAM.gov Assistance Listings CC0 Bulk CSV (Cat. 10 Business & Capital ALNs)",
    department: "U.S. General Services Administration (SAM.gov)",
    sourceType: "download",
    endpointOrUrl:
      "https://s3.amazonaws.com/falextracts/Assistance%20Listings/datagov/AssistanceListings_DataGov_PUBLIC_CURRENT.csv",
    updateFrequency: "Weekly",
    runner: syncSamCsvCat10,
  },
  {
    batch: 3,
    sourceKey: "grants_gov_cat10",
    sourceName: "Grants.gov Public API (SBIR/STTR & Small Business Eligibility 25 Solicitations)",
    department: "SBA / DoD / NIH / NSF / USDA / Grants.gov",
    sourceType: "api",
    endpointOrUrl: "https://api.grants.gov/v1/api/search2",
    updateFrequency: "Daily",
    runner: syncGrantsGovCat10,
  },
  {
    batch: 4,
    sourceKey: "state_business_cat10",
    sourceName: "50-State + DC Economic Development, STEP Export & SSBCI Capital Portals",
    department: "State Departments of Commerce & Economic Development",
    sourceType: "download",
    endpointOrUrl:
      "https://home.treasury.gov/policy-issues/small-business-programs/state-small-business-credit-initiative-ssbci",
    updateFrequency: "Monthly",
    runner: syncStateBusinessCat10,
  },
  {
    batch: 4,
    sourceKey: "cat10_providers",
    sourceName:
      "Local Business Assistance Centers (NYC SBS) + Live OpenFEMA SBA Business Disaster Zones",
    department: "SBA Disaster Assistance / OpenFEMA / Municipal Business Centers",
    sourceType: "api",
    endpointOrUrl: "https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries",
    updateFrequency: "Daily",
    runner: syncCat10Providers,
  },
  {
    batch: 4,
    sourceKey: "datagov_v4_cat10",
    sourceName: "Data.gov Catalog v4 (SBDC, SSBCI & Rural Business Development Datasets)",
    department: "U.S. General Services Administration (Data.gov)",
    sourceType: "api",
    endpointOrUrl: "https://api.gsa.gov/technology/datagov/v4/search",
    updateFrequency: "Monthly",
    authRequirement: "free_api_key",
    runner: syncDataGovCatalogCat10,
  },
];

export async function runCategory10Sync(options: {
  dryRun?: boolean;
  sourceFilter?: string;
  batchFilter?: BatchNumber;
}): Promise<SyncSourceResult[]> {
  return runCategorySync("10", CAT10_SOURCES, options);
}
